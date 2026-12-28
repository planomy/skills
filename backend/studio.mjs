import {nextSundayCutoff} from './weekly.mjs'
import { randomInt } from 'node:crypto'
import { PNG } from 'pngjs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
export const studioGenres=['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other']
export const studioThemes=['midnight','forest','sun','ocean','berry','dusk','violet','ember','storm','rose','gold','glacier','space','desert','jungle','noir','coral','electric','lavender','crimson','teal','copper','slate','verdant']
const check=(ok,message='Invalid request',status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const safeId=x=>Number.isSafeInteger(x)&&x>0
const validRevision=x=>Number.isSafeInteger(x)&&x>=0
const text=(x,max)=>typeof x==='string'&&x.length<=max
const words=s=>(s.trim().match(/\S+/gu)||[]).length
const validCoverTemplate=x=>Number.isInteger(x)&&x>=1&&x<=100
const templateField=r=>validCoverTemplate(r.cover_template)?{coverTemplate:r.cover_template}:{}
const hasCover=r=>!!(r.has_cover||r.cover||validCoverTemplate(r.cover_template))
const editorialStart=1000000000000
const editorialId=id=>safeId(id)&&id>=editorialStart
const publicEntry=r=>({...(r.staff?{staff:true,revision:r.revision}:{}),...(r.featured_at?{featured:true}:{}),hasCover:hasCover(r),...templateField(r),id:r.id,title:r.title,body:r.body,genre:r.genre,theme:r.theme,author:r.alias,publishedAt:r.published_at})
const privateEntry=r=>({hasCover:hasCover(r),...templateField(r),id:r.id,title:r.title,body:r.body,genre:r.genre,theme:r.theme,status:r.status,revision:r.revision,updatedAt:r.updated_at,publishedAt:r.published_at,note:r.note})
export const profileFields=['genre','favourite','superpower','inspiration','world','project','threeWords','bio']
export function createStudio(db,{clock=Date.now,avatar=()=>null}={}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS studio_aliases(student INTEGER PRIMARY KEY REFERENCES students(id), alias TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS studio_pen_names(
  student INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  requested TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','pending','returned','approved')),
  revision INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL
 );
 CREATE TABLE IF NOT EXISTS studio_works(
  id INTEGER PRIMARY KEY AUTOINCREMENT,student INTEGER NOT NULL REFERENCES students(id),
  title TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',genre TEXT NOT NULL,
  theme TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published')),
  revision INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,published_at INTEGER,note TEXT NOT NULL DEFAULT ''
 );
 -- Admin-authored publications have a distinct ID range and no student/reward identity.
 CREATE TABLE IF NOT EXISTS studio_editorial_works(
  id INTEGER PRIMARY KEY CHECK(id>=1000000000000), author TEXT NOT NULL, title TEXT NOT NULL,
  body TEXT NOT NULL, chapter_title TEXT NOT NULL DEFAULT '', chapters TEXT NOT NULL DEFAULT '[]',
  genre TEXT NOT NULL, theme TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','published')),
  revision INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL, published_at INTEGER, featured_at INTEGER, cover BLOB
 );
 CREATE TABLE IF NOT EXISTS studio_chapters(
  id INTEGER PRIMARY KEY AUTOINCREMENT, work INTEGER NOT NULL REFERENCES studio_works(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, title TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published')),
  revision INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,published_at INTEGER,note TEXT NOT NULL DEFAULT '',
  UNIQUE(work,position)
 );
 CREATE TABLE IF NOT EXISTS studio_profiles(
  student INTEGER PRIMARY KEY REFERENCES students(id), draft TEXT NOT NULL DEFAULT '{}',
  approved TEXT, status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published')),
  revision INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL
 );
 -- Private, durable verdicts. No public feeds or email use this table.
 CREATE TABLE IF NOT EXISTS studio_review_notices(
  id INTEGER PRIMARY KEY AUTOINCREMENT,student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  topic TEXT NOT NULL CHECK(topic IN ('work','chapter','profile','pen-name')),
  outcome TEXT NOT NULL CHECK(outcome IN ('approved','returned','removed')),
  work INTEGER NOT NULL DEFAULT 0,chapter INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL DEFAULT '',created INTEGER NOT NULL,read_at INTEGER
 );
 CREATE INDEX IF NOT EXISTS studio_review_notices_inbox ON studio_review_notices(student,created DESC);
 CREATE TABLE IF NOT EXISTS studio_versions(
  id INTEGER PRIMARY KEY AUTOINCREMENT, student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, work INTEGER NOT NULL, chapter INTEGER NOT NULL,
  saved_at INTEGER NOT NULL, payload BLOB NOT NULL
 );
 CREATE INDEX IF NOT EXISTS studio_version_lookup ON studio_versions(student,work,chapter,id DESC);
 CREATE TABLE IF NOT EXISTS studio_trash(
  id INTEGER PRIMARY KEY AUTOINCREMENT, student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, work INTEGER NOT NULL, chapter INTEGER NOT NULL,
  deleted_at INTEGER NOT NULL, title TEXT NOT NULL, payload BLOB NOT NULL
 );
 CREATE INDEX IF NOT EXISTS studio_trash_lookup ON studio_trash(student,deleted_at);
 CREATE TABLE IF NOT EXISTS studio_save_receipts(
  student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, work INTEGER NOT NULL, chapter INTEGER NOT NULL, save_id TEXT NOT NULL, hash TEXT NOT NULL, revision INTEGER NOT NULL,
  PRIMARY KEY(student,work,chapter)
 );
 CREATE TABLE IF NOT EXISTS studio_creation_receipts(
  student INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, save_id TEXT NOT NULL, work INTEGER NOT NULL, chapter INTEGER NOT NULL, hash TEXT NOT NULL, revision INTEGER NOT NULL,
  PRIMARY KEY(student,save_id)
 );
 -- Reader activity belongs to a signed-in reader and a real publication. No messages or identities are public.
 CREATE TABLE IF NOT EXISTS studio_reader_activity(
  reader INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE, work INTEGER NOT NULL,
  listed INTEGER NOT NULL DEFAULT 0, saved INTEGER NOT NULL DEFAULT 0, last_chapter INTEGER NOT NULL DEFAULT 0,
  opened_at INTEGER, updated_at INTEGER NOT NULL, finished_at INTEGER, finished_chapter INTEGER,
  reactions INTEGER NOT NULL DEFAULT 0, message INTEGER,
  PRIMARY KEY(reader,work)
 );
 CREATE INDEX IF NOT EXISTS studio_reader_work ON studio_reader_activity(work,reader);
 CREATE INDEX IF NOT EXISTS studio_reader_shelf ON studio_reader_activity(reader,listed,updated_at DESC);
 CREATE INDEX IF NOT EXISTS studio_student ON studio_works(student,updated_at DESC);
 CREATE INDEX IF NOT EXISTS studio_status ON studio_works(status,published_at DESC);
 `)
 if(!db.prepare('PRAGMA table_info(studio_works)').all().some(c=>c.name==='cover'))db.exec('ALTER TABLE studio_works ADD COLUMN cover BLOB')
 if(!db.prepare('PRAGMA table_info(studio_works)').all().some(c=>c.name==='cover_template'))db.exec('ALTER TABLE studio_works ADD COLUMN cover_template INTEGER')
 if(!db.prepare('PRAGMA table_info(studio_works)').all().some(c=>c.name==='featured_at'))db.exec('ALTER TABLE studio_works ADD COLUMN featured_at INTEGER')
 for(const column of ['chapter_title','public_chapter_title'])if(!db.prepare('PRAGMA table_info(studio_works)').all().some(c=>c.name===column))db.exec("ALTER TABLE studio_works ADD COLUMN "+column+" TEXT NOT NULL DEFAULT ''")
 // Exact word count for finding longer, single-chapter publications.
 db.function('studio_word_count',{deterministic:true},body=>words(body||''))
 const sql=q=>db.prepare(q)
 const editorialSelect="SELECT e.*,e.author alias,NULL student,1 staff,e.cover IS NOT NULL has_cover FROM studio_editorial_works e"
 const editorialParts=r=>[{id:0,position:1,title:r.chapter_title,body:r.body,published_at:r.published_at},...JSON.parse(r.chapters).map((c,i)=>({...c,id:i+1,position:i+2,published_at:r.published_at}))]
 const editorialEntry=r=>({id:r.id,title:r.title,author:r.author,genre:r.genre,theme:r.theme,status:r.status,revision:r.revision,updatedAt:r.updated_at,publishedAt:r.published_at,featured:!!r.featured_at,hasCover:hasCover(r)})
 const editorialGet=id=>{check(editorialId(id),'Publication not found.',404);const r=sql(editorialSelect+' WHERE e.id=?').get(id);check(r,'Publication not found.',404);return r}
 const editorialDetail=r=>({...editorialEntry(r),parts:editorialParts(r).map(({title,body})=>({title,body}))})
 function featuredCount(){return sql("SELECT (SELECT count(*) FROM studio_works WHERE status='published' AND featured_at IS NOT NULL)+(SELECT count(*) FROM studio_editorial_works WHERE status='published' AND featured_at IS NOT NULL) n").get().n}
 function editorialAction(b){
  if(b.action==='editor-list')return {works:sql(editorialSelect+' ORDER BY e.updated_at DESC,e.id DESC').all().map(editorialEntry)}
  if(b.action==='editor-get')return {work:editorialDetail(editorialGet(b.id))}
  const r=b.id===0&&b.action==='editor-save'?null:editorialGet(b.id)
  if(r)current(r,b)
  if(b.action==='editor-unpublish'){
   check(r.status==='published','This publication is already private.',409)
   sql("UPDATE studio_editorial_works SET status='draft',published_at=NULL,featured_at=NULL,revision=revision+1,updated_at=? WHERE id=?").run(clock(),r.id)
   return {work:editorialDetail(editorialGet(r.id))}
  }
  check(text(b.title,100)&&b.title.trim()&&text(b.author,100)&&b.author.trim(),'Enter a title and author name (up to 100 characters).')
  check(studioGenres.includes(b.genre)&&studioThemes.includes(b.theme),'Choose a valid genre and cover theme.')
  check(typeof b.publish==='boolean'&&Array.isArray(b.parts)&&b.parts.length>=1&&b.parts.length<=30&&b.parts.every(c=>c&&text(c.title,100)&&text(c.body,20000)),'Use up to 30 chapters, each at most 20,000 characters.')
  check(!b.publish||b.parts.every(c=>c.body.trim()),'Complete all chapters before publishing.')
  check(r?.status!=='published'||b.publish,'Use Unpublish to make live writing private.',409)
  const cover=b.image===undefined?r?.cover||null:b.image===null?null:cleanCover(b.image)
  const at=clock(),status=b.publish?'published':'draft',publishedAt=b.publish?at:null
  const [first,...rest]=b.parts
  // Keep part positions stable; editing a published book updates its publication date.
  const fields=[b.author.trim(),b.title.trim(),first.body,first.title.trim(),JSON.stringify(rest.map(c=>({title:c.title.trim(),body:c.body}))),b.genre,b.theme,status,at,publishedAt,cover]
  let id=r?.id
  if(r)sql('UPDATE studio_editorial_works SET author=?,title=?,body=?,chapter_title=?,chapters=?,genre=?,theme=?,status=?,updated_at=?,published_at=?,cover=?,revision=revision+1 WHERE id=?').run(...fields,id)
  else {
   id=sql('SELECT COALESCE(MAX(id)+1,?) id FROM studio_editorial_works').get(editorialStart).id
   sql('INSERT INTO studio_editorial_works(id,author,title,body,chapter_title,chapters,genre,theme,status,updated_at,published_at,cover) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(id,...fields)
  }
  return {work:editorialDetail(editorialGet(id))}
 }
 const chapterEntry=r=>({id:r.id,position:r.position,title:r.title,body:r.body,status:r.status,revision:r.revision,updatedAt:r.updated_at,publishedAt:r.published_at,note:r.note})
 const chapters=id=>sql('SELECT * FROM studio_chapters WHERE work=? ORDER BY position').all(id)
 const workEntry=r=>({...privateEntry(r),chapterTitle:r.chapter_title||'',chapters:chapters(r.id).map(chapterEntry)})
 const touch=id=>sql('UPDATE studio_works SET revision=revision+1,updated_at=? WHERE id=?').run(clock(),id)
 function ownChapter(row,id){check(safeId(id),'Chapter not found.',404);const c=sql('SELECT * FROM studio_chapters WHERE id=? AND work=?').get(id,row.id);check(c,'Chapter not found.',404);return c}
 function ready(row,c){return row.status==='published'&&!sql("SELECT 1 FROM studio_chapters WHERE work=? AND position<? AND status!='published'").get(row.id,c.position)}
 function transact(fn){db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}}
 const retention=30*86400000
 const pack=x=>gzipSync(JSON.stringify(x))
 const unpack=x=>JSON.parse(gunzipSync(x).toString('utf8'))
 const snapshot=(r,c)=>c?{chapterTitle:c.title,body:c.body}:{title:r.title,body:r.body,genre:r.genre,theme:r.theme,chapterTitle:r.chapter_title||''}
 function version(row,c=null){
  const chapter=c?.id||0,payload=pack(snapshot(row,c)),args=[row.student,row.id,chapter]
  const previous=sql('SELECT payload FROM studio_versions WHERE student=? AND work=? AND chapter=? ORDER BY id DESC LIMIT 1').get(...args)
  if(previous&&Buffer.from(previous.payload).equals(payload))return
  sql('INSERT INTO studio_versions(student,work,chapter,saved_at,payload) VALUES(?,?,?,?,?)').run(...args,clock(),payload)
  sql('DELETE FROM studio_versions WHERE student=? AND work=? AND chapter=? AND id NOT IN (SELECT id FROM studio_versions WHERE student=? AND work=? AND chapter=? ORDER BY id DESC LIMIT 100)').run(...args,...args)
 }
 function purgeTrash(){
  const expired=sql('SELECT id,student,work,chapter FROM studio_trash WHERE deleted_at<=?').all(clock()-retention)
  if(!expired.length)return
  const hasNotices=!!sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='studio_notices'").get()
  transact(()=>{
   for(const t of expired){
    const chapter=t.chapter?' AND chapter=?':'',args=t.chapter?[t.student,t.work,t.chapter]:[t.student,t.work]
    for(const table of ['studio_versions','studio_save_receipts','studio_creation_receipts','studio_review_notices'])sql('DELETE FROM '+table+' WHERE student=? AND work=?'+chapter).run(...args)
    if(hasNotices)sql('DELETE FROM studio_notices WHERE author=? AND work=?'+chapter).run(...args)
    if(!t.chapter){
     sql('DELETE FROM studio_reader_activity WHERE work=?').run(t.work)
     sql('DELETE FROM studio_trash WHERE student=? AND work=?').run(t.student,t.work)
    }else sql('DELETE FROM studio_trash WHERE id=?').run(t.id)
   }
  })
 }
 function trash(row,c=null){
  const payload=c?{chapter:c}:{work:{...row,cover:row.cover?Buffer.from(row.cover).toString('base64'):null},chapters:chapters(row.id)}
  sql('INSERT INTO studio_trash(student,work,chapter,deleted_at,title,payload) VALUES(?,?,?,?,?,?)').run(row.student,row.id,c?.id||0,clock(),c?(row.title||'Untitled')+' — Chapter '+c.position+(c.title?' — '+c.title:''):row.title||'Untitled',pack(payload))
 }
 function receipt(row,b,chapter=0){
  if(b.saveId===undefined)return false
  check(typeof b.saveId==='string'&&/^[a-zA-Z0-9-]{8,100}$/.test(b.saveId),'Invalid save identifier.')
  const last=sql('SELECT * FROM studio_save_receipts WHERE student=? AND work=? AND chapter=?').get(row.student,row.id,chapter)
  if(last?.save_id!==b.saveId)return false
  check(last.hash===createHash('sha256').update(JSON.stringify(b)).digest('hex')&&last.revision===row.revision,'This piece has changed elsewhere. Your local copy is safe if device recovery is available.',409)
  return true
 }
 function recordReceipt(row,b,chapter=0){
  if(b.saveId===undefined)return
  sql('INSERT INTO studio_save_receipts VALUES(?,?,?,?,?,?) ON CONFLICT(student,work,chapter) DO UPDATE SET save_id=excluded.save_id,hash=excluded.hash,revision=excluded.revision').run(row.student,row.id,chapter,b.saveId,createHash('sha256').update(JSON.stringify(b)).digest('hex'),row.revision+1)
 }
 function creationReceipt(uid,b){
  check(b.acknowledged===true,'Confirm there are no real names or personal details.')
  check(typeof b.saveId==='string'&&/^[a-zA-Z0-9-]{8,100}$/.test(b.saveId),'Invalid save identifier.')
  const r=sql('SELECT * FROM studio_creation_receipts WHERE student=? AND save_id=?').get(uid,b.saveId)
  if(!r)return null
  const row=own(uid,r.work)
  check(r.hash===createHash('sha256').update(JSON.stringify(b)).digest('hex')&&r.revision===row.revision,'This piece has changed elsewhere.',409)
  if(r.chapter)ownChapter(row,r.chapter)
  return {work:workEntry(row),chapterId:r.chapter}
 }
 function recordCreation(uid,b,id,chapter){
  sql('INSERT INTO studio_creation_receipts VALUES(?,?,?,?,?,?)').run(uid,b.saveId,id,chapter,createHash('sha256').update(JSON.stringify(b)).digest('hex'),own(uid,id).revision)
 }
 function reviewNotice(student,topic,outcome,{work=0,chapter=0,title=''}={}){
  sql('INSERT INTO studio_review_notices(student,topic,outcome,work,chapter,title,created) VALUES(?,?,?,?,?,?,?)').run(student,topic,outcome,work,chapter,title,clock())
 }
 const reviewChapterTitle=(row,c)=>row.title+' · Chapter '+c.position+(c.title?' — '+c.title:'')
 function chapterReturn(row,c,note='',adminReview=false){
  // Returning an earlier chapter also hides subsequent chapters, keeping a contiguous public story.
  transact(()=>{sql("UPDATE studio_chapters SET status='draft',published_at=NULL,revision=revision+1,updated_at=? WHERE work=? AND position>=? AND status!='draft'").run(clock(),row.id,c.position);sql('UPDATE studio_chapters SET note=? WHERE id=?').run(note,c.id);touch(row.id);if(adminReview)reviewNotice(row.student,'chapter','returned',{work:row.id,chapter:c.id,title:reviewChapterTitle(row,c)})})
 }
 function publicChapters(id){
  if(editorialId(id)){const r=published(id);return {chapters:editorialParts(r).map(({position,title,body})=>({position,title,body}))}}
  check(safeId(id),'Writing not found.',404)
  const row=sql("SELECT w.* FROM studio_works w JOIN students s ON s.id=w.student WHERE w.id=? AND w.status='published' AND s.verified=1 AND s.paused=0").get(id)
  check(row,'Writing not found.',404)
  return {chapters:[{position:1,title:row.public_chapter_title,body:row.body},...chapters(id).filter(c=>c.status==='published').map(c=>({position:c.position,title:c.title,body:c.body}))]}
 }
 // The only public identity is studio_aliases.alias. Requests never enter this table before review.
 function nameAvailable(name,uid){
  return !sql('SELECT 1 FROM studio_aliases WHERE alias=? COLLATE NOCASE AND student!=?').get(name,uid)&&
   !sql("SELECT 1 FROM studio_pen_names WHERE requested=? COLLATE NOCASE AND status='pending' AND student!=?").get(name,uid)
 }
 function alias(uid){
  let a=sql('SELECT alias FROM studio_aliases WHERE student=?').get(uid)?.alias
  if(a)return a
  const first=['Ink','Nova','Moon','Star','Silver','Quill','Cloud','Ember','Sky','Pixel','Forest','Blue','Golden','Ocean','Shadow','Wild','Amber','Storm']
  const last=['Fox','Owl','Dragon','Wren','Wolf','Raven','Falcon','Lynx','Otter','Comet','Sparrow','Phoenix','Koala','Kite','Pippin','Finch','Badger','Whale']
  const total=first.length*last.length,offset=randomInt(total)
  for(let i=0;i<total;i++){
   const n=(offset+i)%total,candidate=first[Math.floor(n/last.length)]+' '+last[n%last.length]
   if(nameAvailable(candidate,uid)){a=candidate;break}
  }
  if(!a){do{a=first[randomInt(first.length)]+' '+last[randomInt(last.length)]+' '+randomInt(2,1000000)}while(!nameAvailable(a,uid))}
  sql('INSERT INTO studio_aliases(student,alias) VALUES(?,?)').run(uid,a)
  return a
 }
 function penName(uid){
  const r=sql('SELECT * FROM studio_pen_names WHERE student=?').get(uid)
  return {alias:alias(uid),requested:r?.requested||'',status:r?.status||'draft',revision:r?.revision||0,note:r?.note||''}
 }
 function cleanPenName(value){
  check(text(value,64),'Choose a pen name between 3 and 32 characters.')
  const name=value.trim().replace(/ +/g,' ')
  check(/^[A-Za-z][A-Za-z0-9 -]{1,30}[A-Za-z0-9]$/.test(name),'Use 3–32 characters: letters, numbers, spaces or hyphens.')
  check(!/\d{4,}/.test(name),'Avoid personal details such as birth years or phone numbers.')
  check(!/^(admin|administrator|moderator|teacher|bobblab|scribblab|scribblers|mr c)$/i.test(name),'Choose a different author name.')
  return name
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
  const works=sql("SELECT id,title,genre,theme,published_at,cover_template,cover IS NOT NULL AS has_cover FROM studio_works WHERE student=? AND status='published' ORDER BY published_at DESC,id DESC").all(r.student).map(w=>{const out=publicEntry({...w,alias:r.alias});delete out.body;return out})
  return {author:r.alias,avatar:avatar(r.student),answers:r.approved?JSON.parse(r.approved):null,works}
 }
 function list(uid){return {alias:alias(uid),works:sql('SELECT id,title,genre,theme,status,revision,updated_at,published_at,note,cover_template,cover IS NOT NULL AS has_cover FROM studio_works WHERE student=? ORDER BY updated_at DESC,id DESC').all(uid).map(r=>({...privateEntry(r),chapterCount:1+sql('SELECT count(*) n FROM studio_chapters WHERE work=?').get(r.id).n,pendingChapters:sql("SELECT count(*) n FROM studio_chapters WHERE work=? AND status='pending'").get(r.id).n}))}}
 // Existing Discover demo bank: six reactions, eight fixed encouraging phrases. IDs are stable.
 const reactionCount=6,messageCount=8
 function published(id){
  check(safeId(id),'Publication not found.',404)
  const row=editorialId(id)?sql(editorialSelect+" WHERE e.id=? AND e.status='published'").get(id):sql("SELECT w.* FROM studio_works w JOIN students s ON s.id=w.student WHERE w.id=? AND w.status='published' AND s.verified=1 AND s.paused=0").get(id)
  check(row,'Publication not found.',404);return row
 }
 function publishedParts(row){
  if(row.staff)return editorialParts(row)
  return [{id:0,position:1,published_at:row.published_at},...sql("SELECT id,position,published_at FROM studio_chapters WHERE work=? AND status='published' ORDER BY position").all(row.id)]
 }
 function weeklyReadingCount(uid){
  const at=clock(),start=nextSundayCutoff(at)-7*86400000;
  return sql('SELECT count(*) n FROM studio_reader_activity WHERE reader=? AND finished_at>=? AND finished_at<=?').get(uid,start,at).n
 }
 function readerState(uid,row,parts=publishedParts(row)){
  const a=sql('SELECT * FROM studio_reader_activity WHERE reader=? AND work=?').get(uid,row.id)
  const latest=parts.at(-1),current=parts.find(c=>c.id===a?.last_chapter)||parts[0]
  const publicationDate=Math.max(...parts.map(c=>c.published_at||0))
  const finished=!!a?.finished_at&&a.finished_chapter===latest.id&&a.finished_at>=publicationDate
  return {canInteract:uid!==row.student,listed:!!a?.listed,saved:!!a?.saved,started:a?.opened_at!=null,position:current.position,latestPosition:latest.position,finished,newChapter:!!a?.finished_at&&!finished&&latest.id!==a.finished_chapter&&latest.published_at>a.finished_at,reactions:Array.from({length:reactionCount},(_,i)=>i).filter(i=>((a?.reactions||0)&(1<<i))!==0),message:a?.message??null}
 }
 function readerAction(uid,b){
  const row=published(b.id),parts=publishedParts(row);
  // Authors may privately bookmark their own published stories, but must
  // never create self-reads, self-feedback or self-finish records.
  check(uid!==row.student||['reader-bookmark','reader-remove'].includes(b.action),'You cannot give feedback to your own writing.',403)
  const a=sql('SELECT * FROM studio_reader_activity WHERE reader=? AND work=?').get(uid,row.id)
  if(b.action==='reader-state')return {reading:readerState(uid,row,parts),weeklyReadingCount:weeklyReadingCount(uid)}
  if(b.action==='reader-open'){
   const part=parts.find(c=>c.position===(b.position??readerState(uid,row,parts).position));check(part,'Chapter not found.',404)
   const at=clock()
   sql('INSERT INTO studio_reader_activity(reader,work,listed,last_chapter,opened_at,updated_at) VALUES(?,?,1,?,?,?) ON CONFLICT(reader,work) DO UPDATE SET listed=1,last_chapter=excluded.last_chapter,opened_at=COALESCE(studio_reader_activity.opened_at,excluded.opened_at),updated_at=excluded.updated_at').run(uid,row.id,part.id,at,at)
  }else if(b.action==='reader-bookmark'){
   check(typeof b.enabled==='boolean','Invalid bookmark.')
   if(b.enabled)sql('INSERT INTO studio_reader_activity(reader,work,listed,saved,updated_at) VALUES(?,?,1,1,?) ON CONFLICT(reader,work) DO UPDATE SET listed=1,saved=1,updated_at=excluded.updated_at').run(uid,row.id,clock())
   else if(a)sql('UPDATE studio_reader_activity SET saved=0,listed=CASE WHEN opened_at IS NULL THEN 0 ELSE listed END,updated_at=? WHERE reader=? AND work=?').run(clock(),uid,row.id)
  }else if(b.action==='reader-remove'){
   if(a)sql('UPDATE studio_reader_activity SET listed=0,saved=0,updated_at=? WHERE reader=? AND work=?').run(clock(),uid,row.id)
  }else if(b.action==='reader-finish'){
   check(a?.opened_at!=null&&typeof b.enabled==='boolean','Open the story first.')
   const latest=parts.at(-1)
   if(b.enabled){check(b.position===latest.position,'Read the latest published chapter first.');const at=clock();sql('UPDATE studio_reader_activity SET listed=1,last_chapter=?,finished_at=?,finished_chapter=?,updated_at=? WHERE reader=? AND work=?').run(latest.id,at,latest.id,at,uid,row.id)}
   else sql('UPDATE studio_reader_activity SET finished_at=NULL,finished_chapter=NULL,updated_at=? WHERE reader=? AND work=?').run(clock(),uid,row.id)
  }else if(b.action==='reader-feedback'){
   check(!row.staff,'Staff publications do not receive student encouragements.',403)
   check(a?.opened_at!=null,'Open the story first.')
   check(Array.isArray(b.reactions)&&b.reactions.length<=reactionCount&&new Set(b.reactions).size===b.reactions.length&&b.reactions.every(x=>Number.isInteger(x)&&x>=0&&x<reactionCount),'Choose from the approved reactions.')
   check(b.message===null||Number.isInteger(b.message)&&b.message>=0&&b.message<messageCount,'Choose from the approved encouragements.')
   const mask=b.reactions.reduce((bits,r)=>bits|(1<<r),0)
   if(mask!==a.reactions||b.message!==a.message)sql('UPDATE studio_reader_activity SET reactions=?,message=?,updated_at=? WHERE reader=? AND work=?').run(mask,b.message,clock(),uid,row.id)
  }
  return {reading:readerState(uid,row,parts),weeklyReadingCount:weeklyReadingCount(uid)}
 }
 function authorActivity(uid){
  // Only aggregate numbers and fixed-bank counts, never reader names, IDs or reading positions.
  const rows=sql("SELECT a.reader,a.reactions,a.message FROM studio_reader_activity a JOIN studio_works w ON w.id=a.work JOIN students s ON s.id=a.reader WHERE w.student=? AND w.status='published' AND a.reader!=? AND s.verified=1 AND s.paused=0 AND a.opened_at IS NOT NULL").all(uid,uid)
  const reactions=Array(reactionCount).fill(0),messages=Array(messageCount).fill(0)
  for(const a of rows){for(let i=0;i<reactionCount;i++)if(a.reactions&(1<<i))reactions[i]++;if(Number.isInteger(a.message)&&a.message>=0&&a.message<messageCount)messages[a.message]++}
  const followers=sql("SELECT 1 FROM sqlite_master WHERE type='table' AND name='studio_follows'").get()?sql("SELECT COUNT(*) n FROM studio_follows f JOIN students s ON s.id=f.follower WHERE f.author=? AND s.verified=1 AND s.paused=0").get(uid).n:0
  return {readers:new Set(rows.map(a=>a.reader)).size,followers,reactions:reactions.reduce((a,b)=>a+b,0),reactionCounts:reactions,messageCounts:messages}
 }
 // Rotate less-read, unread publications across authors. Reader totals are only used
 // inside the server: the response contains selected publication IDs, never counts.
 function hiddenGemIds(viewer){
  const candidates=sql(`SELECT w.id,w.student,
   (SELECT COUNT(*) FROM studio_reader_activity r JOIN students reader ON reader.id=r.reader
    WHERE r.work=w.id AND r.reader!=w.student AND r.opened_at IS NOT NULL AND reader.verified=1 AND reader.paused=0) AS readership
   FROM studio_works w JOIN students s ON s.id=w.student JOIN studio_aliases a ON a.student=w.student
   WHERE w.status='published' AND s.verified=1 AND s.paused=0 AND w.student!=?
   AND NOT EXISTS(SELECT 1 FROM studio_reader_activity r WHERE r.work=w.id AND r.reader=? AND r.opened_at IS NOT NULL)
   ORDER BY readership,w.id`).all(viewer,viewer)
  const day=Math.floor((clock()+36000000)/86400000),seen=new Set(),picked=[]
  for(let start=0;start<candidates.length&&picked.length<4;){
   let end=start+1;while(end<candidates.length&&candidates[end].readership===candidates[start].readership)end++
   // Daily, per-reader tie rotation without publishing any popularity ranking.
   const count=end-start,offset=((day+viewer)%count+count)%count
   for(let n=0;n<count&&picked.length<4;n++){
    const r=candidates[start+(offset+n)%count];if(seen.has(r.student))continue
    seen.add(r.student);picked.push(r.id)
   }
   start=end
  }
  return picked
 }
 function library(latest=false,{follower=null,id=null,viewer=null,shelf=null,limit=4}={}){
  const where=id!==null?' AND w.id=?':shelf!==null?' AND EXISTS(SELECT 1 FROM studio_reader_activity x WHERE x.reader=? AND x.work=w.id AND x.listed=1)':follower!==null?' AND EXISTS(SELECT 1 FROM studio_follows f WHERE f.follower=? AND f.author=w.student)':'';
  const allDiscover=!latest&&viewer!==null&&id===null&&shelf===null&&follower===null
  const order=latest?"w.published_at DESC":(allDiscover?"w.featured_at DESC,":"")+"MAX(w.published_at,COALESCE((SELECT MAX(c.published_at) FROM studio_chapters c WHERE c.work=w.id AND c.status='published'),0)) DESC";
  const baseQuery=`SELECT w.student,w.id,w.title,${latest?'':'w.body,'}w.genre,w.theme,w.published_at,a.alias,w.cover_template,w.featured_at,w.cover IS NOT NULL AS has_cover
    FROM studio_works w JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student
    WHERE w.status='published' AND s.verified=1 AND s.paused=0${where}`
  // Give books their own recent-publications allowance so a busy short-story
  // shelf cannot hide older chapter books or substantial single-chapter works.
  const bookFilter="(EXISTS(SELECT 1 FROM studio_chapters c WHERE c.work=w.id AND c.status='published') OR (length(w.body)>=1000 AND studio_word_count(w.body)>=1000))";
  const ordered=` ORDER BY ${order},w.id DESC LIMIT ${latest?limit:shelf!==null?250:100}`;
  const query=sql(baseQuery+(allDiscover?' AND NOT '+bookFilter:'')+ordered)
  const rows=id!==null?query.all(id):shelf!==null?query.all(shelf):follower!==null?query.all(follower):query.all()
  if(allDiscover)rows.push(...sql(baseQuery+' AND '+bookFilter+ordered).all())
  const hiddenGems=allDiscover?hiddenGemIds(viewer):null
  // Gems can be older than the main library's 100 most recent books.
  if(hiddenGems){
   const have=new Set(rows.map(r=>r.id)),extra=sql(`SELECT w.student,w.id,w.title,w.body,w.genre,w.theme,w.published_at,a.alias,w.cover_template,w.featured_at,w.cover IS NOT NULL AS has_cover
    FROM studio_works w JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student
    WHERE w.id=? AND w.status='published' AND s.verified=1 AND s.paused=0`)
   for(const gem of hiddenGems)if(!have.has(gem)){const row=extra.get(gem);if(row){rows.push(row);have.add(gem)}}
  }
  if(follower===null){
   const filter=id!==null?' AND e.id=?':shelf!==null?' AND EXISTS(SELECT 1 FROM studio_reader_activity x WHERE x.reader=? AND x.work=e.id AND x.listed=1)':''
   const query=sql(editorialSelect+" WHERE e.status='published'"+filter+" ORDER BY e.published_at DESC,e.id DESC")
   const editorial=id!==null?query.all(id):shelf!==null?query.all(shelf):query.all()
   rows.push(...editorial)
   if(latest){rows.sort((a,b)=>b.published_at-a.published_at||b.id-a.id);rows.splice(limit)}
   else if(allDiscover){
    // Features stay at the top; published stories and books each retain their own allowance.
    rows.sort((a,b)=>(b.featured_at||0)-(a.featured_at||0))
   }
  }
  const works=rows.map(r=>{const entry=publicEntry(r);if(latest)delete entry.body;else{entry.avatar=r.staff?null:avatar(r.student);entry.chapterCount=r.staff?editorialParts(r).length:1+sql("SELECT count(*) n FROM studio_chapters WHERE work=? AND status='published'").get(r.id).n}return entry})
  return {works,...(viewer===null?{}:{reading:Object.fromEntries(rows.map(r=>[r.id,readerState(viewer,r)])),weeklyReadingCount:weeklyReadingCount(viewer)}),...(hiddenGems===null?{}:{hiddenGems})}
 }
 function coverImage(id,user,admin){
  check(safeId(id),'Cover not found.',404)
  if(editorialId(id)){
   const r=editorialGet(id)
   check(r.cover&&(admin||user&&r.status==='published'),'Cover not found.',404)
   return Buffer.from(r.cover)
  }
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
   case 'profile-get':return {profile:profile(uid),penName:penName(uid)}
   case 'pen-name-get':return {penName:penName(uid)}
   case 'pen-name-submit':{
    const p=penName(uid);current(p,b);check(p.status!=='pending','Withdraw your request before changing it.',409)
    const name=cleanPenName(b.name)
    check(b.acknowledged===true,'Confirm that your pen name contains no personal or contact details.')
    check(name!==p.alias,'Choose a new pen name.')
    check(nameAvailable(name,uid),'That pen name is unavailable. Choose another.',409)
    sql("INSERT INTO studio_pen_names(student,requested,status,revision,updated_at) VALUES(?,?,'pending',1,?) ON CONFLICT(student) DO UPDATE SET requested=excluded.requested,status='pending',revision=studio_pen_names.revision+1,note='',updated_at=excluded.updated_at").run(uid,name,clock())
    return {penName:penName(uid)}
   }
   case 'pen-name-withdraw':{
    const p=penName(uid);current(p,b);check(p.status==='pending','No pen name awaiting review.',409)
    sql("UPDATE studio_pen_names SET status='draft',revision=revision+1,note='',updated_at=? WHERE student=?").run(clock(),uid)
    return {penName:penName(uid)}
   }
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
   case 'resume':{
    // A book can have private draft chapters even after its opening chapter is published.
    const row=sql("SELECT w.* FROM studio_works w WHERE w.student=? AND (w.status='draft' OR EXISTS(SELECT 1 FROM studio_chapters c WHERE c.work=w.id AND c.status='draft')) ORDER BY w.updated_at DESC,w.id DESC LIMIT 1").get(uid)
    if(!row)return {work:null,chapterId:0}
    const chapter=sql("SELECT id,updated_at FROM studio_chapters WHERE work=? AND status='draft' ORDER BY updated_at DESC,id DESC LIMIT 1").get(row.id)
    // Chapter edits also touch the parent book, so use saved root versions to distinguish an actual Chapter 1 edit.
    const rootSaved=chapter&&row.status==='draft'?sql('SELECT MAX(saved_at) AS at FROM studio_versions WHERE student=? AND work=? AND chapter=0').get(uid,row.id).at:null
    const chapterId=chapter&&(row.status!=='draft'||rootSaved===null||chapter.updated_at>=rootSaved)?chapter.id:0
    return {work:workEntry(row),chapterId,alias:alias(uid)}
   }
   case 'list':purgeTrash();return list(uid)
   case 'history':case 'version-preview':case 'version-restore':{
    const row=own(uid,b.id),c=b.chapterId?ownChapter(row,b.chapterId):null,args=[uid,row.id,c?.id||0]
    if(b.action==='history')return {versions:sql('SELECT id,saved_at,payload FROM studio_versions WHERE student=? AND work=? AND chapter=? ORDER BY id DESC').all(...args).map(v=>({id:v.id,savedAt:v.saved_at,words:words(unpack(v.payload).body)}))}
    const v=sql('SELECT * FROM studio_versions WHERE student=? AND work=? AND chapter=? AND id=?').get(...args,b.versionId)
    check(v,'Version not found.',404)
    const content=unpack(v.payload)
    if(b.action==='version-preview')return {content}
    current(row,b);check((c||row).status==='draft','Withdraw before restoring a version.',409)
    transact(()=>{
     version(row,c)
     if(c){sql('UPDATE studio_chapters SET title=?,body=?,revision=revision+1,updated_at=? WHERE id=?').run(content.chapterTitle,content.body,clock(),c.id);touch(row.id)}
     else sql('UPDATE studio_works SET title=?,body=?,genre=?,theme=?,chapter_title=?,revision=revision+1,updated_at=? WHERE id=?').run(content.title,content.body,content.genre,content.theme,content.chapterTitle,clock(),row.id)
     const fresh=own(uid,row.id);version(fresh,c?ownChapter(fresh,c.id):null)
    })
    return {work:workEntry(own(uid,row.id))}
   }
   case 'trash-list':{
    purgeTrash()
    return {items:sql('SELECT id,work,chapter,deleted_at,title FROM studio_trash WHERE student=? ORDER BY deleted_at DESC,id DESC').all(uid).map(t=>({id:t.id,work:t.work,chapter:t.chapter,title:t.title,deletedAt:t.deleted_at,expiresAt:t.deleted_at+retention}))}
   }
   case 'trash-restore':{
    purgeTrash()
    const t=sql('SELECT * FROM studio_trash WHERE student=? AND id=?').get(uid,b.trashId)
    check(t,'Deleted writing not found.',404)
    const data=unpack(t.payload)
    transact(()=>{
     if(t.chapter){
      const row=own(uid,t.work),list=chapters(row.id),c=data.chapter
      check(list.length<29,'This book already has 30 chapters.',409)
      sql("INSERT INTO studio_chapters(id,work,position,title,body,status,revision,updated_at,note) VALUES(?,?,?,?,?,'draft',?,?,?)").run(c.id,row.id,list.length+2,c.title,c.body,c.revision+1,clock(),c.note)
      touch(row.id)
     }else{
      check(sql('SELECT count(*) n FROM studio_works WHERE student=?').get(uid).n<30,'You have reached the 30-piece Studio limit.',409)
      const r=data.work
      sql("INSERT INTO studio_works(id,student,title,body,genre,theme,status,revision,updated_at,note,cover,chapter_title,public_chapter_title,cover_template) VALUES(?,?,?,?,?,?,'draft',?,?,?,?,?,?,?)").run(r.id,uid,r.title,r.body,r.genre,r.theme,r.revision+1,clock(),r.note,r.cover?Buffer.from(r.cover,'base64'):null,r.chapter_title,r.public_chapter_title,r.cover_template??null)
      for(const c of data.chapters)sql("INSERT INTO studio_chapters(id,work,position,title,body,status,revision,updated_at,note) VALUES(?,?,?,?,?,'draft',?,?,?)").run(c.id,r.id,c.position,c.title,c.body,c.revision+1,clock(),c.note)
     }
     sql('DELETE FROM studio_trash WHERE id=?').run(t.id)
    })
    return {work:workEntry(own(uid,t.work)),chapterId:t.chapter}
   }
   case 'library':return library(false,{viewer:uid})
   case 'following':return library(false,{follower:uid,viewer:uid})
   case 'bookshelf':return library(false,{shelf:uid,viewer:uid})
   case 'author-activity':return {activity:authorActivity(uid)}
   case 'reader-state':case 'reader-open':case 'reader-bookmark':case 'reader-finish':case 'reader-remove':case 'reader-feedback':return readerAction(uid,b)
   case 'publication':check(safeId(b.id),'Publication not found.',404);return library(false,{id:b.id,viewer:uid})
   case 'latest':return library(true,{limit:Number.isSafeInteger(b.limit)&&b.limit>=4&&b.limit<=32?b.limit:4})
   case 'get':return {work:workEntry(own(uid,b.id))}
   case 'read-chapters':return publicChapters(b.id)
   case 'chapter-create':case 'chapter-add':{
    const creating=b.action==='chapter-create'
    if(creating){const prior=creationReceipt(uid,b);if(prior)return prior;check(text(b.body,20000),'Check the writing length.')}
    const row=own(uid,b.id);current(row,b);const list=chapters(row.id)
    check(list.length<29,'You can have up to 30 chapters.',409)
    check(text(b.chapterTitle??'',100)&&text(b.firstTitle??'',100),'Chapter titles must be 100 characters or fewer.')
    check(list.length||row.status!=='pending'||!(b.firstTitle||'').trim(),'Wait for Chapter 1 approval before naming it.',409)
    const id=transact(()=>{
     if(!list.length&&row.status!=='pending')sql('UPDATE studio_works SET chapter_title=? WHERE id=?').run((b.firstTitle??row.chapter_title).trim(),row.id)
     const id=Number(sql('INSERT INTO studio_chapters(work,position,title,body,revision,updated_at) VALUES(?,?,?,?,?,?)').run(row.id,list.length+2,(b.chapterTitle||'').trim(),creating?b.body:'',creating?1:0,clock()).lastInsertRowid)
     touch(row.id);if(creating){version(own(uid,row.id),ownChapter(row,id));recordCreation(uid,b,row.id,id)}return id
    })
    return {work:workEntry(own(uid,row.id)),chapterId:id}
   }
   case 'chapter-save':case 'chapter-submit':{
    const row=own(uid,b.id),c=ownChapter(row,b.chapterId);if(b.action==='chapter-save'&&receipt(row,b,c.id))return {work:workEntry(row)};current(row,b)
    check(c.status==='draft','Only drafts can be edited.',409)
    check(text(b.chapterTitle,100)&&text(b.body,20000),'Check the chapter title and writing length.')
    const submit=b.action==='chapter-submit'
    check(b.acknowledged===true,'Confirm there are no personal or contact details.')
    if(submit){check(ready(row,c),'Publish the previous chapter first.',409);check(words(b.body)>=20,'Add at least 20 words before submitting.')}
    transact(()=>{version(row,c);sql('UPDATE studio_chapters SET title=?,body=?,status=?,revision=revision+1,updated_at=? WHERE id=?').run(b.chapterTitle.trim(),b.body,submit?'pending':'draft',clock(),c.id);touch(row.id);version(row,ownChapter(row,c.id));if(!submit)recordReceipt(row,b,c.id)})
    return {work:workEntry(own(uid,row.id))}
   }
   case 'chapter-withdraw':{
    const row=own(uid,b.id);current(row,b);const c=ownChapter(row,b.chapterId)
    check(c.status!=='draft','This chapter is already a draft.',409);chapterReturn(row,c)
    return {work:workEntry(own(uid,row.id))}
   }
   case 'chapter-delete':{
    const row=own(uid,b.id);current(row,b);const c=ownChapter(row,b.chapterId)
    check(c.status==='draft','Withdraw this chapter before deleting it.',409)
    check(!sql("SELECT 1 FROM studio_chapters WHERE work=? AND position>? AND status!='draft'").get(row.id,c.position),'Withdraw later chapters first.',409)
    purgeTrash();transact(()=>{trash(row,c);sql('DELETE FROM studio_chapters WHERE id=?').run(c.id);for(const x of chapters(row.id).filter(x=>x.position>c.position))sql('UPDATE studio_chapters SET position=?,revision=revision+1 WHERE id=?').run(x.position-1,x.id);touch(row.id)})
    return {work:workEntry(own(uid,row.id))}
   }
   case 'chapter-reorder':{
    const row=own(uid,b.id);current(row,b);const drafts=chapters(row.id).filter(c=>c.status==='draft')
    check(Array.isArray(b.order)&&b.order.length===drafts.length&&new Set(b.order).size===drafts.length&&b.order.every(id=>drafts.some(c=>c.id===id)),'Invalid chapter order.')
    transact(()=>{for(const c of drafts)sql('UPDATE studio_chapters SET position=-position WHERE id=?').run(c.id);for(let i=0;i<drafts.length;i++)sql('UPDATE studio_chapters SET position=?,revision=revision+1 WHERE id=?').run(drafts[i].position,b.order[i]);touch(row.id)})
    return {work:workEntry(own(uid,row.id))}
   }
   // A new manuscript exists only after the student confirms a save.
   case 'create':{
    const prior=creationReceipt(uid,b);if(prior)return prior
    check(text(b.title,100)&&text(b.body,20000)&&studioGenres.includes(b.genre)&&studioThemes.includes(b.theme)&&text(b.chapterTitle??'',100),'Check the title, genre, cover and writing length.')
    const cover=b.image==null?null:cleanCover(b.image),template=b.coverTemplate??null
    check(template===null||validCoverTemplate(template),'Choose a valid book cover.')
    check(!template||!cover,'Choose one book cover.')
    check(b.title.trim()||b.body.trim()||cover||template,'Add a title, writing or a cover before saving.')
    check(sql('SELECT count(*) n FROM studio_works WHERE student=?').get(uid).n<30,'You have reached the 30-piece Studio limit.',409)
    const id=transact(()=>{
     alias(uid)
     const id=Number(sql('INSERT INTO studio_works(student,title,body,genre,theme,chapter_title,cover,cover_template,revision,updated_at) VALUES(?,?,?,?,?,?,?,?,1,?)').run(uid,b.title.trim(),b.body,b.genre,b.theme,(b.chapterTitle||'').trim(),cover,template,clock()).lastInsertRowid)
     version(own(uid,id));recordCreation(uid,b,id,0);return id
    })
    return {work:workEntry(own(uid,id)),chapterId:0}
   }
   case 'new':{
    const genre=b.genre===undefined?'Adventure':b.genre
    check(studioGenres.includes(genre),'Choose a valid genre.')
    check(sql('SELECT count(*) n FROM studio_works WHERE student=?').get(uid).n<30,'You have reached the 30-piece Studio limit.',409)
    alias(uid)
    const id=Number(sql('INSERT INTO studio_works(student,genre,theme,updated_at) VALUES(?,?,?,?)').run(uid,genre,'midnight',clock()).lastInsertRowid)
    return {work:workEntry(own(uid,id))}
   }
   case 'cover':{
    const row=own(uid,b.id);current(row,b);check(row.status==='draft','Only drafts can be edited.',409)
    check(b.acknowledged===true,'Confirm there are no real names or personal details.')
    const cover=b.image===null?null:cleanCover(b.image)
    sql('UPDATE studio_works SET cover=?,cover_template=NULL,updated_at=?,revision=revision+1 WHERE id=?').run(cover,clock(),row.id)
    return {work:workEntry(own(uid,row.id))}
   }
   case 'save':case 'submit':{
    const row=own(uid,b.id);if(b.action==='save'&&receipt(row,b))return {work:workEntry(row)};current(row,b);check(row.status==='draft','Only drafts can be edited.',409)
    check(text(b.title,100)&&text(b.body,20000)&&studioGenres.includes(b.genre)&&studioThemes.includes(b.theme),'Check the title, genre, cover and writing length.')
    const title=b.title.trim(),body=b.body
    check(text(b.chapterTitle??row.chapter_title,100),'Chapter titles must be 100 characters or fewer.')
    if(b.action==='submit'){
     check(title.length>=1&&words(body)>=20,'Add a title and at least 20 words before submitting.')
     check(b.acknowledged===true,'Confirm that your writing does not contain personal or contact information.')
    }
    const status=b.action==='submit'?'pending':'draft'
    check(b.acknowledged===true,'Confirm there are no real names or personal details.')
    const template=Object.hasOwn(b,'coverTemplate')?b.coverTemplate:Object.hasOwn(b,'image')?null:row.cover_template
    check(template===null||validCoverTemplate(template),'Choose a valid book cover.')
    check(!template||b.image==null,'Choose one book cover.')
    const cover=template?null:Object.hasOwn(b,'image')?(b.image===null?null:cleanCover(b.image)):row.cover
    transact(()=>{version(row);sql('UPDATE studio_works SET title=?,body=?,genre=?,theme=?,chapter_title=?,cover=?,cover_template=?,status=?,updated_at=?,revision=revision+1 WHERE id=?').run(title,body,b.genre,b.theme,(b.chapterTitle??row.chapter_title).trim(),cover,template,status,clock(),row.id);version(own(uid,row.id));if(b.action==='save')recordReceipt(row,b)})
    return {work:workEntry(own(uid,row.id))}
   }
   case 'withdraw':{
    const row=own(uid,b.id);current(row,b);check(row.status!=='draft','This piece is already a draft.',409)
    sql("UPDATE studio_works SET status='draft',published_at=NULL,featured_at=NULL,updated_at=?,revision=revision+1 WHERE id=?").run(clock(),row.id)
    return {work:workEntry(own(uid,row.id))}
   }
   case 'delete':{
    const row=own(uid,b.id);current(row,b);check(row.status==='draft','Withdraw this piece before deleting it.',409)
    purgeTrash();transact(()=>{trash(row);sql('DELETE FROM studio_chapters WHERE work=?').run(row.id);sql('DELETE FROM studio_works WHERE id=?').run(row.id)});return {}
   }
   default:check(false,'Unknown Studio action.')
  }
 }
 function adminAction(b){
  if(['editor-list','editor-get','editor-save','editor-unpublish'].includes(b.action))return editorialAction(b)
  // Editorial curation is separate from a student's writing revision.
  if(b.action==='feature'){
   check(safeId(b.id)&&typeof b.enabled==='boolean','Choose a published work and a featured state.')
   if(editorialId(b.id)){
    const row=editorialGet(b.id)
    check(row.status==='published','Only published writing may be featured.',409)
    if(b.enabled)check(row.featured_at||featuredCount()<4,'Up to four publications can be featured. Unfeature another one first.',409)
    sql('UPDATE studio_editorial_works SET featured_at=? WHERE id=?').run(b.enabled?(row.featured_at||clock()):null,row.id)
    return {ok:true,featured:b.enabled}
   }
   const row=sql('SELECT w.*,s.verified,s.paused FROM studio_works w JOIN students s ON s.id=w.student WHERE w.id=?').get(b.id)
   check(row,'Writing not found.',404)
   check(row.status==='published','Only published writing may be featured.',409)
   if(b.enabled){
    check(row.verified&&!row.paused,'Only writing from active students may be featured.',409)
    check(row.featured_at||featuredCount()<4,'Up to four publications can be featured. Unfeature another one first.',409)
   }
   sql('UPDATE studio_works SET featured_at=? WHERE id=?').run(b.enabled?(row.featured_at||clock()):null,row.id)
   return {ok:true,featured:b.enabled}
  }
  if(b.action==='pen-name-queue'){
   return {requests:sql("SELECT p.student id,p.requested,p.revision,a.alias,s.name studentName FROM studio_pen_names p JOIN studio_aliases a ON a.student=p.student JOIN students s ON s.id=p.student WHERE p.status='pending' ORDER BY p.updated_at,p.student").all()}
  }
  if(b.action==='pen-name-approve'||b.action==='pen-name-return'){
   check(safeId(b.id),'Pen name request not found.',404)
   const r=sql('SELECT p.*,s.verified,s.paused FROM studio_pen_names p JOIN students s ON s.id=p.student WHERE p.student=?').get(b.id)
   check(r,'Pen name request not found.',404);current(r,b);check(r.status==='pending','Pen name is not awaiting review.',409)
   if(b.action==='pen-name-approve'){
    check(r.verified&&!r.paused,'Only active students can have a pen name approved.',409)
    check(b.reviewed===true,'Confirm that you checked the pen name for suitability and personal details.')
    transact(()=>{
     check(nameAvailable(r.requested,b.id),'That pen name is no longer available.',409)
     sql('UPDATE studio_aliases SET alias=? WHERE student=?').run(r.requested,b.id)
     sql("UPDATE studio_pen_names SET status='approved',note='',revision=revision+1,updated_at=? WHERE student=?").run(clock(),b.id)
     reviewNotice(b.id,'pen-name','approved',{title:r.requested})
    })
   }else{
    check(text(b.note,1000),'Feedback is too long.')
    transact(()=>{sql("UPDATE studio_pen_names SET status='returned',note=?,revision=revision+1,updated_at=? WHERE student=?").run(b.note.trim(),clock(),b.id);reviewNotice(b.id,'pen-name','returned')})
   }
   return {ok:true}
  }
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
    transact(()=>{sql("UPDATE studio_profiles SET approved=draft,status='published',note='',revision=revision+1,updated_at=? WHERE student=?").run(clock(),b.id);reviewNotice(b.id,'profile','approved')})
   }else if(b.action==='profile-return'){
    check(r.status==='pending','Profile is not awaiting review.',409);check(text(b.note,1000),'Feedback is too long.')
    transact(()=>{sql("UPDATE studio_profiles SET status='draft',note=?,revision=revision+1,updated_at=? WHERE student=?").run(b.note.trim(),clock(),b.id);reviewNotice(b.id,'profile','returned')})
   }else{
    check(r.approved!==null,'No published profile.',409)
    transact(()=>{sql("UPDATE studio_profiles SET approved=NULL,status=CASE WHEN status='published' THEN 'draft' ELSE status END,revision=revision+1,updated_at=? WHERE student=?").run(clock(),b.id);reviewNotice(b.id,'profile','removed')})
   }
   return {ok:true}
  }
  if(b.action==='queue'){
   const roots=sql(`SELECT w.*,a.alias,s.name student_name FROM studio_works w JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student
   WHERE w.status IN ('pending','published') ORDER BY CASE w.status WHEN 'pending' THEN 0 ELSE 1 END,w.featured_at DESC,w.updated_at DESC LIMIT 200`).all().map(r=>({...privateEntry(r),featured:!!r.featured_at,chapterTitle:r.status==='published'?r.public_chapter_title:r.chapter_title,author:r.alias,studentName:r.student_name,reviewKey:'w'+r.id}))
   const later=sql("SELECT c.*,w.title book_title,w.genre,w.theme,w.chapter_title first_title,w.public_chapter_title published_first_title,a.alias,s.name student_name FROM studio_chapters c JOIN studio_works w ON w.id=c.work JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student WHERE w.status='published' AND c.status IN ('pending','published') ORDER BY CASE c.status WHEN 'pending' THEN 0 ELSE 1 END,c.updated_at DESC LIMIT 200").all().map(c=>({...chapterEntry(c),id:c.work,chapterId:c.id,chapterNumber:c.position,chapterTitle:c.title,title:c.book_title,firstTitle:c.position===2&&c.first_title!==c.published_first_title?c.first_title:null,genre:c.genre,theme:c.theme,hasCover:false,author:c.alias,studentName:c.student_name,reviewKey:'c'+c.id}))
   return {works:[...roots,...later].sort((a,b)=>(a.status==='pending'?0:1)-(b.status==='pending'?0:1)||b.updatedAt-a.updatedAt)}

  }
  check(['approve','return'].includes(b.action)&&safeId(b.id),'Unknown review action.')
  const row=sql('SELECT w.*,s.verified,s.paused FROM studio_works w JOIN students s ON s.id=w.student WHERE w.id=?').get(b.id)
  check(row,'Writing not found.',404)
  if(b.chapterId!==undefined){
   const c=ownChapter(row,b.chapterId);current(c,b)
   check(row.status==='published'&&c.status!=='draft','This chapter is no longer available for review.',409)
   if(b.action==='approve'){
    check(c.status==='pending'&&row.verified&&!row.paused&&ready(row,c),'Publish the previous chapter first.',409)
    check(b.reviewed===true,'Confirm you reviewed the chapter and its titles.')
    transact(()=>{sql("UPDATE studio_chapters SET status='published',published_at=?,updated_at=?,note='',revision=revision+1 WHERE id=?").run(clock(),clock(),c.id);if(c.position===2)sql('UPDATE studio_works SET public_chapter_title=chapter_title WHERE id=?').run(row.id);touch(row.id);reviewNotice(row.student,'chapter','approved',{work:row.id,chapter:c.id,title:reviewChapterTitle(row,c)})})
   }else{check(text(b.note,1000),'Review note must be 1,000 characters or fewer.');chapterReturn(row,c,b.note.trim(),true)}
   return {ok:true}
  }
  current(row,b)
  check(row.status==='pending'||row.status==='published','This work has already been returned.',409)
  if(b.action==='approve'){
   check(row.status==='pending'&&row.verified&&!row.paused,'Only pending work from an active student can be published.',409)
   check(b.reviewed===true&&(!hasCover(row)||b.reviewedCover===true),'Confirm that you have reviewed the writing and cover and checked them for personal information.')
   transact(()=>{sql("UPDATE studio_works SET status='published',public_chapter_title=chapter_title,published_at=?,updated_at=?,note='',revision=revision+1 WHERE id=?").run(clock(),clock(),row.id);reviewNotice(row.student,'work','approved',{work:row.id,title:row.title})})
  }else{
   check(text(b.note,1000),'Review note must be 1,000 characters or fewer.')
   transact(()=>{sql("UPDATE studio_works SET status='draft',published_at=NULL,featured_at=NULL,note=?,updated_at=?,revision=revision+1 WHERE id=?").run(b.note.trim(),clock(),row.id);reviewNotice(row.student,'work','returned',{work:row.id,title:row.title})})
  }
  return {ok:true}
 }
 purgeTrash()
 return {studentAction,adminAction,coverImage,publicAlias:alias,purgeTrash}
}
