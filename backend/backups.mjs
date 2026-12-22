import {backup,DatabaseSync} from 'node:sqlite'
import {mkdirSync,readdirSync,statSync,statfsSync,chmodSync,renameSync,rmSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {randomBytes} from 'node:crypto'

// A small rolling set of verified SQLite snapshots, including committed WAL data.
// These are on the SAME volume, not an offsite disaster-recovery service.
// Never overwrite the live database from an application endpoint.
export function createBackupManager(db,dbPath,{clock=Date.now,retain=3,reserveBytes=32*1024*1024}={}){
 const dir=join(dirname(dbPath),'skills-private-backups');
 const filename=/^skills-\d{4}-\d{2}-\d{2}\.sqlite$/;
 let pending=null,lastError=null;
 function files(){
  try{return readdirSync(dir).filter(x=>filename.test(x)).sort().reverse().map(name=>({name,path:join(dir,name),size:statSync(join(dir,name)).size,created:statSync(join(dir,name)).mtimeMs}))}catch(e){if(e.code==='ENOENT')return [];throw e}
 }
 function status(){
  try{const f=files();return {latest:f[0]?{name:f[0].name,size:f[0].size,created:f[0].created}:null,count:f.length,busy:!!pending,error:lastError}}catch{return {latest:null,count:0,busy:!!pending,error:'Backup directory unavailable'}}
 }
 function latest(){return files()[0]||null}
 async function ensureDaily(){
  if(pending)return pending
  pending=(async()=>{
   const name='skills-'+new Date(clock()+10*3600000).toISOString().slice(0,10)+'.sqlite',dest=join(dir,name);
   let temp;
   try{
    mkdirSync(dir,{recursive:true,mode:0o700});
    chmodSync(dir,0o700);
    const existing=files();
    if(existing[0]?.name===name){lastError=null;return existing[0]}
    const fs=statfsSync(dir),free=Number(fs.bavail)*Number(fs.bsize);
    const pageCount=db.prepare('PRAGMA page_count').get().page_count,pageSize=db.prepare('PRAGMA page_size').get().page_size;
    if(free<reserveBytes+pageCount*pageSize*2)throw Error('Insufficient disk space for a safe snapshot');
    temp=join(dir,'.partial-'+randomBytes(12).toString('hex'));
    await backup(db,temp,{rate:128});
    chmodSync(temp,0o600);
    const copy=new DatabaseSync(temp);
    try{
     // A downloaded snapshot must not contain usable login/reset/activation tokens.
     // Student progress, password hashes, mail queue and award history are retained.
     copy.exec('PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; DELETE FROM tokens;');
     const result=copy.prepare('PRAGMA integrity_check').all();
     if(result.length!==1||result[0].integrity_check!=='ok')throw Error('Snapshot integrity check failed');
    }finally{copy.close()}
    renameSync(temp,dest);temp=null;
    for(const old of files().slice(retain))rmSync(old.path,{force:true});
    lastError=null;return latest()
   }catch(e){lastError=e.message;return null}
   finally{if(temp)for(const suffix of ['', '-wal','-shm','-journal'])try{rmSync(temp+suffix,{force:true})}catch{}}
  })();
  try{return await pending}finally{pending=null}
 }
 return {ensureDaily,status,latest}
}
