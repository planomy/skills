import { randomBytes, randomInt } from 'node:crypto'
import { PNG } from 'pngjs'
export const studioGenres=['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other']
export const studioThemes=['midnight','forest','sun','ocean','berry','dusk','violet','ember','storm','rose','gold','glacier','space','desert','jungle','noir','coral','electric','lavender','crimson','teal','copper','slate','verdant']
const check=(ok,message='Invalid request',status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const safeId=x=>Number.isSafeInteger(x)&&x>0
const validRevision=x=>Number.isSafeInteger(x)&&x>=0
const text=(x,max)=>typeof x==='string'&&x.length<=max
const words=s=>(s.trim().match(/\S+/gu)||[]).length
const hasCover=r=>!!(r.has_cover||r.cover)
const publicEntry=r=>({hasCover:hasCover(r),id:r.id,title:r.title,body:r.body,genre:r.genre,theme:r.theme,author:r.alias,publishedAt:r.published_at})
const privateEntry=r=>({hasCover:hasCover(r),id:r.id,title:r.title,body:r.body,genre:r.genre,theme:r.theme,status:r.status,revision:r.revision,updatedAt:r.updated_at,publishedAt:r.published_at,note:r.note})
export const profileFields=['genre','favourite','superpower','inspiration','world','project','threeWords','bio']
export function createStudio(db,{clock=Date.now,avatar=()=>null}={}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS studio_aliases(student INTEGER PRIMARY KEY REFERENCES students(id), alias TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS studio_works(
  id INTEGER PRIMARY KEY AUTOINCREMENT,student INTEGER NOT NULL REFERENCES students(id),
  title TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',genre TEXT NOT NULL,
  theme TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published')),
  revision INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,published_at INTEGER,note TEXT NOT NULL DEFAULT ''
 );
 CREATE TABLE IF NOT EXISTS studio_profiles(
  student INTEGER PRIMARY KEY REFERENCES students(id), draft TEXT NOT NULL DEFAULT '{}',
  approved TEXT, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published')),
  revision INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS studio_student ON studio_works(student,updated_at DESC);
 CREATE INDEX IF NOT EXISTS studio_status ON studio_works(status,published_at DESC);
 `)
 if(!db.prepare('PRAGMA table_info(studio_works)').all().some(c=>c.name==='cover'))db.exec('ALTER TABLE studio_works ADD COLUMN cover BLOB')
 const sql=q=>db.prepare(q)
 function alias(uid){
  let a=sql('SELECT alias FROM studio_aliases WHERE student=?').get(uid)?.alias
  if(a)return a
  const first=['Ink','Nova','Moon','Star','Silver','Quill','Cloud','Ember','Sky','Pixel','Forest','Blue']
  const last=['Fox','Owl','Dragon','Wren','Wolf','Raven','Falcon','Lynx','Otter','Comet']
  a=first[randomInt(first.length)]+last[randomInt(last.length)]+'-'+randomBytes(3).toString('hex').toUpperCase()
  sql('INSERT INTO studio_aliases(student,alias) VALUES(?,?)').run(uid,a)
  return a
 }
 function own(uid,id){
  check(safeId(id),'Writing not found.',404)
  const row=sql('SELECT * FROM studio_works WHERE id=? AND student=?').get(id,uid)
  check(row,'Writing not found.',404);return row
 }
 function current(row,b){
  check(validRevision(b.revision)&&row.revision===b.revision,'This piece has changed elsewhere. Copy any unsaved writing before reloading.',409)
 }
 function profile(uid){
  const r=sql('SELECT * FROM studio_profiles WHERE student=?').get(uid)
  return {answers:r?JSON.parse(r.draft):{},status:r?.status||'draft',revision:r?.revision||0,note:r?.note||'',hasApproved:!!r?.approved}
 }
 function cleanProfile(b){
  check(b.answers&&typeof b.answers==='object'&&!Array.isArray(b.answers),'Invalid profile.')
  const answers={}
  for(const key of profileFields){
   const value=b.answers[key]??''
   check(text(value,key==='bio'?1500:120),'Check the length of your answers.')
   answers[key]=value.trim()
  }
  check(words(answers.bio)<=100,'About me must be 100 words or fewer.')
  return answers
 }
 function publicProfile(id){
  check(safeId(id),'Author not found.',404)
  const r=sql("SELECT w.student,a.alias,p.approved FROM studio_works w JOIN students s ON s.id=w.student JOIN studio_aliases a ON a.student=w.student LEFT JOIN studio_profiles p ON p.student=w.student WHERE w.id=? AND w.status='published' AND s.verified=1 AND s.paused=0").get(id)
  check(r,'Author not found.',404)
  const works=sql("SELECT id,title,genre,theme,published_at,cover IS NOT NULL AS has_cover FROM studio_works WHERE student=? AND status='published' ORDER BY published_at DESC,id DESC").all(r.student).map(w=>{const out=publicEntry({...w,alias:r.alias});delete out.body;return out})
  return {author:r.alias,avatar:avatar(r.student),answers:r.approved?JSON.parse(r.approved):null,works}
 }
 function list(uid){return {alias:alias(uid),works:sql('SELECT id,title,genre,theme,status,revision,updated_at,published_at,note,cover IS NOT NULL AS has_cover FROM studio_works WHERE student=? ORDER BY updated_at DESC,id DESC').all(uid).map(privateEntry)}}
 function library(latest=false){
  const rows=sql(`SELECT w.student,w.id,w.title,${latest?'':'w.body,'}w.genre,w.theme,w.published_at,a.alias,w.cover IS NOT NULL AS has_cover
    FROM studio_works w JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student
    WHERE w.status='published' AND s.verified=1 AND s.paused=0 ORDER BY w.published_at DESC,w.id DESC LIMIT ${latest?4:100}`).all()
  return {works:rows.map(r=>{const entry=publicEntry(r);if(latest)delete entry.body;else entry.avatar=avatar(r.student);return entry})}
 }
 function coverImage(id,user,admin){
  check(safeId(id),'Cover not found.',404)
  const row=sql('SELECT w.student,w.status,w.cover,s.verified,s.paused FROM studio_works w JOIN students s ON s.id=w.student WHERE w.id=?').get(id)
  check(row?.cover&&(user?.id===row.student||admin&&row.status!=='draft'||user&&row.status==='published'&&row.verified&&!row.paused),'Cover not found.',404)
  return Buffer.from(row.cover)
 }
 function cleanCover(value){
  check(typeof value==='string'&&value.length<=Math.ceil(350*1024/3)*4&&/^[A-Za-z0-9+/]+={0,2}$/.test(value),'Cover must be a PNG under 350 KB.')
  const bytes=Buffer.from(value,'base64')
  check(bytes.length>=33&&bytes.length<=350*1024&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR','Invalid cover image.')
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20)
  check(width>0&&width<=320&&height>0&&height<=400&&bytes[24]===8&&[2,6].includes(bytes[25])&&bytes[28]===0,'Invalid cover dimensions or format.')
  let cleaned
  try{const png=PNG.sync.read(bytes);cleaned=PNG.sync.write(png,{colorType:2,bgColor:{red:255,green:255,blue:255}})}catch{check(false,'Invalid cover image.')}
  check(cleaned.length<=350*1024,'Cover is too large.')
  return cleaned
 }
 function studentAction(b,user){
  const uid=user.id
  switch(b.action){
   case 'profile-get':return {profile:profile(uid)}
   case 'author-profile':return publicProfile(b.id)
   case 'profile-save':case 'profile-submit':{
    const p=profile(uid);current(p,b)
    check(p.status!=='pending','Withdraw your profile before editing.',409)
    const answers=cleanProfile(b),submit=b.action==='profile-submit'
    if(submit){check(Object.values(answers).some(Boolean),'Answer at least one question.');check(b.acknowledged===true,'Confirm there are no personal or contact details.')}
    alias(uid)
    sql("INSERT INTO studio_profiles(student,draft,status,revision,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(student) DO UPDATE SET draft=excluded.draft,status=excluded.status,revision=studio_profiles.revision+1,updated_at=excluded.updated_at").run(uid,JSON.stringify(answers),submit?'pending':'draft',clock())
    return {profile:profile(uid)}
   }
   case 'profile-withdraw':{
    const p=profile(uid);current(p,b);check(p.status==='pending','Profile is not awaiting review.',409)
    sql("UPDATE studio_profiles SET status='draft',revision=revision+1,updated_at=? WHERE student=?").run(clock(),uid)
    return {profile:profile(uid)}
   }
   case 'profile-hide':{
    const p=profile(uid);current(p,b);check(p.hasApproved,'No published profile.',409)
    sql("UPDATE studio_profiles SET approved=NULL,status='draft',revision=revision+1,updated_at=? WHERE student=?").run(clock(),uid)
    return {profile:profile(uid)}
   }
   case 'list':return list(uid)
   case 'library':return library()
   case 'latest':return library(true)
   case 'get':return {work:privateEntry(own(uid,b.id))}
   case 'new':{
    check(sql('SELECT count(*) n FROM studio_works WHERE student=?').get(uid).n<30,'You have reached the 30-piece Studio limit.',409)
    alias(uid)
    const id=Number(sql('INSERT INTO studio_works(student,genre,theme,updated_at) VALUES(?,?,?,?)').run(uid,'Adventure','midnight',clock()).lastInsertRowid)
    return {work:privateEntry(own(uid,id))}
   }
   case 'cover':{
    const row=own(uid,b.id);current(row,b);check(row.status==='draft','Only drafts can be edited.',409)
    const cover=b.image===null?null:cleanCover(b.image)
    sql('UPDATE studio_works SET cover=?,updated_at=?,revision=revision+1 WHERE id=?').run(cover,clock(),row.id)
    return {work:privateEntry(own(uid,row.id))}
   }
   case 'save':case 'submit':{
    const row=own(uid,b.id);current(row,b);check(row.status==='draft','Only drafts can be edited.',409)
    check(text(b.title,100)&&text(b.body,20000)&&studioGenres.includes(b.genre)&&studioThemes.includes(b.theme),'Check the title, genre, cover and writing length.')
    const title=b.title.trim(),body=b.body
    if(b.action==='submit'){
     check(title.length>=1&&words(body)>=20,'Add a title and at least 20 words before submitting.')
     check(b.acknowledged===true,'Confirm that your writing does not contain personal or contact information.')
    }
    const status=b.action==='submit'?'pending':'draft'
    sql('UPDATE studio_works SET title=?,body=?,genre=?,theme=?,status=?,updated_at=?,revision=revision+1 WHERE id=?').run(title,body,b.genre,b.theme,status,clock(),row.id)
    return {work:privateEntry(own(uid,row.id))}
   }
   case 'withdraw':{
    const row=own(uid,b.id);current(row,b);check(row.status!=='draft','This piece is already a draft.',409)
    sql("UPDATE studio_works SET status='draft',published_at=NULL,updated_at=?,revision=revision+1 WHERE id=?").run(clock(),row.id)
    return {work:privateEntry(own(uid,row.id))}
   }
   case 'delete':{
    const row=own(uid,b.id);current(row,b);check(row.status==='draft','Withdraw this piece before deleting it.',409)
    sql('DELETE FROM studio_works WHERE id=?').run(row.id);return {}
   }
   default:check(false,'Unknown Studio action.')
  }
 }
 function adminAction(b){
  if(b.action==='profile-queue'){
   return {profiles:sql("SELECT p.student,p.draft,p.approved,p.status,p.revision,p.note,a.alias,s.name student_name FROM studio_profiles p JOIN studio_aliases a ON a.student=p.student JOIN students s ON s.id=p.student WHERE p.status='pending' OR p.approved IS NOT NULL ORDER BY CASE p.status WHEN 'pending' THEN 0 ELSE 1 END,p.updated_at DESC").all().map(r=>({id:r.student,answers:JSON.parse(r.draft),approved:r.approved?JSON.parse(r.approved):null,status:r.status,revision:r.revision,studentName:r.student_name,author:r.alias,note:r.note}))}
  }
  if(['profile-approve','profile-return','profile-remove'].includes(b.action)){
   check(safeId(b.id),'Profile not found.',404)
   const r=sql('SELECT p.*,s.verified,s.paused FROM studio_profiles p JOIN students s ON s.id=p.student WHERE p.student=?').get(b.id)
   check(r,'Profile not found.',404);current(r,b)
   if(b.action==='profile-approve'){
    check(r.status==='pending'&&r.verified&&!r.paused,'Only pending profiles from active students can be approved.',409)
    check(b.reviewed===true,'Confirm that you have reviewed the profile for personal information.')
    sql("UPDATE studio_profiles SET approved=draft,status='published',note='',revision=revision+1,updated_at=? WHERE student=?").run(clock(),b.id)
   }else if(b.action==='profile-return'){
    check(r.status==='pending','Profile is not awaiting review.',409);check(text(b.note,1000),'Feedback is too long.')
    sql("UPDATE studio_profiles SET status='draft',note=?,revision=revision+1,updated_at=? WHERE student=?").run(b.note.trim(),clock(),b.id)
   }else{
    check(r.approved!==null,'No published profile.',409)
    sql("UPDATE studio_profiles SET approved=NULL,status=CASE WHEN status='published' THEN 'draft' ELSE status END,revision=revision+1,updated_at=? WHERE student=?").run(clock(),b.id)
   }
   return {ok:true}
  }
  if(b.action==='queue'){
   return {works:sql(`SELECT w.*,a.alias,s.name student_name FROM studio_works w JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student
   WHERE w.status IN ('pending','published') ORDER BY CASE w.status WHEN 'pending' THEN 0 ELSE 1 END,w.updated_at DESC LIMIT 200`).all().map(r=>({...privateEntry(r),author:r.alias,studentName:r.student_name}))}
  }
  check(['approve','return'].includes(b.action)&&safeId(b.id),'Unknown review action.')
  const row=sql('SELECT w.*,s.verified,s.paused FROM studio_works w JOIN students s ON s.id=w.student WHERE w.id=?').get(b.id)
  check(row,'Writing not found.',404);current(row,b)
  check(row.status==='pending'||row.status==='published','This work has already been returned.',409)
  if(b.action==='approve'){
   check(row.status==='pending'&&row.verified&&!row.paused,'Only pending work from an active student can be published.',409)
   check(b.reviewed===true&&(!hasCover(row)||b.reviewedCover===true),'Confirm that you have reviewed the writing and cover and checked them for personal information.')
   sql("UPDATE studio_works SET status='published',published_at=?,updated_at=?,note='',revision=revision+1 WHERE id=?").run(clock(),clock(),row.id)
  }else{
   check(text(b.note,1000),'Review note must be 1,000 characters or fewer.')
   sql("UPDATE studio_works SET status='draft',published_at=NULL,note=?,updated_at=?,revision=revision+1 WHERE id=?").run(b.note.trim(),clock(),row.id)
  }
  return {ok:true}
 }
 return {studentAction,adminAction,coverImage}
}
