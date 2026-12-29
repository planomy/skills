import readFrontendSource from './frontend-sources.cjs';
import http from 'node:http'
import {isIP} from 'node:net'
import {createPublicAssets} from './public-assets.mjs'
import {createRosterSync} from './roster-sync.mjs'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { readFileSync, createReadStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createBackupManager } from './backups.mjs'
import { createOffsiteBackupManager } from './offsite-backups.mjs'
import { createCommunity, challengeActivity } from './community.mjs'
import { createStudio } from './studio.mjs'
import { createFollowing } from './following.mjs'
import { createBadges } from './badges.mjs'
import { createAvatars } from './avatars.mjs'
import avatarParts from './avatar-options.js'
import { createAdminGroups } from './admin-groups.mjs'
import { weeklyReport, prepareWeeklyStats, weeklyEmail, completedAwardWeeks, reportingDay, nextSundayCutoff, weeklyWindow } from './weekly.mjs'
import { createMailoutEngine } from './mailouts.mjs'
import { createCustomMailouts } from './custom-mailouts.mjs'
import { certificatePDF, certificateFilename, certificateAttachments } from './certificates.mjs'
import progressDelta from './progress-delta.js'
import {createGradingBank,verifyPractice} from './grading.mjs'
import { checkProgressContinuity } from './progress-guard.mjs'
import {productionOrigins,publicAppUrlFor} from './branding.mjs'
import {ensureMembership,membershipInfo,shelfThemes} from './membership.mjs'
const {APP_URL,DB_PATH,ADMIN_PASSWORD,MAIL_FROM,RESEND_API_KEY,PORT=8080}=process.env
if(!APP_URL || !DB_PATH || !ADMIN_PASSWORD) throw Error('Missing service configuration')
const local=APP_URL==='http://127.0.0.1:'+PORT
if(!local && !APP_URL.startsWith('https://'))throw Error('HTTPS required')
const permittedOrigins=new Set([APP_URL])
if(productionOrigins.includes(APP_URL))for(const origin of productionOrigins)permittedOrigins.add(origin)
// bobblab.com is verified; new messages use it even when a visitor comes from an old domain.
const publicAppUrl=publicAppUrlFor(APP_URL)
const mailReady=!!(RESEND_API_KEY && MAIL_FROM)
// Only the display name is branded: keep the configured, verified sending address.
const mailFrom='bobblab <'+MAIL_FROM+'>'
const db=new DatabaseSync(DB_PATH)
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS students(
 id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, name TEXT, email TEXT, year INTEGER,
 password TEXT, verified INTEGER DEFAULT 0, paused INTEGER DEFAULT 0, created INTEGER,
 state TEXT, revision INTEGER DEFAULT 0, seen INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY,user INTEGER,kind TEXT,expires INTEGER);
