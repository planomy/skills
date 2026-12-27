import {weeklyWindow,nextSundayCutoff} from './weekly.mjs'
import {cleanCommunityImage} from './image-privacy.mjs'
import {ensureWriterNotices,syncWriterNotices} from './writer-notices.mjs'
const DAY=86400000,WEEK=7*DAY
// Only recognised teacher reaction emojis may be published from a returned review.
const publicEmojiSet=new Set(['👊','💥','🧨','🔥','⚡','🎯','💯','👌','✅','👏','🙌','👍','🏆','⭐','😍','🤩','😎','😊','😁','😂','🤣','😱','😮','🤯','👀','🤔','🧐','💭','✏️','🔍','⚠️','❓','💡','🧠','🚀','✨','❤️','💙','💎'])
const reactionPattern=new RegExp([...publicEmojiSet].sort((a,b)=>b.length-a.length).join('|')+"|[\\p{L}\\p{N}]+(?:[’'-][\\p{L}\\p{N}]+)*|[^\\s]",'gu')
const reactionTokens=s=>Array.from(s.matchAll(reactionPattern),match=>({text:match[0],start:match.index,end:match.index+match[0].length}))
export function publicEmojiReactions(original,marked){
 const a=reactionTokens(original),b=reactionTokens(marked),matches=new Int32Array(b.length).fill(-1)
 // Common case: the teacher only inserted emojis. Match in linear time.
 let cursor=0,exact=true
 for(let j=0;j<b.length;j++){
  if(a[cursor]?.text===b[j].text)matches[j]=cursor++
  else if(!publicEmojiSet.has(b[j].text)){exact=false;break}
 }
 if(cursor!==a.length)exact=false
 if(!exact){
  matches.fill(-1)
  const cols=b.length+1,cells=(a.length+1)*cols
  if(cells<=4000000){
   const dp=new Uint16Array(cells)
   for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--){
    dp[i*cols+j]=a[i].text===b[j].text?1+dp[(i+1)*cols+j+1]:Math.max(dp[(i+1)*cols+j],dp[i*cols+j+1])
   }
   for(let i=0,j=0;i<a.length&&j<b.length;){
    if(a[i].text===b[j].text){matches[j]=i;i++;j++}
    else if(dp[(i+1)*cols+j]>dp[i*cols+j+1])i++
    else j++
   }
  }else{
   // Bound work for unusually large edited copies; retain only unambiguous edge anchors.
   let i=0,j=0
   while(i<a.length&&j<b.length){if(a[i].text===b[j].text){matches[j]=i;i++;j++}else if(publicEmojiSet.has(b[j].text))j++;else break}
   let x=a.length-1,y=b.length-1
   while(x>=i&&y>=j){if(a[x].text===b[y].text){matches[y]=x;x--;y--}else if(publicEmojiSet.has(b[y].text))y--;else break}
  }
 }
 const reactions=[]
 for(let i=0;i<b.length;i++){
  if(matches[i]!==-1||!publicEmojiSet.has(b[i].text))continue
  let prev=i-1,next=i+1
  while(prev>=0&&matches[prev]===-1&&publicEmojiSet.has(b[prev].text))prev--
  while(next<b.length&&matches[next]===-1&&publicEmojiSet.has(b[next].text))next++
  const left=prev>=0?matches[prev]:-1,right=next<b.length?matches[next]:-1
  const at=left>=0?a[left].end:right>=0?a[right].start:-1
  if(at>=0)reactions.push({at,emoji:b[i].text})
 }
 return reactions
}

