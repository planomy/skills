import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,copyFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createBackupManager} from '../backend/backups.mjs'
const dir=mkdtempSync(join(tmpdir(),'skills-recovery-')),file=join(dir,'live.sqlite'),db=new DatabaseSync(file)
let restored
try{
 db.exec('PRAGMA journal_mode=WAL; CREATE TABLE students(id INTEGER PRIMARY KEY,state TEXT); CREATE TABLE tokens(hash TEXT); CREATE TABLE achievements(id INTEGER PRIMARY KEY,name TEXT); CREATE TABLE weekly_mail_queue(student INTEGER,status TEXT);')
 db.exec("INSERT INTO students VALUES(1,'progress-one'); INSERT INTO tokens VALUES('test-token'); INSERT INTO achievements VALUES(1,'Practice Champion'); INSERT INTO weekly_mail_queue VALUES(1,'accepted');")
 let time=Date.parse('2026-12-22T01:00:00Z')
 const manager=createBackupManager(db,file,{clock:()=>time,reserveBytes:0})
 assert.equal(manager.status().count,0)
 const snapshot=await manager.ensureDaily()
 assert(snapshot,manager.status().error);assert.equal(manager.status().count,1)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM tokens').get().n,1)
 assert.equal((await manager.ensureDaily()).name,snapshot.name)
 // Restore a separate copy, never the live file, and validate all critical records.
 const target=join(dir,'restored.sqlite');copyFileSync(snapshot.path,target)
 restored=new DatabaseSync(target)
 assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 assert.equal(restored.prepare('SELECT state FROM students').get().state,'progress-one')
 assert.equal(restored.prepare('SELECT name FROM achievements').get().name,'Practice Champion')
 assert.equal(restored.prepare('SELECT status FROM weekly_mail_queue').get().status,'accepted')
 assert.equal(restored.prepare('SELECT COUNT(*) AS n FROM tokens').get().n,0)
 restored.close();restored=null
 db.exec("UPDATE students SET state='progress-two'")
 for(let i=0;i<3;i++){time+=86400000;assert(await manager.ensureDaily(),manager.status().error)}
 assert.equal(manager.status().count,3);assert(!existsSync(snapshot.path))
 const latest=new DatabaseSync(manager.latest().path,{readOnly:true})
 assert.equal(latest.prepare('SELECT state FROM students').get().state,'progress-two');latest.close()
 const restarted=createBackupManager(db,file,{clock:()=>time,reserveBytes:0});assert.equal(restarted.status().count,3)
 console.log('Backup/restore: WAL snapshot, student progress, awards, mail history, session removal, rotation and restart recovery passed')
}finally{restored?.close();db.close();rmSync(dir,{recursive:true,force:true})}