CREATE INDEX IF NOT EXISTS user_tokens ON tokens(user,kind);
CREATE TABLE IF NOT EXISTS grading_sessions(token TEXT PRIMARY KEY REFERENCES tokens(hash) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
CREATE TABLE IF NOT EXISTS save_receipts(student INTEGER PRIMARY KEY,save_id TEXT NOT NULL,revision INTEGER NOT NULL,payload_hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS achievements(
 id INTEGER PRIMARY KEY AUTOINCREMENT, student INTEGER NOT NULL REFERENCES students(id),
 week_start INTEGER NOT NULL, week_end INTEGER NOT NULL, name TEXT NOT NULL, detail TEXT NOT NULL,
 student_name TEXT NOT NULL, dates TEXT NOT NULL, symbol TEXT NOT NULL, color TEXT NOT NULL, issued INTEGER NOT NULL,
 UNIQUE(student,week_start,name)
);
CREATE INDEX IF NOT EXISTS achievements_student_week ON achievements(student,week_start DESC);
`)
const sql=q=>db.prepare(q)
ensureMembership(db)
// verified means admitted to bobblab. New accounts are admitted when email is confirmed.
// Preserve pre-existing admitted and previously held accounts during the migration.
if(!sql('PRAGMA table_info(students)').all().some(c=>c.name==='email_confirmed')){
 db.exec('BEGIN IMMEDIATE')
 try{db.exec('ALTER TABLE students ADD COLUMN email_confirmed INTEGER NOT NULL DEFAULT 0; UPDATE students SET email_confirmed=1 WHERE verified=1; COMMIT')}
 catch(e){db.exec('ROLLBACK');throw e}
}
// A durable, owner-dismissible notification for newly activated students.
if(!sql('PRAGMA table_info(students)').all().some(c=>c.name==='activation_notice'))sql('ALTER TABLE students ADD COLUMN activation_notice INTEGER NOT NULL DEFAULT 0').run()
const now=Date.now, hour=3600000, day=24*hour
const random=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(String(s)).digest()
const equal=(a,b)=>timingSafeEqual(digest(a),digest(b))
const hash=s=>digest(s).toString('hex')
let hashing=0
async function password(p,salt=random()){
 check(hashing<2,'Please try again in a moment.',503)
 hashing++
 try{
 const key=await promisify(scrypt)(p,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024})
 return salt+':'+key.toString('hex')
 }finally{hashing--}
}
function check(ok,message='Invalid request',status=400,code){if(!ok)throw Object.assign(Error(message),{status,code})}
const limits=new Map()
function limit(key,max){
 const at=now(),old=limits.get(key)
 const a=old&&old.end>at?old:{n:0,end:at+600000}
 // Bound memory consumed by anonymous requests with arbitrary login names.
 if(!old&&limits.size>=10000){
  for(const [k,v] of limits)if(v.end<=at)limits.delete(k)
  check(limits.size<10000,'Too many requests. Try again in ten minutes.',429)
 }
 check(++a.n<=max,'Too many attempts. Try again in ten minutes.',429)
 limits.set(key,a)
}
function clean(){
 sql('DELETE FROM tokens WHERE expires<?').run(now())
 sql('DELETE FROM students WHERE verified=0 AND email_confirmed=0 AND created<?').run(now()-7*day)
 for(const [k,v] of limits)if(v.end<now())limits.delete(k)
}
clean();setInterval(clean,60000).unref()
function issue(id,kind,ttl){
 const raw=random()
 sql('INSERT INTO tokens VALUES(?,?,?,?)').run(hash(raw),id,kind,now()+ttl)
 if(kind==='session'&&id>0)sql('INSERT INTO grading_sessions VALUES(?)').run(hash(raw))
 return raw
}
const cookie=local?'lab':'__Host-lab'
const cookieValue=(id,seconds)=>cookie+'='+id+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+seconds+(local?'':'; Secure')
const setting=k=>sql('SELECT value FROM settings WHERE key=?').get(k)?.value
// Persist the transition; previously issued Monday–Sunday awards are untouched.
sql("INSERT OR IGNORE INTO settings VALUES('weekly_sunday_cutover',?)").run(String(nextSundayCutoff(now())))
const weeklyCutover=Number(setting('weekly_sunday_cutover'))
const mailDay=t=>reportingDay(t,weeklyCutover)
db.exec('CREATE TABLE IF NOT EXISTS weekly_mail_preferences(student INTEGER PRIMARY KEY REFERENCES students(id), opted_out INTEGER NOT NULL DEFAULT 0)')
const optedOut=uid=>!!sql('SELECT opted_out FROM weekly_mail_preferences WHERE student=?').get(uid)?.opted_out
// Keep previously emailed usernames valid for sign-in and recovery.
db.exec(`CREATE TABLE IF NOT EXISTS login_aliases(
 username TEXT PRIMARY KEY, student INTEGER UNIQUE REFERENCES students(id) ON DELETE CASCADE
)`)
const groups=createAdminGroups(db,{clock:now})
const avatars=createAvatars(db)
const studio=createStudio(db,{clock:now,avatar:avatars.get})
// Enforce the recycle-bin retention even if no student opens My Studio.
setInterval(()=>{try{studio.purgeTrash()}catch{console.error('Studio recycle-bin cleanup failed.')}},3600000).unref()
const following=createFollowing(db,{clock:now,ready:()=>mailReady,from:mailFrom,appUrl:publicAppUrl,
 send:(payload,key)=>fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)})
})
function runFollowMail(){following.tick().catch(e=>console.error('Publication notifications failed:',e.message))}
setTimeout(runFollowMail,1000).unref();setInterval(runFollowMail,60000).unref();
function studentByLogin(login){
 return sql('SELECT * FROM students WHERE username=? OR id=(SELECT student FROM login_aliases WHERE username=?)').get(login,login)
}
function availableLogin(first){
 const base=first.normalize('NFKD').toLowerCase().replace(/[^a-z]/g,'').slice(0,12)||'student'
 const taken=sql('SELECT 1 FROM students WHERE username=? UNION ALL SELECT 1 FROM login_aliases WHERE username=? LIMIT 1')
 for(let n=0;;n++){
  const candidate=base+(n||'')
  if(candidate!=='admin'&&!taken.get(candidate,candidate)&&!groups.byLogin(candidate))return candidate
 }
}
if(!setting('simple_logins_v1')){
 db.exec('BEGIN IMMEDIATE')
 try{
  for(const u of sql('SELECT id,username,name FROM students ORDER BY id').all()){
   const login=availableLogin(u.name.split(' ')[0])
   sql('INSERT INTO login_aliases VALUES(?,?)').run(u.username,u.id)
   sql('UPDATE students SET username=? WHERE id=?').run(login,u.id)
  }
  sql("INSERT INTO settings VALUES('simple_logins_v1','done')").run()
  db.exec('COMMIT')
 }catch(error){db.exec('ROLLBACK');throw error}
}
async function send(u,kind){
 const token=issue(u.id,kind,kind==='activate'?day:hour)
 const title=kind==='activate'?'Activate your account':'Reset your password'
 const link=publicAppUrl+'/?account=1#'+kind+'='+token
 const data={from:mailFrom,to:[u.email],subject:'bobblab — '+title,
 text:'Your bobblab username is '+u.username+'.\n\n'+title+' within '+(kind==='activate'?'24 hours':'one hour')+':\n'+link+'\n\nIf you did not request this, ignore this email.'}
 try{
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error()
 }catch{
  sql('DELETE FROM tokens WHERE hash=?').run(hash(token))
  check(false,'Email delivery failed. Please try again later.',503)
 }
}
const authPage=readFileSync('backend/login.html','utf8').replace('Years 5–6','Years 3–12').replace('MAIL_READY',String(mailReady))
const landingPage=readFileSync('backend/landing.html','utf8'),landingScript=readFileSync('backend/landing.js','utf8')
const sets=readFileSync('backend/sets.js','utf8')
const secondSets=readFileSync('backend/set2.js','utf8')
const customMailScript=readFileSync('backend/custom-mail.js','utf8')
const avatarAssets=new Map([['/backend/avatar-options.js','application/javascript'],['/backend/avatar.js','application/javascript'],['/backend/avatar.css','text/css']].map(([path,type])=>[path,{type,body:readFileSync(path.slice(1),'utf8')}]))
const communityScript=readFrontendSource('backend/community.js','utf8'),communityStyle=readFrontendSource('backend/community.css','utf8')
const questionOffset=id=>id>=2000000?2000000:1000000
const questionSet=id=>id>=2000000?2:1
const app=readFrontendSource('index.html','utf8'),progressDeltaScript=readFileSync('backend/progress-delta.js','utf8')
const publicAssets=createPublicAssets({
 '/backend/sets.js':{type:'application/javascript',body:sets},
 '/backend/set2.js':{type:'application/javascript',body:secondSets},
 '/backend/community.js':{type:'application/javascript',body:communityScript},
 '/backend/community.css':{type:'text/css',body:communityStyle},
 '/backend/custom-mail.js':{type:'application/javascript',body:customMailScript},
 '/backend/landing.js':{type:'application/javascript',body:landingScript},
 '/backend/progress-delta.js':{type:'application/javascript',body:progressDeltaScript},
 '/backend/desk.js':{type:'application/javascript',body:readFrontendSource('backend/desk.js','utf8')},
 '/backend/desk.css':{type:'text/css',body:readFrontendSource('backend/desk.css','utf8')},
 ...Object.fromEntries(avatarAssets)
})
const applicationPage=publicAssets.versionPage(app),publicLandingPage=publicAssets.versionPage(landingPage)
const gradingBank=createGradingBank(app,sets,secondSets)
const certificateArtwork=readFileSync('backend/certificate-navy-gold-v1.png')
const brandingAssets=new Map([
 ['/assets/badge-enamel-v1.webp',{type:'image/webp',bytes:readFileSync('backend/badge-enamel-v1.webp')}],
 ['/assets/bobblab-brand-v1.png',{type:'image/png',bytes:readFileSync('backend/bobblab-brand-v1.png')}],
 ...shelfThemes.flatMap(key=>[1,2].map(v=>['/assets/bookshelf-'+key+'-v'+v+'.webp',{type:'image/webp',bytes:readFileSync('backend/bookshelf-'+key+'-v'+v+'.webp')}])),
 ['/assets/studio-cabinet-v1.webp',{type:'image/webp',bytes:readFileSync('backend/studio-cabinet-v1.webp')}],
 ['/assets/discover-clocktower-v1.webp',{type:'image/webp',bytes:readFileSync('backend/discover-clocktower-v1.webp')}],
 ['/assets/discover-fittings-v1.webp',{type:'image/webp',bytes:readFileSync('backend/discover-fittings-v1.webp')}],
 ['/assets/discover-clocktower-v2.webp',{type:'image/webp',bytes:readFileSync('backend/discover-clocktower-v2.webp')}],
 ['/assets/discover-bookstand-v1.webp',{type:'image/webp',bytes:readFileSync('backend/discover-bookstand-v1.webp')}],
 ...['workshop','manuscript','books','frame','plaque','icons'].map(key=>['/assets/practice-'+key+'-v1.webp',{type:'image/webp',bytes:readFileSync('backend/practice-'+key+'-v1.webp')}]),
 ...['midnight','treehouse','observatory','underwater','skyship','conservatory','quill','tea'].map(key=>['/assets/desk-'+key+'-v1.webp',{type:'image/webp',bytes:readFileSync('backend/desk-'+key+'-v1.webp')}]),
 ...['mystery','fantasy','adventure','science','mixed'].map(key=>['/assets/writing-covers-'+key+'-v1.webp',{type:'image/webp',bytes:readFileSync('backend/writing-covers-'+key+'-v1.webp')}]),
 ...['midnight-express','last-guardian','map-of-nowhere','school-without-bells','robot-who-hated-tidying','small-things','seventh-door','postcard-from-mars'].map(key=>['/assets/exemplar-'+key+'-v1.webp',{type:'image/webp',bytes:readFileSync('backend/exemplar-'+key+'-v1.webp')}]),
 ['/assets/challenge-fallback-v1.webp',{type:'image/webp',bytes:readFileSync('backend/challenge-fallback-v1.webp')}],
 ['/assets/landing-lab-v1.webp',{type:'image/webp',bytes:readFileSync('backend/landing-lab-v1.webp')}],
 ...[...Array.from({length:avatarParts.avatarOptions.artTemplate.length-1},(_,i)=>'head-'+(i+1)),...Array.from({length:avatarParts.avatarOptions.artOutfit.length},(_,i)=>'outfit-'+i)].map(key=>['/assets/avatar-'+key+'-v1.webp',{type:'image/webp',bytes:readFileSync('backend/avatar-'+key+'-v1.webp')}]),
 ...['hub','skills','paragraphs','challenge','achievements','avatar'].map(key=>['/assets/student-menu-'+key+'-v1.webp',{type:'image/webp',bytes:readFileSync('backend/student-menu-'+key+'-v1.webp')}]),
 ['/assets/scribblab-brand-v1.png',{type:'image/png',bytes:readFileSync('backend/scribblab-brand-v1.png')}],
 ['/assets/scribblab-icon-v1.png',{type:'image/png',bytes:readFileSync('backend/scribblab-icon-v1.png')}],
 ['/assets/scribblab-brand-v2.png',{type:'image/png',bytes:readFileSync('backend/scribblab-brand-v2.png')}],
 // Fresh URL for the connected-script artwork; old pages retain their original URL.
 ['/assets/scribblab-brand-v3.png',{type:'image/png',bytes:readFileSync('backend/scribblab-brand-v2.png')}],
 ['/assets/scribblab-icon-v2.png',{type:'image/png',bytes:readFileSync('backend/scribblab-icon-v2.png')}],
 ['/favicon.ico',{type:'image/x-icon',bytes:readFileSync('backend/scribblab-favicon-v2.ico')}]
])

const safe=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const getUser=id=>sql('SELECT * FROM students WHERE id=?').get(id)
const isName=s=>typeof s==='string'&&/^[\p{L}\p{M} ’'.-]{1,45}$/u.test(s)&&/\p{L}/u.test(s)
const strong=p=>typeof p==='string'&&p.length>=8&&p.length<=128
const validNumber=n=>Number.isSafeInteger(n)&&n>=0
const validBand=n=>Number.isInteger(n)&&n>=0&&n<5
const paragraphCounts=[[6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6,6],[8,7,7,7,7,7,7,7,7,7,7,7,7,8,8,7,7,7,6,6],[9,9,9,9,9,9,9,9,9,9,9,9,10,10,9,10,9,9,9,8],[11,11,11,10,11,11,11,12,12,12,11,12,12,12,11,12,11,12,10,11],[13,13,13,13,13,14,13,14,14,14,14,14,13,13,13,14,13,14,13,13]]
function paragraphEarned(r){
 return r?.locked?.reduce((n,v,i)=>n+(v?(r.tries[i]===1?20:r.tries[i]===2?10:0):0),0)||0
}
const brisbaneDay=t=>Math.floor((t+10*hour)/day)
function validateParagraphs(records,band,previous={}){
 const clean={}
 check(records&&typeof records==='object'&&!Array.isArray(records)&&Object.keys(records).every(k=>/^(0|[1-9]\d*)$/.test(k)&&paragraphCounts[band][Number(k)]>0))
 for(const [key,r] of Object.entries(records)){
  const n=paragraphCounts[band][Number(key)],index=x=>Number.isInteger(x)&&x>=0&&x<n
  check(r&&['answers','tries','locked','order'].every(k=>Array.isArray(r[k])&&r[k].length===n))
  check(r.order.every(index)&&new Set(r.order).size===n&&r.answers.every(x=>x===null||index(x))&&new Set(r.answers.filter(x=>x!==null)).size===r.answers.filter(x=>x!==null).length)
  check(r.tries.every(x=>Number.isInteger(x)&&x>=0&&x<=3)&&r.locked.every((x,i)=>typeof x==='boolean'&&(!x||(r.answers[i]===i&&r.tries[i]>0))))
  // Only the server assigns dates. An existing undated check remains undated.
  const prior=previous?.[key],oldCount=prior?.checkCount||0
  check(r.checkCount===undefined||validNumber(r.checkCount))
  const nextCount=Math.max(oldCount,r.checkCount||0)
  const changed=nextCount>oldCount||r.tries.some((v,i)=>v>(prior?.tries?.[i]||0))||r.locked.some((v,i)=>v&&!prior?.locked?.[i])
  const events=(prior?.events||[]).map(e=>({...e})),at=now()
  if(changed&&r.tries.some(v=>v>0)){
   const firstCheck=!prior?.tries?.some(v=>v>0),completed=r.locked.every(Boolean)&&!prior?.locked?.every(Boolean)
   const today=brisbaneDay(at)
   let e=events.find(e=>brisbaneDay(e.at)===today&&mailDay(e.at)===mailDay(at)&&nextSundayCutoff(e.at)===nextSundayCutoff(at))
   if(!e){e={at,checks:0,started:0,completed:0,gaps:0,first:0,points:0};events.push(e)}
   e.at=at;e.checks+=Math.max(1,nextCount-oldCount)
   if(firstCheck){e.started++;e.gaps+=n;e.first+=r.locked.filter((v,i)=>v&&r.tries[i]===1).length}
   if(completed)e.completed++
   e.points+=Math.max(0,paragraphEarned(r)-paragraphEarned(prior))
  }
  clean[key]={answers:r.answers,tries:r.tries,locked:r.locked,order:r.order,checkCount:nextCount,events}
 }
 return clean
}
function validateLevel(s,band=1,previous){
 check(s && Array.isArray(s.log)&&Array.isArray(s.miss)&&s.miss.every(validNumber))
 check(s.log.every(e=>e&&validNumber(e.id)&&validNumber(e.time)&&typeof e.ok==='boolean'&&[0,5,10].includes(e.p)))
 check(Object.entries(s.rounds||{}).every(([k,r])=>/^\d+$/.test(k)&&validNumber(r.count)&&r.recent.every(v=>validNumber(v)||(v&&[5,10].includes(v.total)&&validNumber(v.correct)&&v.correct<=v.total))))
 if(s.run)check(Number.isInteger(s.run.i)&&Array.isArray(s.run.rows)&&s.run.rows.length<=10&&s.run.rows.every(r=>validNumber(r.id)&&Array.isArray(r.opts)&&r.opts.every(x=>typeof x==='string'&&!/[<>]/.test(x))&&(!r.tried||r.tried.every(validNumber))))
 // A round may finish long after its last first-attempt record. Stamp the
 // first acknowledged completion on the server, ignoring client timestamps.
 const at=now(),log=s.log.map((e,i)=>{
  const {completedAt,...clean}=e,old=previous?.log?.[i]
  if(clean.completed===true)clean.completedAt=old?.completed===true?(old.completedAt??old.time):at
  return clean
 })
 return {log,miss:s.miss,run:s.run,rounds:s.rounds,...(s.paragraphs?{paragraphs:validateParagraphs(s.paragraphs,band,previous?.paragraphs)}:{})}
}
function validateState(s,previous,registeredBand=1){
 check(s&&typeof s==='object'&&!Array.isArray(s),'Invalid progress.')
 if(s.levels)check(validBand(s.practiceBand)&&typeof s.levels==='object'&&!Array.isArray(s.levels)&&Object.keys(s.levels).every(k=>/^[0-4]$/.test(k))&&Object.hasOwn(s.levels,s.practiceBand),'Invalid practice level.')
 checkProgressContinuity(s,previous,{registeredBand,legacyCount:bankNames.length,packCount:JSON.parse(setting('packs')||'[]').length,at:now()})
 if(!s?.levels){
  check(!previous?.levels,'The app has been updated. Reload this page before practising.',409)
  return JSON.stringify(validateLevel(s,registeredBand,previous))
 }
 check(validBand(s.practiceBand)&&typeof s.levels==='object'&&!Array.isArray(s.levels))
 check(Object.keys(s.levels).every(k=>/^[0-4]$/.test(k))&&Object.hasOwn(s.levels,s.practiceBand))
 return JSON.stringify({practiceBand:s.practiceBand,levels:Object.fromEntries(Object.entries(s.levels).map(([k,level])=>[k,validateLevel(level,Number(k),previous?.levels?.[k]||(!previous?.levels&&Number(k)===registeredBand?previous:undefined))]))})
}
function reportLog(state,registered){
 if(!state)return []
 if(!state.levels)return (state.log||[]).map(x=>({...x,band:x.id>=1000000?Math.floor((x.id-questionOffset(x.id))/350):registered}))
 return Object.entries(state.levels).flatMap(([band,level])=>(level.log||[]).map(x=>({...x,band:Number(band)}))).sort((a,b)=>a.time-b.time)
}
const bankNames=app.split("const bank=`")[1].split("`.split")[0].split("\n").map(line=>line.split("|")[0])
const presence=new Map()
function currentPresence(id){
 const p=presence.get(id)
 return p&&now()-p.at<45000?p:null
}
// Report lifetime paragraph summaries plus server-dated daily check events. Legacy checks stay undated.
function reportParagraphs(state,registered,at=now(),mail=false){
 const date=mail?mailDay:brisbaneDay
 const levels=state?.levels||{[registered]:state}
 return Object.entries(levels).flatMap(([band,level])=>Object.entries(level?.paragraphs||{}).flatMap(([key,r])=>{
  const b=Number(band),k=Number(key),total=paragraphCounts[b]?.[k]
  if(!total||!Array.isArray(r?.locked)||!Array.isArray(r?.tries)||!Array.isArray(r?.answers))return []
  const checked=r.tries.some(n=>n>0)
  if(!checked&&!r.answers.some(x=>x!==null))return []
  const done=r.locked.filter(Boolean).length
  const first=r.locked.filter((v,i)=>v&&r.tries[i]===1).length
  const points=paragraphEarned(r),events=(r.events||[]).map(e=>({...e,day:date(at)-date(e.at)})).filter(e=>e.day>=0)
  return [{band:b,genre:k%4,set:Math.floor(k/4),total,done,checked,first,points,events}]
 }))
}
const rosterSync=createRosterSync()
// Review queues and unread new-account alerts; unconfirmed accounts are not counted.
function adminWaitingCounts(owner=false){
 const challenges=sql("SELECT count(*) n FROM challenge_work w JOIN challenges c ON c.id=w.challenge WHERE w.submitted IS NOT NULL AND w.returned_at IS NULL AND w.archived=0").get().n
 const publications=sql("SELECT count(*) n FROM studio_works WHERE status='pending'").get().n+sql("SELECT count(*) n FROM studio_chapters c JOIN studio_works w ON w.id=c.work WHERE c.status='pending' AND w.status='published'").get().n
 const profiles=sql("SELECT count(*) n FROM studio_profiles WHERE status='pending'").get().n
 const penNames=sql("SELECT count(*) n FROM studio_pen_names WHERE status='pending'").get().n
 const admissions=owner?sql('SELECT count(*) n FROM students WHERE email_confirmed=1 AND verified=0 AND paused=0').get().n:0
 const newAccounts=owner?sql('SELECT count(*) n FROM students WHERE verified=1 AND activation_notice=1').get().n:0
 return {at:now(),menu:{4:admissions+newAccounts,8:challenges+publications+profiles+penNames},admissions,newAccounts,challenges,publications,profiles,penNames}
}
// Cache only the derived roster statistics for unchanged student progress.
// Metadata, class, publication/review counts, and presence are always live.
const rosterStats=new Map(),ROSTER_CACHE_LIMIT=48*1024*1024
let rosterCacheBytes=0
function cachedRosterStats(p,registered,dayKey,packsKey,build){
 const prior=rosterStats.get(p.id),stateKey=hash(p.state)
 if(prior&&prior.stateKey===stateKey&&prior.registered===registered&&prior.day===dayKey&&prior.packs===packsKey){
  rosterStats.delete(p.id);rosterStats.set(p.id,prior);return prior.stats
 }
 if(prior){rosterStats.delete(p.id);rosterCacheBytes-=prior.bytes}
 const stats=build(),bytes=2*(stateKey.length+packsKey.length)+4*JSON.stringify(stats).length+256
 if(bytes<=ROSTER_CACHE_LIMIT){
  while(rosterCacheBytes+bytes>ROSTER_CACHE_LIMIT||rosterStats.size>=600){const oldest=rosterStats.keys().next().value;rosterCacheBytes-=rosterStats.get(oldest).bytes;rosterStats.delete(oldest)}
  rosterStats.set(p.id,{stateKey,registered,day:dayKey,packs:packsKey,stats,bytes});rosterCacheBytes+=bytes
 }
 return stats
}
function report(summary=false,uid=null,at=now(),mail=false){
 const packsKey=setting("packs")||"[]",extra=JSON.parse(packsKey)
 // Count submitted weekly challenges once per roster request using the same Brisbane calendar days.
 const challengeDays=new Map(),writerCounts=new Map(),publicationDays=new Map(),pendingPublications=new Map()
 const classIds=new Map((uid===null?sql('SELECT student,class_id FROM student_classes').all():sql('SELECT student,class_id FROM student_classes WHERE student=?').all(uid)).map(x=>[x.student,x.class_id]))
 if(!mail){
  const publications=uid===null?sql("SELECT student,status,published_at FROM studio_works WHERE status IN ('published','pending')").all():sql("SELECT student,status,published_at FROM studio_works WHERE student=? AND status IN ('published','pending')").all(uid)
  const laterPending=uid===null?sql("SELECT w.student,count(*) n FROM studio_chapters c JOIN studio_works w ON w.id=c.work WHERE c.status='pending' AND w.status='published' GROUP BY w.student").all():sql("SELECT w.student,count(*) n FROM studio_chapters c JOIN studio_works w ON w.id=c.work WHERE c.status='pending' AND w.status='published' AND w.student=? GROUP BY w.student").all(uid)
  for(const x of laterPending)pendingPublications.set(x.student,x.n)
  for(const x of publications){
   if(x.status==='pending')pendingPublications.set(x.student,(pendingPublications.get(x.student)||0)+1)
   else if(x.published_at!==null&&x.published_at<=at){if(!publicationDays.has(x.student))publicationDays.set(x.student,[]);publicationDays.get(x.student).push(brisbaneDay(at)-brisbaneDay(x.published_at))}
  }
  const submitted=uid===null?sql('SELECT student,submitted,writer FROM challenge_work WHERE submitted IS NOT NULL AND submitted<=?').all(at):sql('SELECT student,submitted,writer FROM challenge_work WHERE student=? AND submitted IS NOT NULL AND submitted<=?').all(uid,at)
  for(const x of submitted){
   if(!challengeDays.has(x.student))challengeDays.set(x.student,[])
   challengeDays.get(x.student).push(brisbaneDay(at)-brisbaneDay(x.submitted))
   if(x.writer===1)writerCounts.set(x.student,(writerCounts.get(x.student)||0)+1)
  }
 }
 return (uid===null?sql('SELECT id,name,username,year,verified,email_confirmed,activation_notice,paused,academy_access,plus_access,state,seen FROM students ORDER BY name').all():sql('SELECT id,name,username,year,verified,email_confirmed,activation_notice,paused,academy_access,plus_access,state,seen FROM students WHERE id=?').all(uid)).map((p,id)=>{
  const registered=Math.floor((p.year-3)/2)
  const build=()=>{
  const state=JSON.parse(p.state),log=reportLog(state,registered),rounds=[],daily=new Map()
  const date=mail?mailDay:brisbaneDay
  let previous=0
  const dayRecord=(elapsed,skill,band,set)=>{
   const key=elapsed+':'+skill+':'+band+':'+set
   let item=daily.get(key)
   if(!item){item={day:elapsed,skill,band,set,n:0,correct:0,minutes:0,points:0,completedCount:0};daily.set(key,item)}
   return item
  }
  const inRange=elapsed=>elapsed>=0&&(summary||elapsed<56)
  for(const x of log){
   const elapsed=date(at)-date(x.time),completedElapsed=x.completed===true?date(at)-date(x.completedAt??x.time):null
   const set=questionSet(x.id)
   let skill=x.id>=1000000?Math.floor((x.id-questionOffset(x.id))%350/10):Math.floor(x.id/5)
   if(skill>=35){const name=extra[skill-35]?.skill;skill=name==='Building Tension'?27:bankNames.indexOf(name)}
   const delta=x.time-previous
   previous=x.time
   const minutes=delta>0&&delta<=120000?delta/60000:0
   if(inRange(elapsed)){
    if(summary){
     const item=dayRecord(elapsed,skill,x.band,set)
     item.n++;item.correct+=Number(x.ok);item.minutes+=minutes;item.points+=x.p||0
    }else rounds.push({day:elapsed,skill,band:x.band,set,correct:Number(x.ok),minutes,completed:completedElapsed===elapsed})
   }
   if(completedElapsed!==null&&inRange(completedElapsed)){
    if(summary)dayRecord(completedElapsed,skill,x.band,set).completedCount++
    else if(completedElapsed!==elapsed)rounds.push({day:completedElapsed,skill,band:x.band,set,n:0,correct:0,minutes:0,completed:true})
   }
  }
  if(summary)for(const item of daily.values())rounds.push(item)
  const paragraphs=reportParagraphs(state,registered,at,mail),days=[...(log.length?[date(at)-date(log.at(-1).time)]:[]),...paragraphs.flatMap(r=>r.events.map(e=>e.day))]
  return {...(mail?{challengeActivity:challengeActivity(log,paragraphs,at)}:{}),lastDay:days.length?Math.min(...days):null,rounds,paragraphs}
  }
  const stats=summary&&!mail?cachedRosterStats(p,registered,brisbaneDay(at),packsKey,build):build()
  const activity=currentPresence(p.id)
  return {...stats,id,uid:p.id,name:p.name,username:p.username,classId:classIds.get(p.id)||0,band:Math.floor((p.year-3)/2),verified:p.verified,emailConfirmed:!!(p.email_confirmed||p.verified),newlyActivated:!!(p.verified&&p.activation_notice),paused:p.paused,academy:p.academy_access===1,plus:p.plus_access===1,online:!!activity,activity,challengeDays:challengeDays.get(p.id)||[],writerOfWeekCount:writerCounts.get(p.id)||0,publicationDays:publicationDays.get(p.id)||[],pendingPublications:pendingPublications.get(p.id)||0}
 })
}

const community=createCommunity(db,{clock:now,report:(uid,at)=>report(true,uid,at,true)[0],cutover:weeklyCutover,avatar:avatars.get,publicAlias:studio.publicAlias})
const badges=createBadges(db)
const enrichedWeeklyReport=(p,at,offset,prepared=community.prepareEnrichment(p,at),weeks)=>community.enrich(p,weeklyReport(p,bankNames,at,offset,weeklyCutover,weeks),at,prepared)
function achievementRows(uid,week=null){
 const rows=week===null?sql('SELECT * FROM achievements WHERE student=? ORDER BY week_start DESC,id').all(uid):sql('SELECT * FROM achievements WHERE student=? AND week_start=? ORDER BY id').all(uid,week);
 return rows.map(a=>({id:a.id,name:a.name,detail:a.detail,student:a.student_name,dates:a.dates,start:a.week_start,end:a.week_end,symbol:a.symbol,color:a.color}));
}
function recordAchievements(p,at,prepared=null,weeks){
 if(!p?.verified||p.paused)return;
 const insert=sql('INSERT OR IGNORE INTO achievements(student,week_start,week_end,name,detail,student_name,dates,symbol,color,issued) VALUES(?,?,?,?,?,?,?,?,?,?)');
 prepared=prepared||community.prepareEnrichment(p,at)
 const progress=prepared?.progress
 weeks=weeks||prepareWeeklyStats(p,at,weeklyCutover)
 for(const offset of [...new Set([...completedAwardWeeks(p,at,weeklyCutover),...community.offsets(p.uid,at)])]){
  const r=enrichedWeeklyReport(p,at,offset,prepared,weeks);
  for(const a of r.awards)insert.run(p.uid,r.start,r.end,a.name,a.detail,r.student,r.dates,a.symbol,a.color,at);
 }
 return badges.collect(p,progress,at)
}
function weeklyWithAchievements(p,at){
 const prepared=community.prepareEnrichment(p,at),weeks=prepareWeeklyStats(p,at,weeklyCutover)
 recordAchievements(p,at,prepared,weeks);
 const r=enrichedWeeklyReport(p,at,0,prepared,weeks);
 r.awards=achievementRows(p.uid,r.start);
 r.awardProgress=r.awardProgress.filter(a=>!r.awards.some(earned=>earned.name===a.name));
 return r;
}
function sweepAchievements(){
 const at=now();
 try{for(const p of report(true,null,at,true))recordAchievements(p,at)}
 catch(e){console.error('Achievement sweep failed:',e.message)}
}
// Award issuance only, never sends email. Database uniqueness makes repeats safe.
sweepAchievements();setInterval(sweepAchievements,15*60000).unref();
const liveWeeklyReport=(p,at)=>enrichedWeeklyReport(p,at,-1)
async function mailPayload(r,recipient,test=false){
 const attachments=await certificateAttachments(r)
 const email=weeklyEmail(r,{test,attached:attachments.length>0,appUrl:publicAppUrl})
 return {from:mailFrom,to:[recipient],...email,...(attachments.length?{attachments}:{})}
}
const emailEligible=(uid,recipient)=>{
 const u=getUser(uid)
 return !!(u?.verified&&!u.paused&&u.email===recipient&&!optedOut(uid))
}
const mailouts=createMailoutEngine(db,{
 ready:()=>mailReady,
 makeReports:cutoff=>{
  const dates=weeklyWindow(cutoff,0,weeklyCutover).dates,items=[]
  for(const p of report(true,null,cutoff,true)){
   const u=getUser(p.uid)
   if(!u||u.created>=cutoff||!emailEligible(p.uid,u.email))continue
   const r=weeklyWithAchievements(p,cutoff)
   items.push({student:p.uid,recipient:u.email,report:r})
  }
  return {dates,items}
 },
 makePayload:(r,recipient)=>mailPayload(r,recipient),
 eligible:emailEligible,
 send:(payload,key)=>fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:payload,signal:AbortSignal.timeout(30000)})
})
function runMailout(){mailouts.tick().catch(e=>console.error('Weekly mailout failed:',e.message))}
runMailout();setInterval(runMailout,60000).unref();
const customMailouts=createCustomMailouts(db,{
 ready:()=>mailReady, eligible:emailEligible,from:mailFrom,
 send:(payload,key)=>fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)})
})
function runCustomMailout(){customMailouts.tick().catch(e=>console.error('Custom mailout failed:',e.message))}
runCustomMailout();setInterval(runCustomMailout,15000).unref();
const backups=createBackupManager(db,DB_PATH),offsite=createOffsiteBackupManager()
const backupStatus=()=>({...backups.status(),offsite:offsite.status()})
let backupNotice='',offsiteNotice=''
async function runBackup(){
 try{
  const file=await backups.ensureDaily()
  const message=file?'Local database snapshot verified: '+file.name:'Local database snapshot unavailable: '+(backups.status().error||'unknown error')
  if(message!==backupNotice){backupNotice=message;console.log(message)}
  if(offsite.status().enabled){
   await offsite.ensureDaily(file)
   const status=offsite.status(),notice=status.error|| (status.lastVerified?'Encrypted offsite backup verified: '+status.lastVerified.date:'Offsite backup waiting for a verified local snapshot.')
   if(notice!==offsiteNotice){offsiteNotice=notice;console.log(notice)}
  }
 }catch{console.error('Database snapshot task failed.')}
}
// Start after the server is ready, and recheck once per hour. One snapshot per Brisbane date.
setTimeout(runBackup,1000).unref();setInterval(runBackup,3600000).unref();
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.setHeader('Referrer-Policy','no-referrer')
 function reply(data,status=200,html=false){
  res.writeHead(status,{'Content-Type':html?'text/html; charset=utf-8':'application/json'})
  res.end(html?data:JSON.stringify(data))
 }
 try{
  const path=req.url.split('?')[0]
  const brand=brandingAssets.get(path)
  if(brand&&(req.method==='GET'||req.method==='HEAD')){res.writeHead(200,{'Content-Type':brand.type,'Content-Length':brand.bytes.length,'Cache-Control':'public, max-age=86400'});return res.end(req.method==='HEAD'?undefined:brand.bytes)}

  if(publicAssets.serve(req,res,path))return
  if(req.method==='GET'&&path==='/assets/certificate-navy-gold-v1.png'){res.writeHead(200,{'Content-Type':'image/png','Content-Length':certificateArtwork.length,'Cache-Control':'public, max-age=31536000, immutable'});return res.end(certificateArtwork)}
  if(path==='/health')return reply({ok:sql('SELECT 1 AS n').get().n===1})
  const sid=hash((req.headers.cookie||'').split('; ').find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'')
  const sessionContext=()=>{
   const session=sql("SELECT user FROM tokens WHERE hash=? AND kind='session' AND expires>?").get(sid,now())
   const teacher=session?.user<0?groups.byId(-session.user):null
   const owner=session?.user===0
   const admin=owner||!!(teacher&&!teacher.paused&&teacher.password)
   const user=session?.user>0?sql('SELECT id,name,year,created,verified,paused FROM students WHERE id=?').get(session.user):null
   const active=!!(user?.verified&&!user.paused)
   return {session,teacher,owner,admin,user,active}
  }
  // POST requests authenticate once, after reading the entire body.
  let {session,teacher,owner,admin,user,active}=req.method==='POST'?{}:sessionContext()
  const visibleGroups=()=>groups.classes().map(g=>owner?g:(({code,...rest})=>rest)(g))
  if(req.method==='GET'&&/^\/api\/challenge-image\/[1-9]\d*$/.test(path)){
   check(active,'Sign in to view challenge images.',403)
   const data=community.challengeImage(Number(path.split('/').at(-1)),user)
   const [meta,encoded]=data.split(','),type=meta.slice(5).split(';')[0],bytes=Buffer.from(encoded,'base64')
   res.writeHead(200,{'Content-Type':type,'Content-Length':bytes.length,'Cache-Control':'no-store'})
   return res.end(bytes)
  }
  if(req.method==='GET'&&/^\/api\/studio-cover\/[1-9]\d*\.png$/.test(path)){
   check(admin||active,'Sign in to view covers.',403)
   const id=Number(path.split('/').at(-1).split('.')[0]),image=studio.coverImage(id,active?user:null,admin)
   res.writeHead(200,{'Content-Type':'image/png','Content-Length':image.length,'Cache-Control':'no-store'})
   return res.end(image)
  }
  if(req.method==='GET'&&/^\/api\/weekly-certificate\/[1-9]\d*\/[0-9]+\.pdf$/.test(path)){
   check(admin,'Teacher access required',403)
   const [, , ,uid,index]=path.split('/')
   const at=now(),p=report(true,Number(uid),at,true)[0]
   check(p?.verified&&!p.paused,'Student not found.',404)
   const r=liveWeeklyReport(p,at),a=r.awards[Number(index.split('.')[0])]
   check(a,'Preview award not found. Refresh the report.',404)
   const c={...a,student:r.student,dates:r.dates,start:r.start,preview:true}
   const pdf=await certificatePDF(c)
   res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Content-Disposition':'inline; filename="'+certificateFilename(c)+'"'})
   return res.end(pdf)
  }
  if(req.method==='GET'&&/^\/api\/certificate\/[1-9]\d*\.pdf$/.test(path)){
   check(admin||active,'Sign in to view your certificate.',403)
   const id=Number(path.split('/').at(-1).split('.')[0])
   check(Number.isSafeInteger(id),'Certificate not found.',404)
   const row=sql('SELECT * FROM achievements WHERE id=?').get(id)
   check(row&&(admin||row.student===user.id),'Certificate not found.',404)
   const c={name:row.name,detail:row.detail,student:row.student_name,dates:row.dates,start:row.week_start}
   const pdf=await certificatePDF(c)
   const download=new URL(req.url,'http://localhost').searchParams.get('download')==='1'
   res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Content-Disposition':(download?'attachment':'inline')+'; filename="'+certificateFilename(c)+'"'})
   return res.end(pdf)
  }
  if(req.method==='GET'&&path==='/api/admin/backup.sqlite'){
   check(owner,'Owner access required',403)
   const file=backups.latest()
   check(file,'No verified local snapshot is available yet.',503)
   res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':file.size,'Content-Disposition':'attachment; filename="'+file.name+'"'})
   await pipeline(createReadStream(file.path),res)
   return
  }
  if(req.method==='GET'&&path==='/welcome')return reply(publicLandingPage,200,true)
  if(req.method==='GET'&&path==='/'){
   const query=new URL(req.url,'http://localhost').searchParams
   if(query.get('account')==='1'||!admin&&!active&&(query.has('accounts')||session))return reply(authPage,200,true)
   if(!admin&&!active)return reply(publicLandingPage,200,true)
   if(active)user=getUser(user.id)
   const info=admin?{admin:true,owner,adminName:teacher?.name||'Admin',adminTeacherId:teacher?.id||0,groups:visibleGroups(),roster:report(true),waiting:adminWaitingCounts(owner),ready:mailReady,...(owner?{backup:backupStatus()}:{})}:{name:user.name,band:Math.floor((user.year-3)/2),uid:user.id,...membershipInfo(db,user.id),avatar:avatars.get(user.id),state:JSON.parse(user.state),progressDelta:1,grading:1,rev:user.revision,lastSaveId:sql('SELECT save_id FROM save_receipts WHERE student=? AND revision=?').get(user.id,user.revision)?.save_id||null}
   if(admin)info.rosterVersion=rosterSync.version(info.roster,info.groups,owner?'owner':'teacher')
   info.packs=JSON.parse(setting('packs')||'[]')
   return reply(applicationPage.replace('<script>',()=>'<script>window.LAB='+safe(info)+';'),200,true)
  }
  check(req.method==='POST'&&path.startsWith('/api/'),'Not found',404)
  const origin=req.headers.origin
  check(permittedOrigins.has(origin)&&new URL(origin).host===req.headers.host&&req.headers['content-type']==='application/json','Invalid origin',403)
  let body=''
  req.setEncoding('utf8')
  for await(const chunk of req){body+=chunk;check(body.length<3000000,'Storage limit reached',413)}
  let b
  try{b=JSON.parse(body)}catch{}
  check(b&&typeof b==='object'&&!Array.isArray(b))
  // A request body may arrive slowly. Never authorize its operation using a
  // session snapshot taken BEFORE the body arrived (logout/pause/reset race).
  ;({session,teacher,owner,admin,user,active}=sessionContext())
  if(path==='/api/logout'){
   if(user)presence.delete(user.id)
   sql('DELETE FROM tokens WHERE hash=?').run(sid)
   res.setHeader('Set-Cookie',cookieValue('',0));return reply({})
  }
  if(path==='/api/admin-waiting'){
   check(admin,'Teacher access required',403)
   return reply({waiting:adminWaitingCounts(owner)})
  }
  if(path==='/api/studio'){
   check(admin||active,'Sign in to bobblab.',403)
   if(admin)return reply({...studio.adminAction(b),waiting:adminWaitingCounts(owner)})
   const result=studio.studentAction(b,user)
   return reply(b.action==='author-profile'?{...result,...following.profile(user.id,b.id)}:b.action==='bookshelf'?{...result,...membershipInfo(db,user.id)}:result)
  }
  if(path==='/api/plus-shelf'){
   check(active,'Student access required',403)
   check(membershipInfo(db,user.id).plus,'Bookshelf styles are available with bobblab Plus.',403)
   check(b.theme===null||shelfThemes.includes(b.theme),'Choose a valid bookshelf style.')
   sql('UPDATE students SET plus_shelf=? WHERE id=?').run(b.theme,user.id)
   return reply(membershipInfo(db,user.id))
  }
  if(path==='/api/following'){
   check(active,'Student access required',403)
   // Do not let an older open tab mislabel new kinds as publication notices.
   check(b.schema===2,'bobblab has been updated. Refresh the page to see your notifications.',409,'notifications_updated')
   return reply(following.action(user.id,b))
  }
  if(path==='/api/community'){
   check(admin||active,'Sign in to bobblab.',403)
   if(admin&&(b.action==='purge-archived'||b.action==='delete-tasks'&&b.mode==='purge'))check(owner,'Only the owner can permanently delete student writing and rewards.',403)
   const result=admin?community.adminAction(b):community.studentAction(b,user)
   if(admin&&b.action==='submissions')return reply({...result,waiting:adminWaitingCounts(owner),groups:visibleGroups(),rows:result.rows.map(w=>({...w,classId:groups.classForStudent(w.student)}))})
   return reply(admin?{...result,waiting:adminWaitingCounts(owner)}:result)
  }
  if(path==='/api/presence'){
   check(active,'Student access required',403)
   check(['home','play','complete','away','challenge','paragraphs'].includes(b.screen))
   check(Number.isInteger(b.skill)&&b.skill>=-2&&b.skill<35)
   const genre=Number.isInteger(b.genre)&&b.genre>=0&&b.genre<4?b.genre:undefined
   check(validNumber(b.done)&&validNumber(b.total)&&b.done<=b.total&&b.total<=(genre===undefined?10:15))
   if(b.screen==='away')presence.delete(user.id)
   else presence.set(user.id,{screen:b.screen,skill:b.skill,set:b.set===2?2:1,genre,band:validBand(b.band)?b.band:Math.floor((user.year-3)/2),done:b.done,total:b.total,at:now()})
   return reply({publicationUnread:following.unread(user.id)})
  }
  if(path==='/api/backup-status'){
   check(owner,'Owner access required',403)
   return reply(backupStatus())
  }
  if(path==='/api/teacher-invite-email'){
   check(owner,'Owner access required',403)
   check(mailReady,'Email delivery is not configured.',503)
   check(Number.isSafeInteger(b.id)&&b.id>0&&typeof b.token==='string'&&/^[a-f0-9]{64}$/.test(b.token),'Invalid setup link.')
   const account=groups.byId(b.id)
   check(account&&!account.paused,'Active teacher not found.',404)
   const key=hash(b.token),token=sql("SELECT expires FROM tokens WHERE hash=? AND user=? AND kind='reset' AND expires>?").get(key,-account.id,now())
   check(token,'Setup link expired or already used. Generate a new link.',409)
   limit('teacher-invite:'+account.id,5)
   const link=publicAppUrl+'/?account=1#reset='+b.token
   const expires=new Intl.DateTimeFormat('en-AU',{dateStyle:'medium',timeStyle:'short',timeZone:'Australia/Brisbane'}).format(new Date(token.expires))
   const payload={from:mailFrom,to:[account.email],subject:account.password?'bobblab — Reset your teacher password':'bobblab — Set up your teacher account',
    text:'Hi '+account.name+',\n\nYour bobblab teacher username is: '+account.username+'\n\nChoose your password using this private, one-time link:\n'+link+'\n\nThis link expires '+expires+' (Brisbane time). Once you have set your password, log in at '+publicAppUrl+'.\n\nIf you did not expect this email, please contact the owner. Do not share this link.'}
   try{
    const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'teacher-invite-'+key},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw Error()
   }catch{check(false,'Email delivery could not be confirmed. Retry or copy the setup link.',503)}
   return reply({accepted:true,email:account.email})
  }
  if(path==='/api/admin-groups'){
   check(admin,'Teacher access required',403)
   check(owner||b.action==='assign','Owner access required',403)
   const result=groups.change(b,session.user)
   if(result.inviteId){
    // One-time password setup link; only the authenticated admin receives it.
    const uid=-result.inviteId;sql("DELETE FROM tokens WHERE user=? AND kind='reset'").run(uid)
    const token=issue(uid,'reset',day)
    result.inviteLink=publicAppUrl+'/?account=1#reset='+token
   }
   return reply(owner?{...result,roster:report(true)}:{groups:visibleGroups(),classes:visibleGroups(),roster:report(true)})
  }
  if(path==='/api/roster'){
   check(admin,'Teacher access required',403)
   const roster=report(b.summary===true),groups=visibleGroups(),waiting=adminWaitingCounts(owner)
   if(b.summary===true)return reply(rosterSync.update(roster,groups,waiting,{known:b.known,delta:b.delta===true,scope:owner?'owner':'teacher'}))
   return reply({roster,groups,waiting})
  }
  if(path==='/api/avatar'){
   check(active,'Student access required',403)
   return reply({avatar:avatars.save(user.id,b.config)})
  }
  if(path==='/api/achievements'){
   check(active,'Student access required',403)
   const at=now()
   const badgeTracks=recordAchievements(report(true,user.id,at,true)[0],at)
   return reply({awards:achievementRows(user.id),badgeTracks,weeklyEmails:!optedOut(user.id)})
  }
  if(path==='/api/weekly-preference'){
   check(active,'Student access required',403)
   check(typeof b.enabled==='boolean')
   sql('INSERT OR REPLACE INTO weekly_mail_preferences VALUES(?,?)').run(user.id,Number(!b.enabled))
   return reply({weeklyEmails:b.enabled})
  }
  if(path==='/api/custom-mailouts'){
   check(admin,'Teacher access required',403)
   if(b.action==='view')return reply({...customMailouts.view(),groups:visibleGroups()})
   if(b.action==='detail')return reply(customMailouts.detail(b.id))
   if(b.action==='cancel')return reply({...customMailouts.cancel(b.id),groups:visibleGroups()})
   if(b.action==='create'){
    const result=customMailouts.create(b,teacher?.name||'Admin')
    runCustomMailout()
    return reply({...result,groups:visibleGroups()})
   }
   check(false,'Unknown mailout operation.')
  }
  if(path==='/api/weekly-automation'){
   check(owner,'Owner access required',403)
   check(typeof b.enabled==='boolean'&&b.confirmed===true)
   if(b.enabled)check(mailReady,'Email delivery is not configured.',503)
   const status=mailouts.setEnabled(b.enabled)
   return reply(status)
  }
  if(path==='/api/weekly-history'){
   check(admin,'Teacher access required',403)
   const automation=mailouts.status()
   if(b.cutoff===undefined&&!automation.runs.length)return reply({history:null,automation})
   const cutoff=b.cutoff??automation.runs[0].cutoff
   check(Number.isSafeInteger(cutoff)&&cutoff>0,'Invalid reporting period.')
   check(b.uid===undefined||Number.isSafeInteger(b.uid)&&b.uid>0,'Invalid student.')
   const group=groups.groupFilter(b.classId)
   let history=mailouts.history(cutoff,b.uid)
   check(history,'Mailout not found.',404)
   if(group!==undefined){
    const recipients=history.recipients.filter(p=>groups.inClass(p.uid,group))
    if(recipients.length&&!recipients.some(p=>p.uid===history.selectedUid))history=mailouts.history(cutoff,recipients[0].uid)
    history={...history,recipients,...(!recipients.length?{selectedUid:null,message:null}:{})}
   }
   return reply({history,automation})
  }
  if(path==='/api/weekly-preview'||path==='/api/weekly-test'){
   check(admin,'Teacher access required',403)
   const group=groups.groupFilter(b.classId),at=now(),eligible=report(true,null,at,true).filter(p=>p.verified&&!p.paused&&(group===undefined||p.classId===group))
   const p=b.uid===undefined?eligible[0]:eligible.find(p=>p.uid===b.uid)
   if(path==='/api/weekly-preview'){
    const reports=eligible.map(student=>({p:student,r:liveWeeklyReport(student,at),receivesEmail:!optedOut(student.uid)}))
    const selected=reports.find(x=>x.p.uid===p?.uid),r=selected?.r??null
    const recipients=reports.filter(x=>x.receivesEmail)
    return reply({eligible:reports.map(x=>({uid:x.p.uid,name:x.p.name,engaged:x.r.engaged,awards:x.r.awards.length,receivesEmail:x.receivesEmail})),selectedUid:p?.uid??null,report:r,previewHtml:r?weeklyEmail(r,{test:true,attached:r.awards.length>0,appUrl:publicAppUrl}).html:null,summary:{recipients:recipients.length,active:recipients.filter(x=>x.r.engaged).length,awards:recipients.reduce((n,x)=>n+x.r.awards.length,0)},mailReady,automation:mailouts.status()})
   }
   check(p,'Select an active, verified student.')
   check(mailReady,'Email delivery is not configured.',503)
   const recipient=String(b.recipient||'').trim().toLowerCase()
   check(/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(recipient)&&recipient.length<255,'Enter your admin email address.')
   check(b.confirmed===true,'Confirm that this is an admin-only test.')
   check(!sql('SELECT 1 FROM students WHERE lower(email)=? LIMIT 1').get(recipient),'Use an admin address that is not registered to a student.')
   limit('weekly-admin-test',5)
   const r=liveWeeklyReport(p,at)
   check(b.week===r.start,'Reporting week changed. Refresh the preview before testing.',409)
   const payload=await mailPayload(r,recipient,true)
   const attachments=payload.attachments||[]
   let sent
   try{
    sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)})
   }catch{check(false,'Test email delivery could not be confirmed. Check your inbox before retrying.',503)}
   check(sent?.ok,'Email provider did not accept the test. Check your mail setup.',503)
   const receipt=await sent.json().catch(()=>({}))
   return reply({accepted:true,id:receipt.id||null,attachments:attachments.length})
  }
  if(path==='/api/save'){
   check(active&&user.id===b.uid,'Session ended. Please log in again.',401)
   check(b.saveId===undefined||(typeof b.saveId==='string'&&/^[a-zA-Z0-9-]{16,80}$/.test(b.saveId)),'Invalid save identifier.')
   check(validNumber(b.rev),'Invalid progress revision.')
   const isDelta=Object.hasOwn(b,'delta')
   check(isDelta?(!Object.hasOwn(b,'state')&&!!b.saveId):Object.hasOwn(b,'state'),'Invalid save payload.')
   const hasGrade=Object.hasOwn(b,'grade')
   check(!hasGrade||!!b.saveId,'A verified practice save needs a save identifier.')
   const payload=isDelta?{delta:b.delta}:b.state
   const payloadHash=b.saveId?hash(JSON.stringify(hasGrade?{progress:payload,grade:b.grade}:payload)):null
   db.exec('BEGIN IMMEDIATE')
   try{
    const current=getUser(user.id)
    check(current?.verified&&!current.paused,'Session ended. Please log in again.',401)
    const receipt=b.saveId&&sql('SELECT * FROM save_receipts WHERE student=?').get(user.id)
    if(receipt&&receipt.save_id===b.saveId){
     check(receipt.payload_hash===payloadHash&&receipt.revision===b.rev+1,'Invalid save identifier.')
     check(current.revision===receipt.revision,'Progress changed in another session.',409,'save_conflict')
     db.exec('COMMIT')
     return reply({rev:receipt.revision})
    }
    check(current.revision===b.rev,'Progress changed in another session.',409,'save_conflict')
    const previous=JSON.parse(current.state)
    const proposed=isDelta?progressDelta.apply(previous,b.delta):b.state,registeredBand=Math.floor((current.year-3)/2)
    // Old pages already open before the upgrade may finish saving until their
    // existing 12-hour session expires. New sessions and any upgraded save
    // require an independently verified action journal; it cannot be opted out.
    const strict=!!sql('SELECT 1 FROM grading_sessions WHERE token=?').get(sid)
    check(!strict||hasGrade,'Reload bobblab before saving practice.',409,'grading_updated')
    const state=validateState(proposed,previous,registeredBand)
    if(hasGrade){
     verifyPractice(proposed,previous,b.grade,{bank:gradingBank,registeredBand,paragraphCounts,packs:JSON.parse(setting('packs')||'[]'),at:now()})
     sql('INSERT OR IGNORE INTO grading_sessions VALUES(?)').run(sid)
    }
    const rev=b.rev+1
    check(sql('UPDATE students SET state=?,revision=?,seen=? WHERE id=? AND revision=?').run(state,rev,now(),user.id,b.rev).changes,'Progress changed in another session.',409,'save_conflict')
    if(b.saveId)sql('INSERT OR REPLACE INTO save_receipts VALUES(?,?,?,?)').run(user.id,b.saveId,rev,payloadHash)
    else sql('DELETE FROM save_receipts WHERE student=?').run(user.id)
    db.exec('COMMIT')
    return reply({rev})
   }catch(e){db.exec('ROLLBACK');throw e}
  }
  if(path==='/api/manage'){
   check(admin,'Teacher access required',403)
   if(b.code!==undefined){
    check(owner,'Owner access required',403)
    check(false,'Registration codes are managed in Classes.',410)
   }else if(b.activationSeen===true){
    check(owner,'Owner access required',403)
    check(validNumber(b.uid)&&b.uid>0&&!!getUser(b.uid),'Student not found.',404)
    sql('UPDATE students SET activation_notice=0 WHERE id=?').run(b.uid)
    return reply({waiting:adminWaitingCounts(owner)})
   }else if(b.plus!==undefined||b.academy!==undefined){
    check(owner,'Owner access required',403)
    check(validNumber(b.uid)&&b.uid>0&&!!getUser(b.uid)&&(b.plus===undefined||typeof b.plus==='boolean')&&(b.academy===undefined||typeof b.academy==='boolean'),'Invalid membership change.')
    sql('UPDATE students SET academy_access=COALESCE(?,academy_access),plus_access=COALESCE(?,plus_access) WHERE id=?').run(b.academy===undefined?null:Number(b.academy),b.plus===undefined?null:Number(b.plus),b.uid)
   }else if(b.approve===true){
    check(owner,'Owner access required',403)
    check(validNumber(b.uid)&&b.uid>0,'Invalid student.')
    check(sql('UPDATE students SET verified=1 WHERE id=? AND email_confirmed=1 AND verified=0 AND paused=0').run(b.uid).changes,'Only email-confirmed, unpaused applicants can be approved.',409)
   }else if(b.packs){
    check(Array.isArray(b.packs)&&!/[<>]/.test(JSON.stringify(b.packs)))
    sql("INSERT OR REPLACE INTO settings VALUES('packs',?)").run(JSON.stringify(b.packs))
   }else{
    check(owner,'Owner access required',403)
    check(validNumber(b.uid)&&b.uid>0&&!!getUser(b.uid)&&typeof b.paused==='boolean')
    db.exec('BEGIN IMMEDIATE')
    try{
     sql('UPDATE students SET paused=? WHERE id=?').run(Number(b.paused),b.uid)
     sql("DELETE FROM tokens WHERE user=? AND kind IN ('session','reset')").run(b.uid)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
    presence.delete(b.uid)
   }
   return reply({})
  }
  const forwarded=req.headers['x-real-ip']
  limit('ip:'+(typeof forwarded==='string'&&isIP(forwarded)?forwarded:req.socket.remoteAddress),150)
  // Reject oversized or non-string credentials before normalizing or allocating
  // rate-limit keys. Existing generated and custom usernames fit these bounds.
  check(b.username===undefined||typeof b.username==='string'&&b.username.length<=256,'Check your username.')
  check(b.email===undefined||typeof b.email==='string'&&b.email.length<=254,'Check your email address.')
  const username=(b.username||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
  const email=(b.email||'').trim().toLowerCase()
  check(username.length<=256,'Check your username.')
  const p=b.password
  if(path==='/api/login'){
   check(typeof p==='string'&&p.length<=128)
   limit('login:'+username,12)
   let t=username==='admin'?null:groups.byLogin(username),u=t?null:studentByLogin(username)
   const hashValue=t?.password||u?.password||''
   const ok=username==='admin'?equal(p,ADMIN_PASSWORD):equal(await password(p,hashValue.split(':')[0]||undefined),hashValue)
   check(ok,'Check your username and password.',401)
   // Password hashing yields to other requests: re-read the current identity
   // and credentials before issuing a session. A concurrent reset, rename,
   // removal or pause must not issue a session with stale permissions.
   if(username!=='admin'){
    if(t){const fresh=groups.byLogin(username);check(fresh?.id===t.id&&fresh.password===hashValue,'Check your username and password.',401);t=fresh}
    else{const fresh=studentByLogin(username);check(u&&fresh?.id===u.id&&fresh.password===hashValue,'Check your username and password.',401);u=fresh}
   }
   if(t)check(!t.paused,'Your account has been paused. Please contact Admin.',403,'account_paused')
   if(u){
    check(!u.paused,'Your account has been paused. Please contact Admin.',403,'account_paused')
    check(u.verified,u.email_confirmed?'Your email is confirmed. Please wait for Admin to approve your account.':'Your account is awaiting activation. Please check your email.',403,'account_pending')
   }
   const id=t?-t.id:u?.id||0
   sql('DELETE FROM tokens WHERE hash=?').run(sid)
   res.setHeader('Set-Cookie',cookieValue(issue(id,'session',12*hour),43200))
   if(id>0)sql('UPDATE students SET seen=? WHERE id=?').run(now(),id)
   return reply({})
  }
  if(path==='/api/activate'||path==='/api/reset'){
   const kind=path.slice(5)
   check(typeof b.token==='string'&&/^[a-f0-9]{64}$/.test(b.token),'Link expired or already used.')
   const key=hash(b.token)
   const lookup=()=>sql('SELECT user FROM tokens WHERE hash=? AND kind=? AND expires>?').get(key,kind,now())
   const eligible=t=>{
    const account=t?.user>0?getUser(t.user):t?.user<0&&kind==='reset'?groups.byId(-t.user):null
    return !!(account&&!account.paused)
   }
   const t=lookup()
   check(eligible(t),'Link expired or already used.')
   let next
   if(kind==='reset'){check(strong(p),'Use 8–128 characters.');next=await password(p)}
   // Consume the single-use token, update credentials and revoke all sessions
   // in one transaction, including a pause or reset during password hashing.
   db.exec('BEGIN IMMEDIATE')
   try{
    const fresh=lookup();check(fresh?.user===t.user&&eligible(fresh),'Link expired or already used.')
    if(kind==='reset'){
     if(t.user<0)sql('UPDATE teacher_accounts SET password=? WHERE id=?').run(next,-t.user)
     else sql('UPDATE students SET password=? WHERE id=?').run(next,t.user)
    }else{
     // Atomically admit only the student named by the single-use activation token.
     check(sql('UPDATE students SET email_confirmed=1,verified=1,activation_notice=1 WHERE id=? AND email_confirmed=0 AND verified=0 AND paused=0').run(t.user).changes===1,'Link expired or already used.')
    }
    sql('DELETE FROM tokens WHERE user=?').run(t.user)
    db.exec('COMMIT')
   }catch(e){db.exec('ROLLBACK');throw e}
   if(t.user>0)presence.delete(t.user)
   return reply({message:kind==='activate'?'Email confirmed. Your account is active. Please log in.':'Password changed. Please log in.'})
  }
  check(mailReady,'Email setup is pending. Registration and recovery are closed.',503)
  check(/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email)&&email.length<255,'Check your email address.')
  limit('mail:'+email,6)
  if(path==='/api/join'){
   const registration=typeof b.code==='string'?b.code.trim():''
   const group=groups.classForCode(registration)
   check(registration&&group,'Check your class registration code.')
   check(isName(b.first)&&isName(b.last)&&Number.isInteger(+b.year)&&+b.year>=3&&+b.year<=12,'Check your name and school year.')
   check(strong(p),'Use 8–128 characters.')
   const name=b.first.trim()+' '+b.last.trim()
   const pass=await password(p)
   // Recheck class after the asynchronous password hash, then register synchronously.
   check(groups.classForCode(registration)?.id===group.id,'Check your class registration code.')
   // Allocate and insert synchronously so concurrent joins cannot pick the same name.
   const uname=availableLogin(b.first)
   const id=sql('INSERT INTO students(username,name,email,year,password,created) VALUES(?,?,?,?,?,?)').run(uname,name,email,+b.year,pass,now()).lastInsertRowid
   groups.assign(Number(id),group.id)
   try{await send(getUser(id),'activate')}catch(e){sql('DELETE FROM students WHERE id=? AND email_confirmed=0 AND verified=0').run(id);throw e}
   return reply({message:'Your username is '+uname+'. Check your email to confirm your account. You can log in as soon as it is confirmed.'})
  }
  check(['/api/resend','/api/forgot'].includes(path))
  const teacherRecovery=groups.byLogin(username)
  if(teacherRecovery&&path==='/api/forgot'&&teacherRecovery.email===email&&!teacherRecovery.paused)await send({...teacherRecovery,id:-teacherRecovery.id},'reset')
  const u=teacherRecovery?null:studentByLogin(username)
  if(u&&u.email===email&&!u.paused&&!!(u.email_confirmed||u.verified)===(path==='/api/forgot'))await send(u,path==='/api/forgot'?'reset':'activate')
  reply({message:'If the details match, check your inbox.'})
 }catch(e){if(res.headersSent){res.destroy();return}reply({error:e.status?e.message:'Could not complete that request.',...(e.status&&e.code?{code:e.code}:{})},e.status||500)}
})
server.listen(Number(PORT),local?'127.0.0.1':'0.0.0.0',()=>console.log('Skills Lab ready'))
