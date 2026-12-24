import {randomBytes} from 'node:crypto'
const require=(ok,message='Invalid request.',status=400)=>{if(!ok)throw Object.assign(Error(message),{status})}
const validId=n=>Number.isSafeInteger(n)&&n>0
const usernameDisplay=value=>typeof value==='string'?value.normalize('NFKC').trim().replace(/\s+/g,' '):''
const usernameKey=value=>usernameDisplay(value).toLowerCase()
export function createAdminGroups(db,{clock=Date.now}={}){
 const sql=q=>db.prepare(q)
 db.exec(`
 CREATE TABLE IF NOT EXISTS teacher_accounts(id INTEGER PRIMARY KEY AUTOINCREMENT,username TEXT NOT NULL UNIQUE COLLATE NOCASE,name TEXT NOT NULL,email TEXT NOT NULL,password TEXT,paused INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS class_groups(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL UNIQUE COLLATE NOCASE,code TEXT NOT NULL UNIQUE,archived INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS student_classes(student INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,class_id INTEGER NOT NULL REFERENCES class_groups(id));
 CREATE INDEX IF NOT EXISTS student_classes_group ON student_classes(class_id);
 CREATE TABLE IF NOT EXISTS group_settings(key TEXT PRIMARY KEY,value TEXT);
 `)
 const newCode=()=> 'SL-'+randomBytes(6).toString('hex').toUpperCase()
 if(!sql("SELECT 1 FROM group_settings WHERE key='initial_classes'").get()){
  db.exec('BEGIN IMMEDIATE');try{
   for(const name of ['TV1','TV2','TV3','Achieve','Others'])sql('INSERT OR IGNORE INTO class_groups(name,code) VALUES(?,?)').run(name,newCode())
   sql("INSERT INTO group_settings VALUES('initial_classes','1')").run();db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const teachers=()=>sql('SELECT id,username,name,email,paused,created,password IS NOT NULL AS activated FROM teacher_accounts ORDER BY name').all()
 const classes=()=>sql('SELECT g.*,COUNT(s.id) AS students FROM class_groups g LEFT JOIN student_classes sc ON sc.class_id=g.id LEFT JOIN students s ON s.id=sc.student GROUP BY g.id ORDER BY g.archived,g.name COLLATE NOCASE').all()
 const byLogin=username=>{
  const key=usernameKey(username),match=sql('SELECT * FROM teacher_accounts WHERE username=?').get(key)
  if(match)return match
  if(/[^\x00-\x7f]/.test(key)){const row=sql('SELECT id,username FROM teacher_accounts').all().find(t=>usernameKey(t.username)===key);if(row)return byId(row.id)}
 }
 const byId=id=>sql('SELECT * FROM teacher_accounts WHERE id=?').get(id)
 const classForCode=code=>sql('SELECT id FROM class_groups WHERE code=? AND archived=0').get(code)
 const anyCode=code=>!!sql('SELECT 1 FROM class_groups WHERE code=?').get(code)
 const classForStudent=uid=>sql('SELECT class_id FROM student_classes WHERE student=?').get(uid)?.class_id??0
 const inClass=(uid,group)=>group===undefined||classForStudent(uid)===group
 const groupFilter=g=>{require(g===undefined||g===0||validId(g)&&!!sql('SELECT 1 FROM class_groups WHERE id=?').get(g),'Invalid class.');return g}
 const assign=(uid,group)=>{
  require(validId(uid)&&sql('SELECT 1 FROM students WHERE id=?').get(uid),'Student not found.',404)
  require(group===0||validId(group)&&sql('SELECT 1 FROM class_groups WHERE id=? AND archived=0').get(group),'Choose an active class.')
  if(group===0)sql('DELETE FROM student_classes WHERE student=?').run(uid)
  else sql('INSERT INTO student_classes(student,class_id) VALUES(?,?) ON CONFLICT(student) DO UPDATE SET class_id=excluded.class_id').run(uid,group)
 }
 const groupName=name=>{require(typeof name==='string'&&name.trim().length>0&&name.trim().length<=60,'Enter a class name (1–60 characters).');return name.trim()}
 function teacherUsername(value,id=null){
  const username=usernameDisplay(value),key=usernameKey(username)
  require(/^[\p{L}\p{N}][\p{L}\p{N} ._'’\-]{2,39}$/u.test(username)&&key!=='admin','Choose a username of 3–40 characters. Spaces, letters, numbers, dots, apostrophes, underscores and hyphens are allowed.')
  const existing=byLogin(key)
  require((!existing||existing.id===id)&&!sql('SELECT 1 FROM students WHERE username=? UNION ALL SELECT 1 FROM login_aliases WHERE username=?').get(key,key),'That username is already in use.')
  return username
 }
 function change(b,currentAdmin,globalCode){
  require(currentAdmin===0||b.action==='assign','Owner access required',403)
  switch(b.action){
   case 'view':break
   case 'class-create':{
    const name=groupName(b.name);require(!sql('SELECT 1 FROM class_groups WHERE name=?').get(name),'That class name already exists.')
    sql('INSERT INTO class_groups(name,code) VALUES(?,?)').run(name,newCode());break
   }
   case 'class-rename':{
    const name=groupName(b.name);require(validId(b.id)&&sql('SELECT 1 FROM class_groups WHERE id=?').get(b.id),'Class not found.',404)
    require(!sql('SELECT 1 FROM class_groups WHERE name=? AND id<>?').get(name,b.id),'That class name already exists.')
    sql('UPDATE class_groups SET name=? WHERE id=?').run(name,b.id);break
   }
   case 'class-archive':require(validId(b.id)&&typeof b.archived==='boolean'&&sql('SELECT 1 FROM class_groups WHERE id=?').get(b.id),'Class not found.',404);sql('UPDATE class_groups SET archived=? WHERE id=?').run(Number(b.archived),b.id);break
   case 'class-code':{
    require(validId(b.id)&&sql('SELECT 1 FROM class_groups WHERE id=?').get(b.id),'Class not found.',404)
    const code=b.code===undefined?newCode():typeof b.code==='string'?b.code.trim():''
    require(/^[a-zA-Z0-9-]{6,32}$/.test(code),'Use 6–32 letters, numbers or hyphens.')
    require(code!==globalCode&&!sql('SELECT 1 FROM class_groups WHERE code=? AND id<>?').get(code,b.id),'That registration code is already in use.')
    sql('UPDATE class_groups SET code=? WHERE id=?').run(code,b.id);break
   }
   case 'assign':assign(b.uid,b.classId);break
   case 'teacher-create':{
    const username=teacherUsername(b.username),name=String(b.name||'').trim(),email=String(b.email||'').trim().toLowerCase()
    require(name.length>=1&&name.length<=80&&email.length<255&&/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email),'Enter a name and valid email address.')
    const id=Number(sql('INSERT INTO teacher_accounts(username,name,email,created) VALUES(?,?,?,?)').run(username,name,email,clock()).lastInsertRowid)
    return {classes:classes(),teachers:teachers(),inviteId:id}
   }
   case 'teacher-username':{
    require(validId(b.id)&&byId(b.id),'Teacher not found.',404)
    const username=teacherUsername(b.username,b.id)
    sql('UPDATE teacher_accounts SET username=? WHERE id=?').run(username,b.id);break
   }
   case 'teacher-invite':require(validId(b.id)&&byId(b.id)&&!byId(b.id).paused,'Active teacher not found.',404);return {classes:classes(),teachers:teachers(),inviteId:b.id}
   case 'teacher-pause':{
    require(validId(b.id)&&typeof b.paused==='boolean'&&byId(b.id),'Teacher not found.',404)
    require(currentAdmin!==-b.id,'You cannot pause your own account.')
    sql('UPDATE teacher_accounts SET paused=? WHERE id=?').run(Number(b.paused),b.id)
    if(b.paused)sql('DELETE FROM tokens WHERE user=?').run(-b.id);break
   }
   default:require(false,'Unknown administration operation.')
  }
  return {classes:classes(),teachers:teachers()}
 }
 return {classes,teachers,byLogin,byId,classForCode,anyCode,classForStudent,inClass,groupFilter,assign,change}
}
