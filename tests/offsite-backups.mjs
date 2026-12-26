import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {createHash,randomBytes} from 'node:crypto'
import {createBackupManager} from '../backend/backups.mjs'
import {createOffsiteBackupManager,restoreSnapshot} from '../backend/offsite-backups.mjs'

const dir=await mkdtemp(join(tmpdir(),'scribblab-test-offsite-')),path=join(dir,'live.sqlite'),db=new DatabaseSync(path),key=randomBytes(32).toString('hex')
let time=Date.parse('2026-12-26T14:00:00Z')
const env={R2_ENDPOINT:'https://'+'a'.repeat(32)+'.r2.cloudflarestorage.com',R2_BUCKET:'scribblab-backups',R2_ACCESS_KEY_ID:'test-only-id',R2_SECRET_ACCESS_KEY:'test-only-secret',BACKUP_ENCRYPTION_KEY:key}
const objects=new Map();let puts=0,gets=0,removed=0,badUpload=false,failUpload=false
const storage={
 async list(){return [...objects.keys()]},
 async put(k,filename,info){
  if(failUpload)throw Error('test-only-secret must never appear in status')
  const bytes=await readFile(filename);assert.equal(bytes.length,info.size);assert.equal(createHash('sha256').update(bytes).digest('hex'),info.sha256);assert(!bytes.includes(Buffer.from('Private chapter text')))
  if(badUpload)bytes[bytes.length-1]^=1
  objects.set(k,{bytes,sha256:info.sha256});puts++
 },
 async get(k){
  const obj=objects.get(k);gets++
  // Intentionally split the header and tag across chunks.
  return {body:Readable.from([obj.bytes.subarray(0,5),obj.bytes.subarray(5,23),obj.bytes.subarray(23)]),sha256:obj.sha256}
 },
 async remove(k){objects.delete(k);removed++}
}
const factory=async()=>storage
let local,remote
try{
 db.exec(`PRAGMA journal_mode=WAL; CREATE TABLE tokens(hash TEXT); CREATE TABLE studio_works(id INTEGER PRIMARY KEY, body TEXT); INSERT INTO tokens VALUES('private session'); INSERT INTO studio_works VALUES(1,'Private chapter text');`)
 local=createBackupManager(db,path,{clock:()=>time,reserveBytes:0})
 remote=createOffsiteBackupManager({env,clock:()=>time,storageFactory:factory})
 assert.equal(createOffsiteBackupManager({env:{}}).status().enabled,false)
 assert.match(createOffsiteBackupManager({env:{...env,BACKUP_ENCRYPTION_KEY:'bad'}}).status().error,/64 hexadecimal/)
 assert.match(createOffsiteBackupManager({env:{...env,R2_SECRET_ACCESS_KEY:''}}).status().error,/incomplete/)
 assert.match(createOffsiteBackupManager({env:{...env,R2_ENDPOINT:'https://example.com'}}).status().error,/Cloudflare/)
 let file=await local.ensureDaily()
 assert(await remote.ensureDaily(file),remote.status().error)
 assert.equal(puts,2);assert.equal(gets,2);assert.equal(remote.status().lastVerified.date,'2026-12-27');assert.deepEqual(remote.status().counts,{daily:1,weekly:1})
 assert(await remote.ensureDaily(file));assert.equal(puts,2);assert.equal(gets,2)
 const encrypted=join(dir,'download.enc'),out=join(dir,'restored.sqlite')
 await writeFile(encrypted,[...objects.values()][0].bytes)
 await restoreSnapshot(encrypted,out,key)
 const restored=new DatabaseSync(out,{readOnly:true})
 try{assert.equal(restored.prepare('SELECT body FROM studio_works').get().body,'Private chapter text');assert.equal(restored.prepare('SELECT count(*) n FROM tokens').get().n,0)}finally{restored.close()}
 await assert.rejects(restoreSnapshot(encrypted,out,key));assert((await stat(out)).size>0)
 const wrong=join(dir,'wrong.sqlite');await assert.rejects(restoreSnapshot(encrypted,wrong,randomBytes(32).toString('hex')));await assert.rejects(stat(wrong))
 const tampered=join(dir,'tampered.enc'),bits=Buffer.from([...objects.values()][0].bytes);bits[bits.length-1]^=1;await writeFile(tampered,bits)
 const corrupt=join(dir,'corrupt.sqlite');await assert.rejects(restoreSnapshot(tampered,corrupt,key));await assert.rejects(stat(corrupt))
 // Restart authenticates existing encrypted objects, without duplicating them.
 remote=createOffsiteBackupManager({env,clock:()=>time,storageFactory:factory})
 assert(await remote.ensureDaily(file));assert.equal(puts,2);assert.equal(gets,4)
 const wrongKeyManager=createOffsiteBackupManager({env:{...env,BACKUP_ENCRYPTION_KEY:randomBytes(32).toString('hex')},clock:()=>time,storageFactory:factory})
 assert.equal(await wrongKeyManager.ensureDaily(file),false);assert.equal(puts,2);assert.equal(removed,0)
 objects.set('unrelated-user-object',{bytes:Buffer.from('leave alone'),sha256:''})
 objects.set('scribblab/v1/daily/not-a-backup',{bytes:Buffer.from('leave alone'),sha256:''})
 for(let i=0;i<35;i++){time+=86400000;file=await local.ensureDaily();assert(await remote.ensureDaily(file),remote.status().error)}
 assert.deepEqual(remote.status().counts,{daily:7,weekly:4});assert.equal(objects.size,13);assert(objects.has('unrelated-user-object'));assert(objects.has('scribblab/v1/daily/not-a-backup'))
 // Failed uploads and corrupted objects must not trigger retention deletion.
 const count=removed;time+=86400000;file=await local.ensureDaily()
 failUpload=true;assert.equal(await remote.ensureDaily(file),false);assert.equal(removed,count);assert(!JSON.stringify(remote.status()).includes('test-only-secret'))
 failUpload=false;assert(await remote.ensureDaily(file),remote.status().error)
 const after=removed;time+=86400000;file=await local.ensureDaily()
 badUpload=true;assert.equal(await remote.ensureDaily(file),false);assert.equal(removed,after);assert.match(remote.status().error,/authenticating/)
 badUpload=false
 // An already-present corrupt copy isn't silently replaced or counted as healthy.
 assert.equal(await remote.ensureDaily(file),false);assert.equal(removed,after)
 assert.equal(await remote.ensureDaily({name:'skills-2000-01-01.sqlite',path}),false);assert.match(remote.status().error,/today/)
 console.log('Offsite backups passed: encryption, remote authentication, restore integrity, wrong key, tamper detection, credential redaction, WAL snapshot, restart, 7 daily/4 weekly, unrelated object protection and failure-safe rotation.')
}finally{db.close();await rm(dir,{recursive:true,force:true})}