const words=s=>(s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length
const parse=s=>JSON.parse(s)
const str=(v,max)=>typeof v==='string'&&v.length<=max
const date=t=>new Date(t+10*3600000).toISOString().slice(0,10)
const require=(ok,message='Invalid request',status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const text=(v,max,required=false)=>{require(str(v,max)&&(!required||v.trim()),'Check the required fields.');return v.trim()}
const id=v=>Number.isSafeInteger(v)&&v>0
const validDate=v=>str(v,10)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const milestones={2:50,4:150,8:300,10:500}
// Challenge weeks always run Sunday 5 pm to Sunday 5 pm Brisbane time,
// independent of the legacy mail-report transition date. Count saved activity only.
export function challengeActivity(log,paragraphs,at){
 const weeks=new Map()
 function add(time,key,count){
  if(!count||!Number.isFinite(time)||time>at)return
  const start=nextSundayCutoff(time)-WEEK
  if(!weeks.has(start))weeks.set(start,{start,rounds:0,paragraphs:0})
  weeks.get(start)[key]+=count
 }
 for(const row of log||[])if(row.completed===true)add(row.completedAt??row.time,'rounds',1)
 for(const row of paragraphs||[])for(const event of row.events||[])add(event.at,'paragraphs',event.completed||0)
 return [...weeks.values()]
}
export function createCommunity(db,{clock=Date.now,report,cutover=Infinity,avatar=()=>null,publicAlias=()=>null}){
 const sql=q=>db.prepare(q)
 db.exec(`
 CREATE TABLE IF NOT EXISTS hub_posts(id INTEGER PRIMARY KEY,kind TEXT NOT NULL,data TEXT NOT NULL,flyer TEXT);
 CREATE TABLE IF NOT EXISTS challenge_terms(id INTEGER PRIMARY KEY,label TEXT NOT NULL,start INTEGER NOT NULL UNIQUE,revision INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS challenges(id INTEGER PRIMARY KEY,term INTEGER NOT NULL,slot INTEGER NOT NULL,data TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0,UNIQUE(term,slot));
 CREATE TABLE IF NOT EXISTS archived_challenges(id INTEGER PRIMARY KEY,term INTEGER NOT NULL,slot INTEGER NOT NULL,data TEXT NOT NULL,revision INTEGER NOT NULL,start INTEGER NOT NULL,label TEXT NOT NULL,archived_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS challenge_work(challenge INTEGER NOT NULL,student INTEGER NOT NULL,revision INTEGER NOT NULL DEFAULT 0,body TEXT NOT NULL,marks TEXT NOT NULL,submitted INTEGER,feedback TEXT NOT NULL DEFAULT '',approved INTEGER NOT NULL DEFAULT 0,showcase INTEGER NOT NULL DEFAULT 0,writer INTEGER NOT NULL DEFAULT 0,public_note TEXT NOT NULL DEFAULT '',PRIMARY KEY(challenge,student));
 CREATE TABLE IF NOT EXISTS challenge_rewards(student INTEGER NOT NULL,challenge INTEGER NOT NULL,kind TEXT NOT NULL,points INTEGER NOT NULL,earned INTEGER NOT NULL,PRIMARY KEY(student,challenge,kind));
 CREATE TABLE IF NOT EXISTS challenge_id_sequences(name TEXT PRIMARY KEY,last INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS challenge_work_student ON challenge_work(student);
 CREATE INDEX IF NOT EXISTS challenge_rewards_student ON challenge_rewards(student,earned);
 `)
 // Existing posts gain an optional flyer without changing existing event or announcement data.
 if(!sql('PRAGMA table_info(hub_posts)').all().some(x=>x.name==='flyer'))db.exec('ALTER TABLE hub_posts ADD COLUMN flyer TEXT')
 // One-time scrub of attachments saved by the previous uploader. Keep unreadable
 // originals private for owner recovery rather than serving them or silently losing them.
 db.exec(`CREATE TABLE IF NOT EXISTS community_image_migrations(name TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS community_image_quarantine(kind TEXT NOT NULL,ref INTEGER NOT NULL,image TEXT NOT NULL,quarantined_at INTEGER NOT NULL,PRIMARY KEY(kind,ref));`)
 if(!sql("SELECT 1 FROM community_image_migrations WHERE name='metadata-v1'").get()){
  let changed=0,quarantined=0
  db.exec('BEGIN IMMEDIATE')
  try{
   function scrub(kind,ref,image){
    try{const clean=cleanCommunityImage(image);if(clean!==image)changed++;return clean}
    catch(e){if(e.status!==400)throw e;sql('INSERT OR REPLACE INTO community_image_quarantine VALUES(?,?,?,?)').run(kind,ref,image,clock());quarantined++;return null}
   }
   for(const row of sql('SELECT id,flyer FROM hub_posts WHERE flyer IS NOT NULL').iterate()){
    const clean=scrub('flyer',row.id,row.flyer)
    if(clean!==row.flyer)sql('UPDATE hub_posts SET flyer=? WHERE id=?').run(clean,row.id)
   }
   for(const table of ['challenges','archived_challenges'])for(const row of sql('SELECT id,data FROM '+table).iterate()){
    const data=parse(row.data)
    if(!data.image)continue
    const clean=scrub(table,row.id,data.image)
    if(clean!==data.image){data.image=clean||'';sql('UPDATE '+table+' SET data=? WHERE id=?').run(JSON.stringify(data),row.id)}
   }
   sql("INSERT INTO community_image_migrations VALUES('metadata-v1')").run()
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  if(changed||quarantined)console.warn('Community attachment privacy migration:',changed,'scrubbed,',quarantined,'quarantined')
 }
 function posts(){return sql('SELECT id,kind,data,flyer IS NOT NULL AS hasFlyer FROM hub_posts ORDER BY id DESC').all().map(r=>({id:r.id,kind:r.kind,...parse(r.data),hasFlyer:!!r.hasFlyer}))}
 function validateFlyer(value){return value===null?null:cleanCommunityImage(value)}
 // Existing planners retain their ten weeks; a standalone current-week planner occupies just one.
 if(!sql('PRAGMA table_info(challenge_terms)').all().some(x=>x.name==='weeks'))db.exec('ALTER TABLE challenge_terms ADD COLUMN weeks INTEGER NOT NULL DEFAULT 10')
 sql("INSERT OR IGNORE INTO challenge_id_sequences SELECT 'term',COALESCE(MAX(id),0) FROM challenge_terms").run()
 sql("INSERT OR IGNORE INTO challenge_id_sequences SELECT 'task',MAX(COALESCE((SELECT MAX(id) FROM challenges),0),COALESCE((SELECT MAX(challenge) FROM challenge_work),0),COALESCE((SELECT MAX(challenge) FROM challenge_rewards),0))").run()
 // Review drafts and returned copies never change the student's original body or marks.
 const workColumns=new Set(sql('PRAGMA table_info(challenge_work)').all().map(x=>x.name))
 for(const [name,definition] of [['teacher_draft','TEXT'],['teacher_returned','TEXT'],['review_revision','INTEGER NOT NULL DEFAULT 0'],['returned_at','INTEGER'],['feedback_seen_at','INTEGER'],['showcase_reactions','TEXT'],['archived','INTEGER NOT NULL DEFAULT 0'],['public_copy','TEXT']]){
  if(!workColumns.has(name))db.exec('ALTER TABLE challenge_work ADD COLUMN '+name+' '+definition)
 }
 ensureWriterNotices(db)
 // Include existing published winners without generating repeat alerts on restart.
 db.exec('BEGIN IMMEDIATE');try{syncWriterNotices(db,clock());db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 // Backfill older returned marking so already-featured pieces gain their reactions.
 for(const row of sql('SELECT challenge,student,body,teacher_returned FROM challenge_work WHERE teacher_returned IS NOT NULL AND showcase_reactions IS NULL').all()){
  const returned=parse(row.teacher_returned)
  sql('UPDATE challenge_work SET showcase_reactions=? WHERE challenge=? AND student=?').run(JSON.stringify(publicEmojiReactions(row.body,returned.body)),row.challenge,row.student)
 }
 const nextId=name=>sql('UPDATE challenge_id_sequences SET last=last+1 WHERE name=? RETURNING last').get(name).last
 const createTerm=(label,start,weeks=10)=>{
  require(!sql('SELECT 1 FROM challenge_terms WHERE start<? AND start+weeks*?>?').get(start+weeks*WEEK,WEEK,start),'Term schedules cannot overlap.')
  const id=nextId('term')
  sql('INSERT INTO challenge_terms(id,label,start,weeks) VALUES(?,?,?,?)').run(id,label,start,weeks)
  return id
 }
 const isProtected=c=>!!(sql('SELECT 1 FROM challenge_work WHERE challenge=? LIMIT 1').get(c)||sql('SELECT 1 FROM challenge_rewards WHERE challenge=? LIMIT 1').get(c))
 const removeTasks=(term,ids,revision,mode='unused',confirmation='')=>{
  db.exec('BEGIN IMMEDIATE')
  try{
   const t=sql('SELECT * FROM challenge_terms WHERE id=?').get(term)
   require(t&&t.revision===revision,'Planner changed; refresh first.',409)
   require(Array.isArray(ids)&&ids.every(id)&&new Set(ids).size===ids.length,'Invalid challenge selection.')
   const rows=sql('SELECT id FROM challenges WHERE term=?').all(term)
   require(ids.length>0||rows.length===0,'Select challenges to remove.')
   require(ids.every(x=>rows.some(r=>r.id===x)),'Planner changed; refresh first.',409)
   require(['unused','archive','purge'].includes(mode),'Invalid removal option.')
   if(mode==='purge')require(confirmation==='DELETE','Type DELETE to permanently remove work and rewards.')
   if(mode==='unused')require(ids.every(x=>!isProtected(x)),'Student drafts, submissions or rewards exist. Refresh and choose archive or permanent deletion.',409)
   for(const x of ids){
    if(mode==='archive'&&isProtected(x)){
     sql('INSERT INTO archived_challenges(id,term,slot,data,revision,start,label,archived_at) SELECT c.id,c.term,c.slot,c.data,c.revision,t.start,t.label,? FROM challenges c JOIN challenge_terms t ON t.id=c.term WHERE c.id=?').run(clock(),x)
    }else if(mode==='purge'){
     sql('DELETE FROM challenge_work WHERE challenge=?').run(x)
     sql('DELETE FROM challenge_rewards WHERE challenge=?').run(x)
     sql('DELETE FROM challenge_writer_notices WHERE challenge=?').run(x)
    }
    sql('DELETE FROM challenges WHERE id=? AND term=?').run(x,term)
    syncWriterNotices(db,clock(),x)
   }
   if(rows.length===ids.length)sql('DELETE FROM challenge_terms WHERE id=?').run(term)
   else sql('UPDATE challenge_terms SET revision=revision+1 WHERE id=?').run(term)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const band=u=>Math.floor((u.year-3)/2)
 const getWork=(c,u)=>sql('SELECT * FROM challenge_work WHERE challenge=? AND student=?').get(c,u)
 const asWork=w=>w?{revision:w.revision,body:w.body,marks:parse(w.marks),submitted:w.submitted,approved:!!w.approved,feedback:w.feedback,returned:w.teacher_returned?{...parse(w.teacher_returned),at:w.returned_at,unread:w.feedback_seen_at===null}:null}:null
 // Progress/reward calculations need scheduling and skill settings, not
 // hundreds of kilobytes of base64 image data from every historic challenge.
 const taskRow=r=>({...r,data:parse(r.data),release:r.start+r.slot*WEEK,close:r.start+(r.slot+1)*WEEK})
 const taskQuery=(light=false,one=false)=>{
  const fields=a=>a+'.id,'+a+'.term,'+a+'.slot,'+(light?"json_remove("+a+".data,'$.image') AS data, length(json_extract("+a+".data,'$.image'))>0 AS has_image":a+'.data')+','+a+'.revision'
  return 'SELECT '+fields('c')+',t.start,t.label,NULL AS archived_at FROM challenges c JOIN challenge_terms t ON t.id=c.term'+(one?' WHERE c.id=?':'')+' UNION ALL SELECT '+fields('a')+',a.start,a.label,a.archived_at FROM archived_challenges a'+(one?' WHERE a.id=?':'')+' ORDER BY start,slot,id'
 }
 // Cache only small challenge definitions, never images or student writing.
 // Admin mutations invalidate synchronously; other SQLite connections also
 // invalidate through data_version (including a restore/test fixture).
 let lightTasks=null,lightVersion=-1
 const dataVersion=sql('PRAGMA data_version')
 const allChallenges=(light=false)=>{
  if(!light)return sql(taskQuery()).all().map(taskRow)
  const v=dataVersion.get().data_version
  if(lightTasks===null||lightVersion!==v){lightTasks=sql(taskQuery(true)).all().map(taskRow);lightVersion=v}
  return lightTasks
 }
 const challenge=(c,light=false)=>{if(!id(c))return undefined;const row=sql(taskQuery(light,true)).get(c,c);return row?taskRow(row):undefined}

 const spec=(c,b)=>{if(!c)return null;const override=c.data.bands?.[b];return override?.enabled===false?null:{...c.data,...override,bands:undefined}}
 const visible=(c,u)=>c.data.published&&spec(c,band(u))&&c.close>u.created
 const active=(c,u,at)=>!c.archived_at&&visible(c,u)&&c.release<=at&&at<c.close
 const award=(u,c,kind,points,earned)=>sql('INSERT OR IGNORE INTO challenge_rewards VALUES(?,?,?,?,?)').run(u,c,kind,points,earned)
 function participation(u,p,at,rows=null,works=null){
  const tasks=(rows||allChallenges(true)).filter(c=>visible(c,u)&&c.release<=at)
  let streak=0,best=0,current=null;const qualifyingWeeks=new Set()
  const activity=new Map((p?.challengeActivity||[]).map(w=>[w.start,w]))
  const submissions=works||new Map(sql('SELECT challenge,submitted FROM challenge_work WHERE student=?').all(u.id).map(w=>[w.challenge,w]))
  const rewards=new Map(sql('SELECT challenge,kind,earned FROM challenge_rewards WHERE student=?').all(u.id).map(r=>[r.challenge+':'+r.kind,r.earned]))
  const earn=(c,kind,points,earned)=>{const key=c+':'+kind;if(!rewards.has(key)){award(u.id,c,kind,points,earned);rewards.set(key,earned)}}

  for(const c of tasks){
   const {rounds=0,paragraphs=0}=activity.get(c.release)||{}
   const w=submissions.get(c.id),submitted=!!(w?.submitted&&w.submitted<=at&&w.submitted<c.close)
   if(submitted&&!c.archived_at)earn(c.id,'submission',200,w.submitted)
   // Archived weeks are frozen at their earned rewards, never award new points retroactively.
   const trifecta=c.archived_at?rewards.has(c.id+':trifecta')&&rewards.get(c.id+':trifecta')<=at:rounds>=3&&paragraphs>=1&&submitted
   if(trifecta&&!qualifyingWeeks.has(c.release)){
    streak++;best=Math.max(best,streak);qualifyingWeeks.add(c.release)
    if(!c.archived_at){
     const earned=Math.min(at,c.close-1)
     earn(c.id,'trifecta',150,earned)
     if(milestones[streak])earn(c.id,'streak-'+streak,milestones[streak],earned)
    }
   }else if(!c.archived_at&&at>=c.close&&!qualifyingWeeks.has(c.release))streak=0
   if(!c.archived_at&&at<c.close)current={rounds,paragraphs,submitted,trifecta,close:c.close}
  }
  const total=sql('SELECT COALESCE(SUM(points),0) AS n FROM challenge_rewards WHERE student=? AND earned<=?').get(u.id,at).n
  return {current,streak,best,total}
 }
 function prepareEnrichment(p,at){
  const u=sql('SELECT id,year,created FROM students WHERE id=?').get(p.uid);if(!u)return null
  const progress=participation(u,p,at),byWeek=new Map()
  for(const x of sql('SELECT * FROM challenge_rewards WHERE student=? AND earned<=?').all(u.id,at)){
   const start=weeklyWindow(x.earned,-1,cutover).start
   if(!byWeek.has(start))byWeek.set(start,[])
   byWeek.get(start).push(x)
  }
  return {progress,byWeek}
 }
 function enrich(p,r,at,prepared=prepareEnrichment(p,at)){
  if(!prepared)return r
  const {progress,byWeek}=prepared,rewards=byWeek.get(r.start)||[]
  const bonus=rewards.reduce((n,x)=>n+x.points,0)
  const submitted=rewards.some(x=>x.kind==='submission'),trifecta=rewards.some(x=>x.kind==='trifecta')
  if(submitted||bonus){r.engaged=true;r.points+=bonus;r.community={submitted,trifecta,bonus,streak:progress.streak};r.encouragement=[r.encouragement,submitted?'You submitted your Weekly Challenge!':'',trifecta?'You completed your Weekly Trifecta!':''].filter(Boolean).join(' ')}
  if(trifecta)r.awards.push({name:'Weekly Trifecta',detail:'For completing skills, a paragraph and the Weekly Challenge in one week.',symbol:'★',color:'#2455c5'})
  return r
 }
 function offsets(uid,at){
  const w=weeklyWindow(at,0,cutover)
  return sql('SELECT earned FROM challenge_rewards WHERE student=? AND earned<=?').all(uid,at).map(x=>(w.start-weeklyWindow(x.earned,-1,cutover).start)/7).filter(x=>Number.isInteger(x)&&x>=0)
 }
 function student(u,imageLinks=false){
  const at=clock(),p=report(u.id,at),rows=allChallenges(imageLinks),works=new Map(sql('SELECT * FROM challenge_work WHERE student=?').all(u.id).map(w=>[w.challenge,w]))
  const progress=participation(u,p,at,rows,works)
  const tasks=rows.filter(c=>visible(c,u)&&c.release<=at),byId=new Map(rows.map(c=>[c.id,c]))
  const own=tasks.filter(c=>c.archived_at?works.has(c.id):c.close>at||works.get(c.id)?.submitted).map(c=>({id:c.id,title:c.data.title,genre:c.data.genre,release:c.release,close:c.close,slot:c.slot,term:c.label,spec:{...spec(c,band(u)),...(imageLinks?{image:'',...(c.has_image?{imageUrl:'/api/challenge-image/'+c.id+'?v='+c.revision}:{})}:{})},work:asWork(works.get(c.id)),current:!c.archived_at&&at<c.close,archived:!!c.archived_at}))
  const visiblePosts=posts().filter(r=>r.kind!=='event'||r.date>=date(at)).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(a.kind==='event'&&b.kind==='event'?a.date.localeCompare(b.date):b.id-a.id))
  // Legacy flags alone are not permission to expose unreviewed original writing.
  // Only the explicitly approved snapshot is sent; private annotations and real names never leave this endpoint.
  const showcased=sql('SELECT w.*,s.year FROM challenge_work w JOIN students s ON s.id=w.student JOIN challenges c ON c.id=w.challenge WHERE w.submitted IS NOT NULL AND (w.showcase=1 OR w.writer=1) AND w.public_copy IS NOT NULL AND s.verified=1 AND s.paused=0 ORDER BY w.submitted DESC').all().map(w=>{
   const copy=parse(w.public_copy)
   return {first:publicAlias(w.student)||'Young author',avatar:avatar(w.student),body:copy.body,marks:copy.marks,reactions:[],note:copy.note,writer:!!w.writer,showcase:!!w.showcase,title:byId.get(w.challenge)?.data.title||'',skills:spec(byId.get(w.challenge),Math.floor((w.year-3)/2))?.skills||[]}
  })
  return {tasks:own,progress,posts:visiblePosts,showcased,at}
 }
 function adminView(){
  const terms=sql('SELECT * FROM challenge_terms ORDER BY start DESC').all()
  const tasks=allChallenges().map(c=>({...c,locked:isProtected(c.id),submissions:sql('SELECT COUNT(*) n FROM challenge_work WHERE challenge=? AND submitted IS NOT NULL').get(c.id).n}))
  return {terms,tasks:tasks.filter(t=>!t.archived_at),archivedTasks:tasks.filter(t=>t.archived_at),posts:posts(),at:clock()}
 }
 function validateSpec(v,base=false){
  require(v&&typeof v==='object')
  const min=Number(v.min),max=Number(v.max)
  require(Number.isInteger(min)&&Number.isInteger(max)&&min>=10&&max>=min&&max<=1500,'Set a valid word range (10–1,500).')
  require(Array.isArray(v.skills)&&v.skills.length>=1&&v.skills.length<=12&&new Set(v.skills).size===v.skills.length&&v.skills.every(k=>Number.isInteger(k)&&k>=0&&k<35),'Choose 1–12 distinct skills.')
  return {min,max,skills:v.skills,enabled:v.enabled!==false}
 }
 function taskData(v){
  const main=validateSpec(v,true)
  const genre=text(v.genre,40,true);require(['Narrative','Persuasive','Informative','Analytical'].includes(genre))
  const bands={};for(const [k,value] of Object.entries(v.bands||{})){require(/^[0-4]$/.test(k));bands[k]=value.enabled===false?{enabled:false}:validateSpec(value)}
  const image=v.image?cleanCommunityImage(v.image):''
  return {...main,title:text(v.title,120,true),genre,instructions:text(v.instructions,6000,true),image,bands,published:v.published===true}
 }
 function saveTask(b){
  const t=sql('SELECT * FROM challenge_terms WHERE id=?').get(b.term)
  require(t&&Number.isInteger(b.slot)&&b.slot>=0&&b.slot<t.weeks,'Invalid week.')
  const old=sql('SELECT * FROM challenges WHERE term=? AND slot=?').get(t.id,b.slot)
  require(!old||old.revision===b.revision,'Challenge changed; refresh first.',409)
  require(!old||!isProtected(old.id),'Student drafts or submissions exist. Duplicate this challenge into a future slot to change requirements.',409)
  require(t.start+(b.slot+1)*WEEK>clock(),'That week has closed.')
  const data=taskData(b.data)
  if(old)sql('UPDATE challenges SET data=?,revision=revision+1 WHERE id=?').run(JSON.stringify(data),old.id)
  else sql('INSERT INTO challenges(id,term,slot,data) VALUES(?,?,?,?)').run(nextId('task'),t.id,b.slot,JSON.stringify(data))
  sql('UPDATE challenge_terms SET revision=revision+1 WHERE id=?').run(t.id)
 }
 function reviewData(v,w,c,student,feedback){
  require(v&&str(v.body,30000)&&Array.isArray(v.marks)&&v.marks.length<=100&&Array.isArray(v.bold)&&v.bold.length<=200&&Array.isArray(v.comments)&&v.comments.length<=100,'Invalid teacher annotations.')
  const validRange=x=>x&&Number.isInteger(x.start)&&Number.isInteger(x.end)&&x.start>=0&&x.end>x.start&&x.end<=v.body.length&&v.body.slice(x.start,x.end).trim()
  const allowed=new Set([...parse(w.marks).map(x=>x.skill),...(spec(c,Math.floor((student.year-3)/2))?.skills||[])])
  const marks=v.marks.map(x=>{require(validRange(x)&&allowed.has(x.skill),'Invalid skill annotation.');return {start:x.start,end:x.end,skill:x.skill}})
  const bold=v.bold.map(x=>{require(validRange(x),'Invalid bold selection.');return {start:x.start,end:x.end}})
  const comments=v.comments.map(x=>{require(validRange(x),'Invalid comment selection.');return {start:x.start,end:x.end,text:text(x.text,500,true)}})
  return {body:v.body,marks,bold,comments,feedback:text(feedback||'',6000)}
 }
 function publicCopy(w,review=null,note=w.public_note){
  const marked=review|| (w.teacher_draft?parse(w.teacher_draft):w.teacher_returned?parse(w.teacher_returned):{body:w.body,marks:parse(w.marks)})
  return JSON.stringify({body:marked.body,marks:marked.marks,note})
 }
 function adminAction(b){
  lightTasks=null
  const at=clock()
  switch(b.action){
   case 'admin':return adminView()
   case 'term':{
    require(validDate(b.start),'Choose a Sunday date.')
    const start=Date.parse(b.start+'T07:00:00Z')
    require(new Date(start).getUTCDay()===0,'The first challenge releases on Sunday at 5 pm Brisbane time.')
    createTerm(text(b.label,60,true),start);break
   }
   case 'current-term':{
    const start=nextSundayCutoff(at)-WEEK
    const existing=sql('SELECT * FROM challenge_terms WHERE start<=? AND start+weeks*?>?').get(start,WEEK,start)
    const currentTerm=existing?.id??createTerm('Week of '+date(start),start,1)
    return {...adminView(),currentTerm}
   }
   case 'task':saveTask(b);break
   case 'delete-tasks':removeTasks(b.term,b.ids,b.revision,b.mode,b.confirmation);break
   case 'purge-archived':{
    require(b.confirmation==='DELETE','Type DELETE to permanently remove work and rewards.')
    db.exec('BEGIN IMMEDIATE');try{
     const c=sql('SELECT * FROM archived_challenges WHERE id=?').get(b.id);require(c&&c.revision===b.revision,'Archived challenge changed; refresh first.',409)
     sql('DELETE FROM challenge_work WHERE challenge=?').run(c.id)
     sql('DELETE FROM challenge_rewards WHERE challenge=?').run(c.id)
     sql('DELETE FROM archived_challenges WHERE id=?').run(c.id)
     sql('DELETE FROM challenge_writer_notices WHERE challenge=?').run(c.id)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
    break
   }
   case 'delete-task':{
    const c=challenge(b.id);require(c,'Challenge not found.',404)
    const t=sql('SELECT * FROM challenge_terms WHERE id=?').get(c.term);require(t&&!c.archived_at,'Challenge is archived.',409)
    removeTasks(t.id,[c.id],t.revision);break
   }
   case 'reorder':{
    const t=sql('SELECT * FROM challenge_terms WHERE id=?').get(b.term)
    require(t&&t.revision===b.revision,'Planner changed; refresh.',409)
    require(Array.isArray(b.order)&&b.order.length===t.weeks&&b.order.every(x=>x===null||id(x)),'Invalid order.')
    const rows=allChallenges().filter(c=>c.term===t.id&&!c.archived_at),requested=b.order.filter(Boolean)
    require(requested.length===rows.length&&new Set(requested).size===rows.length&&rows.every(c=>requested.includes(c.id)),'Invalid challenge order.')
    for(const c of rows){const next=b.order.indexOf(c.id);require(next===c.slot||(c.release>at&&t.start+next*WEEK>at&&!isProtected(c.id)),'Released challenges cannot be moved.')}
    db.exec('BEGIN IMMEDIATE');try{sql('UPDATE challenges SET slot=slot+20 WHERE term=?').run(t.id);b.order.forEach((v,i)=>{if(v)sql('UPDATE challenges SET slot=?,revision=revision+1 WHERE id=?').run(i,v)});sql('UPDATE challenge_terms SET revision=revision+1 WHERE id=?').run(t.id);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}break
   }
   case 'post':{
    require(['announcement','event'].includes(b.kind))
    const v=b.data||{},data={title:text(v.title,120,true),body:text(v.body||'',3000),pinned:v.pinned===true}
    if(b.kind==='event'){require(validDate(v.date),'Choose an event date.');data.date=v.date;data.time=text(v.time||'',100);data.link=text(v.link||'',1000);if(data.link){let u;try{u=new URL(data.link)}catch{}require(u?.protocol==='https:'&&!u.username&&!u.password,'Use a valid HTTPS booking link.')}}
    const replaceFlyer=b.kind!=='event'||Object.hasOwn(v,'flyer'),flyer=b.kind==='event'&&replaceFlyer?validateFlyer(v.flyer):null
    if(b.id){
     require(id(b.id)&&sql('SELECT 1 FROM hub_posts WHERE id=?').get(b.id))
     if(replaceFlyer)sql('UPDATE hub_posts SET kind=?,data=?,flyer=? WHERE id=?').run(b.kind,JSON.stringify(data),flyer,b.id)
     else sql('UPDATE hub_posts SET kind=?,data=? WHERE id=?').run(b.kind,JSON.stringify(data),b.id)
    }else sql('INSERT INTO hub_posts(kind,data,flyer) VALUES(?,?,?)').run(b.kind,JSON.stringify(data),flyer)
    break
   }
   case 'delete-post':require(id(b.id));sql('DELETE FROM hub_posts WHERE id=?').run(b.id);break
   case 'submissions':{
    const c=challenge(b.id);require(c,'Challenge not found.',404)
    return {challenge:c,rows:sql('SELECT w.*,s.name,s.year FROM challenge_work w JOIN students s ON s.id=w.student WHERE w.challenge=? AND w.submitted IS NOT NULL ORDER BY s.name').all(c.id).map(w=>({...w,marks:parse(w.marks),spec:spec(c,Math.floor((w.year-3)/2))}))}
   }
   case 'review-flags':{
    const c=challenge(b.challenge),w=getWork(b.challenge,b.student);require(c&&w?.submitted,'Submission not found.',404)
    require(['showcase','writer','archived'].includes(b.flag)&&typeof b.value==='boolean')
    require(b.reviewRevision===w.review_revision,'Review changed. Refresh submissions before updating.',409)
    const flag=b.flag,value=Number(b.value)
    require(!value||flag==='archived'||b.permission===true,'Confirm permission to publish this student’s work.')
    const others=flag==='writer'&&value?sql('SELECT student,review_revision FROM challenge_work WHERE challenge=? AND writer=1 AND student<>? ORDER BY student').all(c.id,w.student):[]
    if(others.length)require(Array.isArray(b.replaceWriters)&&JSON.stringify(b.replaceWriters)===JSON.stringify(others.map(x=>x.student)),'Another Writer of the Week is selected. Refresh and confirm replacement.',409)
    const touched=[{student:w.student,review_revision:w.review_revision},...others]
    db.exec('BEGIN IMMEDIATE')
    try{
     if(others.length)sql('UPDATE challenge_work SET writer=0,review_revision=review_revision+1 WHERE challenge=? AND writer=1 AND student<>?').run(c.id,w.student)
     sql('UPDATE challenge_work SET '+flag+'=?,review_revision=review_revision+1 WHERE challenge=? AND student=?').run(value,c.id,w.student)
     if(flag!=='archived'){
      if(value)sql('UPDATE challenge_work SET public_copy=? WHERE challenge=? AND student=?').run(publicCopy(w),c.id,w.student)
      else sql('UPDATE challenge_work SET public_copy=NULL WHERE challenge=? AND student=? AND showcase=0 AND writer=0').run(c.id,w.student)
     }
     sql('UPDATE challenge_work SET public_copy=NULL WHERE challenge=? AND showcase=0 AND writer=0').run(c.id)
     syncWriterNotices(db,at,c.id)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
    return {ok:true,flags:touched.map(x=>({...sql('SELECT student,showcase,writer,archived,review_revision,public_copy IS NOT NULL AS published_copy FROM challenge_work WHERE challenge=? AND student=?').get(c.id,x.student),priorRevision:x.review_revision}))}
   }
   case 'review':{
    const c=challenge(b.challenge),w=getWork(b.challenge,b.student);require(c&&w?.submitted,'Submission not found.',404)
    const showcase=typeof b.showcase==='boolean'?b.showcase:!!w.showcase,writer=typeof b.writer==='boolean'?b.writer:!!w.writer
    const publish=showcase||writer
    if(b.writer===true&&!w.writer)require(!sql('SELECT 1 FROM challenge_work WHERE challenge=? AND writer=1 AND student<>?').get(c.id,w.student),'Select or replace Writer of the Week from the student list.',409)
    require(!publish||b.permission===true||w.showcase||w.writer,'Confirm permission to publish this student’s work.')
    const approved=!!w.approved||b.approved===true,publicNote=text(b.publicNote||'',2000)
    require(b.reviewRevision===w.review_revision,'Feedback changed. Refresh submissions before saving.',409)
    const student=sql('SELECT year FROM students WHERE id=?').get(w.student)
    require(student,'Student not found.',404)
    const review=reviewData(b.annotation,w,c,student,b.feedback),encoded=JSON.stringify(review),send=b.returnToStudent===true
    db.exec('BEGIN IMMEDIATE')
    try{
     const nextCopy=publicCopy(w,review,publicNote)
     // A saved redaction must not leave previously approved unsafe text visible.
     // Changing the public text requires fresh explicit permission; private comments can be saved independently.
     const publishedCopy=publish&&(b.permission===true||w.public_copy===nextCopy)?nextCopy:null
     sql('UPDATE challenge_work SET teacher_draft=?,review_revision=review_revision+1,approved=?,showcase=?,writer=?,public_note=?,public_copy=? WHERE challenge=? AND student=?').run(encoded,Number(approved),Number(showcase),Number(writer),publicNote,publishedCopy,c.id,w.student)
     if(send)sql('UPDATE challenge_work SET teacher_returned=?,returned_at=?,feedback_seen_at=NULL,feedback=?,showcase_reactions=? WHERE challenge=? AND student=?').run(encoded,at,review.feedback,JSON.stringify(publicEmojiReactions(w.body,review.body)),c.id,w.student)
     if(approved)award(w.student,c.id,'approved',100,at)
     syncWriterNotices(db,at,c.id)
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
    return {ok:true,reviewRevision:w.review_revision+1,returnedAt:send?at:w.returned_at,publishedCopy:!!sql('SELECT public_copy FROM challenge_work WHERE challenge=? AND student=?').get(c.id,w.student).public_copy}
   }
   default:require(false,'Unknown admin operation.')
  }
  return adminView()
 }
 function challengeImage(task,u){
  const at=clock(),c=challenge(task)
  require(c&&visible(c,u)&&c.release<=at,'Challenge image not found.',404)
  const w=getWork(c.id,u.id)
  require(c.archived_at?!!w:c.close>at||!!w?.submitted,'Challenge image not found.',404)
  const image=spec(c,band(u))?.image
  require(typeof image==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(image),'Challenge image not found.',404)
  return image
 }
 function studentAction(b,u){
  if(b.action==='view')return student(u,b.imageLinks===true)
  if(b.action==='event-flyer'){
   require(id(b.id),'Event not found.',404)
   const row=sql("SELECT data,flyer FROM hub_posts WHERE id=? AND kind='event'").get(b.id)
   require(row&&parse(row.data).date>=date(clock()),'Event not found.',404)
   return {image:row.flyer||''}
  }
  require(['draft','submit','feedback-seen'].includes(b.action),'Unknown operation.')
  const at=clock(),c=challenge(b.id,true);require(c&&visible(c,u),'Challenge not found.',404)
  const w=getWork(c.id,u.id)
  if(b.action==='feedback-seen'){
   require(w?.submitted&&w.teacher_returned,'Feedback not found.',404)
   // Only acknowledge the exact returned version the student opened.
   if(b.returnedAt===w.returned_at)sql('UPDATE challenge_work SET feedback_seen_at=? WHERE challenge=? AND student=?').run(at,c.id,u.id)
   return {work:asWork(getWork(c.id,u.id))}
  }
  if(w?.submitted&&b.action==='submit'&&!c.archived_at)return {work:asWork(w),progress:participation(u,report(u.id,at),at)}
  require(active(c,u,at)&&!w?.submitted,'This challenge is closed or already submitted.',409)
  if(b.action==='draft'&&w&&w.revision===b.revision+1&&w.body===b.body&&w.marks===JSON.stringify(b.marks))return {work:asWork(w)}
  require((w?.revision||0)===b.revision,'Draft changed on another device. Reopen the challenge before saving.',409)
  require(str(b.body,15000)&&Array.isArray(b.marks)&&b.marks.length<=100,'Writing is too long or annotations are invalid.')
  const s=spec(c,band(u)),marks=b.marks.map(m=>{require(m&&Number.isInteger(m.skill)&&s.skills.includes(m.skill)&&Number.isInteger(m.start)&&Number.isInteger(m.end)&&m.start>=0&&m.end>m.start&&m.end<=b.body.length&&b.body.slice(m.start,m.end).trim(),'Invalid annotation.');return {skill:m.skill,start:m.start,end:m.end}})
  const n=words(b.body)
  // Allow a previously saved over-limit draft to be shortened, but never expanded.
  require(n<=s.max||(b.action==='draft'&&w&&words(w.body)>s.max&&n<=words(w.body)),'Maximum '+s.max+' words. Shorten your paragraph.')
  if(b.action==='submit'){require(n>=s.min&&n<=s.max,'Write '+s.min+'–'+s.max+' words before submitting.');require(s.skills.every(k=>marks.some(m=>m.skill===k)),'Annotate every required skill before submitting.')}
  const rev=(w?.revision||0)+1,submitted=b.action==='submit'?at:null
  db.exec('BEGIN IMMEDIATE');try{
   sql('INSERT INTO challenge_work(challenge,student,revision,body,marks,submitted) VALUES(?,?,?,?,?,?) ON CONFLICT(challenge,student) DO UPDATE SET revision=excluded.revision,body=excluded.body,marks=excluded.marks,submitted=excluded.submitted').run(c.id,u.id,rev,b.body,JSON.stringify(marks),submitted)
   if(submitted)award(u.id,c.id,'submission',200,at)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  return {work:asWork(getWork(c.id,u.id)),...(submitted?{progress:participation(u,report(u.id,at),at)}:{})}
 }
 return {studentAction,adminAction,enrich,offsets,participation,challengeImage,prepareEnrichment}
}
