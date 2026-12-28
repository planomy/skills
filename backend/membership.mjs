// Free is the baseline. Academy (tutoring) and Plus (premium creative tools)
// are independent owner-managed entitlements; either, both or neither can apply.
// This feature does not integrate billing or change existing learning access.
export const shelfThemes=Object.freeze(['midnight','treehouse','alchemist','celestial'])
export function ensureMembership(db){
 const columns=db.prepare('PRAGMA table_info(students)').all().map(c=>c.name)
 const missing=[['academy_access','INTEGER NOT NULL DEFAULT 0'],['plus_access','INTEGER NOT NULL DEFAULT 0'],['plus_shelf','TEXT']].filter(([key])=>!columns.includes(key))
 if(!missing.length)return
 db.exec('BEGIN IMMEDIATE')
 try{
  for(const [key,type] of missing)db.exec('ALTER TABLE students ADD COLUMN '+key+' '+type)
  db.exec('COMMIT')
 }catch(e){db.exec('ROLLBACK');throw e}
}
export function membershipInfo(db,uid){
 const row=db.prepare('SELECT academy_access,plus_access,plus_shelf FROM students WHERE id=?').get(uid)
 return {academy:row?.academy_access===1,plus:row?.plus_access===1,plusShelf:shelfThemes.includes(row?.plus_shelf)?row.plus_shelf:null}
}
