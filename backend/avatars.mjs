import parts from './avatar-options.js'
export function createAvatars(db){
 db.exec('CREATE TABLE IF NOT EXISTS student_avatars(student INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,config TEXT NOT NULL)')
 const get=uid=>{const row=db.prepare('SELECT config FROM student_avatars WHERE student=?').get(uid);if(!row)return null;try{return parts.avatarValidate(JSON.parse(row.config))}catch{return null}}
 function save(uid,config){
  const safe=parts.avatarValidate(config)
  if(!safe)throw Object.assign(Error('Choose only the built-in avatar options.'),{status:400})
  db.prepare('INSERT INTO student_avatars(student,config) VALUES(?,?) ON CONFLICT(student) DO UPDATE SET config=excluded.config').run(uid,JSON.stringify(safe))
  return safe
 }
 return {get,save}
}
