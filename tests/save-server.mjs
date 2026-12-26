import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {nextSundayCutoff} from '../backend/weekly.mjs'
const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));const freePort=listener.address().port;await new Promise(resolve=>listener.close(resolve))
const dir=mkdtempSync(join(tmpdir(),'skills-save-test-')),dbPath=join(dir,'test.sqlite'),port=freePort,origin='http://127.0.0.1:'+port
let child
async function start(){
 child=spawn(process.execPath,['backend/server.mjs'],{env:{...process.env,APP_URL:origin,PORT:String(port),DB_PATH:dbPath,ADMIN_PASSWORD:'local-test',JOIN_CODE:'local-test'},stdio:['ignore','pipe','inherit']})
 await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',reject)})
}
async function stop(){if(!child||child.exitCode!==null||child.signalCode!==null)return;const done=new Promise(resolve=>child.once('exit',resolve));child.kill();await done}
const token=randomBytes(32).toString('hex'),hash=createHash('sha256').update(token).digest('hex')
const baseTime=Date.now()-1000
const state=(n,checked=false)=>({levels:{0:{log:Array.from({length:n},(_,i)=>({id:1000000+i,time:baseTime+i,ok:true,p:10})),rounds:{},miss:[],run:null,...(checked?{paragraphs:{0:{answers:[0,1,2,3,4,5],tries:[1,1,1,1,1,1],locked:[true,true,true,true,true,true],order:[0,1,2,3,4,5],checkCount:1}}}:{})}},practiceBand:0})
const id1='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222'
async function save(body,status,rev){
 const r=await fetch(origin+'/api/save',{method:'POST',headers:{Cookie:'lab='+token,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});const out=await r.json()
 assert.equal(r.status,status,JSON.stringify(out));if(rev!==undefined)assert.equal(out.rev,rev);return out
}
try{
 await start()
 const db=new DatabaseSync(dbPath)
 db.prepare("INSERT INTO students(id,username,name,email,year,password,verified,paused,created,state) VALUES(1,'test','Test','test@example.invalid',3,'unused',1,0,?,?)").run(Date.now(),JSON.stringify(state(0)))
 db.prepare("INSERT INTO tokens VALUES(?,1,'session',?)").run(hash,Date.now()+3600000)
 const release=nextSundayCutoff(Date.now())-604800000
 db.prepare('INSERT INTO challenge_terms(id,label,start,weeks) VALUES(1,?,?,1)').run('Current week',release)
 db.prepare('INSERT INTO challenges(id,term,slot,data) VALUES(1,1,0,?)').run(JSON.stringify({title:'Test challenge',genre:'Narrative',instructions:'Write a story.',skills:[0],min:10,max:100,published:true}))
 db.close()
 const first={uid:1,rev:0,saveId:id1,state:state(1,true)}
 await save(first,200,1);await save(first,200,1)
 let d=new DatabaseSync(dbPath),row=d.prepare('SELECT revision,state FROM students WHERE id=1').get();assert.equal(row.revision,1);let p=JSON.parse(row.state).levels[0].paragraphs[0];assert.equal(p.events[0].checks,1);assert.equal(p.events[0].points,120);assert.equal(p.events[0].completed,1);d.close()
 const goals=await fetch(origin+'/api/community',{method:'POST',headers:{Cookie:'lab='+token,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({action:'view'})})
 assert.equal(goals.status,200);assert.equal((await goals.json()).progress.current.paragraphs,1)
 assert.equal((await save({...first,state:state(2,true)},400)).error,'Invalid save identifier.')
 await stop();await start();await save(first,200,1)
 const page=await (await fetch(origin,{headers:{Cookie:'lab='+token}})).text();assert.match(page,new RegExp('"lastSaveId":"'+id1+'"'))
 const second={uid:1,rev:1,saveId:id2,state:state(2,true)}
 await save(second,200,2);assert.equal((await save(first,409)).code,'save_conflict')
 assert.equal((await save({...second,saveId:'33333333-3333-4333-8333-333333333333'},409)).code,'save_conflict')
 await save({uid:1,rev:2,state:state(3,true)},200,3)
 assert.equal((await save({uid:1,rev:3,state:state(1,true)},400)).code,'progress_integrity')
 assert.equal((await save({uid:1,rev:3,state:state(3,false)},400)).code,'progress_integrity')
 const corrupted=state(3,true);corrupted.levels[0].log[0].time++
 assert.equal((await save({uid:1,rev:3,state:corrupted},400)).code,'progress_integrity')
 const bad=state(4,true);bad.levels[0].log[3].id=999999999
 assert.equal((await save({uid:1,rev:3,state:bad},400)).code,'progress_integrity')
 const account=await (await fetch(origin+'/?account=1',{headers:{Cookie:'lab='+token}})).text();assert.match(account,/const pages=\{login:/);assert(!account.includes('window.LAB='))
 d=new DatabaseSync(dbPath);row=d.prepare('SELECT revision,state FROM students WHERE id=1').get();assert.equal(row.revision,3);assert.equal(JSON.parse(row.state).levels[0].log.length,3);d.close()
 console.log('Server: duplicate save, changed-payload rejection, retry after restart, receipt metadata, conflicting sessions, older client and paragraph points passed')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
