import { randomBytes, randomInt } from 'node:crypto'
export const studioGenres=['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other']
export const studioThemes=['midnight','forest','sun','ocean','berry','dusk','violet','ember']
const check=(ok,message='Invalid request',status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const safeId=x=>Number.isSafeInteger(x)&&x>0
const validRevision=x=>Number.isSafeInteger(x)&&x>=0
const text=(x,max)=>typeof x==='string'&&x.length<=max
const words=s=>(s.trim().match(/\S+/gu)||[]).length
const publicEntry=r=>({id:r.id,title:r.title,body:r.body,genre:r.genre,theme:r.theme,author:r.alias,publishedAt:r.published_at})
const privateEntry=r=>({id:r.id,title:r.title,body:r.body,genre:r.genre,theme:r.theme,status:r.status,revision:r.revision,updatedAt:r.updated_at,publishedAt:r.published_at,note:r.note})
export function createStudio(db,{clock=Date.now}={}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS studio_aliases(student INTEGER PRIMARY KEY REFERENCES students(id), alias TEXT NOT NULL UNIQUE);
 CREATE TABLE IF NOT EXISTS studio_works(
  id INTEGER PRIMARY KEY AUTOINCREMENT,student INTEGER NOT NULL REFERENCES students(id),
  title TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',genre TEXT NOT NULL,
  theme TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','published')),
  revision INTEGER NOT NULL DEFAULT 0,updated_at INTEGER NOT NULL,published_at INTEGER,note TEXT NOT NULL DEFAULT ''
 );
 CREATE INDEX IF NOT EXISTS studio_student ON studio_works(student,updated_at DESC);
 CREATE INDEX IF NOT EXISTS studio_status ON studio_works(status,published_at DESC);
 `)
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
 function list(uid){return {alias:alias(uid),works:sql('SELECT id,title,genre,theme,status,revision,updated_at,published_at,note FROM studio_works WHERE student=? ORDER BY updated_at DESC,id DESC').all(uid).map(privateEntry)}}
 function library(){
  return {works:sql(`SELECT w.id,w.title,w.body,w.genre,w.theme,w.published_at,a.alias
    FROM studio_works w JOIN studio_aliases a ON a.student=w.student JOIN students s ON s.id=w.student
    WHERE w.status='published' AND s.verified=1 AND s.paused=0 ORDER BY w.published_at DESC,w.id DESC LIMIT 100`).all().map(publicEntry)}
 }
 function studentAction(b,user){
  const uid=user.id
  switch(b.action){
   case 'list':return list(uid)
   case 'library':return library()
   case 'get':return {work:privateEntry(own(uid,b.id))}
   case 'new':{
    check(sql('SELECT count(*) n FROM studio_works WHERE student=?').get(uid).n<30,'You have reached the 30-piece Studio limit.',409)
    alias(uid)
    const id=Number(sql('INSERT INTO studio_works(student,genre,theme,updated_at) VALUES(?,?,?,?)').run(uid,'Adventure','midnight',clock()).lastInsertRowid)
    return {work:privateEntry(own(uid,id))}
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
   check(b.reviewed===true,'Confirm that you have reviewed the whole piece and checked it for personal information.')
   sql("UPDATE studio_works SET status='published',published_at=?,updated_at=?,note='',revision=revision+1 WHERE id=?").run(clock(),clock(),row.id)
  }else{
   check(text(b.note,1000),'Review note must be 1,000 characters or fewer.')
   sql("UPDATE studio_works SET status='draft',published_at=NULL,note=?,updated_at=?,revision=revision+1 WHERE id=?").run(b.note.trim(),clock(),row.id)
  }
  return {ok:true}
 }
 return {studentAction,adminAction}
}
