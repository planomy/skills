import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {createGradingBank} from '../backend/grading.mjs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import progressDelta from '../backend/progress-delta.js'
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
 const second={uid:1,rev:1,saveId:id2,delta:progressDelta.encode(state(1,true),state(2,true))}
 await save(second,200,2);await save(second,200,2);assert.equal((await save(first,409)).code,'save_conflict')
 assert.equal((await save({...second,saveId:'33333333-3333-4333-8333-333333333333'},409)).code,'save_conflict')
 await save({uid:1,rev:2,state:state(3,true)},200,3)
 assert.equal((await save({uid:1,rev:3,state:state(1,true)},400)).code,'progress_integrity')
 assert.equal((await save({uid:1,rev:3,state:state(3,false)},400)).code,'progress_integrity')
 const corrupted=state(3,true);corrupted.levels[0].log[0].time++
 assert.equal((await save({uid:1,rev:3,state:corrupted},400)).code,'progress_integrity')
 const bad=state(4,true);bad.levels[0].log[3].id=999999999
 assert.equal((await save({uid:1,rev:3,state:bad},400)).code,'progress_integrity')
 const invalidDelta={uid:1,rev:3,saveId:'44444444-4444-4444-8444-444444444444',delta:{v:1,ops:[[['levels','0','log','0','time'],baseTime+5]]}}
 assert.equal((await save(invalidDelta,400)).code,'progress_integrity')
 assert.equal((await save({...invalidDelta,delta:{v:1,ops:[[['levels','__proto__','x'],1]]}},400)).code,'invalid_progress_delta')
 await save({...invalidDelta,state:state(3,true)},400)
 const account=await (await fetch(origin+'/?account=1',{headers:{Cookie:'lab='+token}})).text();assert.match(account,/const pages=\{login:/);assert(!account.includes('window.LAB='))
 d=new DatabaseSync(dbPath);row=d.prepare('SELECT revision,state FROM students WHERE id=1').get();assert.equal(row.revision,3);assert.equal(JSON.parse(row.state).levels[0].log.length,3);d.close()
 // Exercise the actual HTTP limit with an established account, not merely a
 // unit-test reconstruction: its existing history is larger than the limit.
 const big=state(60000,true)
 big.levels[0].log.forEach((r,i)=>{r.id=1000000+(i%350);r.time=baseTime-60000+i})
 assert(JSON.stringify(big).length>3000000)
 d=new DatabaseSync(dbPath);d.prepare('UPDATE students SET state=? WHERE id=1').run(JSON.stringify(big));d.close()
 const bigNext=structuredClone(big);bigNext.levels[0].log.push({id:1000000,time:baseTime,ok:true,p:10})
 const largeUpdate={uid:1,rev:3,saveId:'55555555-5555-4555-8555-555555555555',delta:progressDelta.encode(big,bigNext)}
 assert(JSON.stringify(largeUpdate).length<1000)
 await save(largeUpdate,200,4);await save(largeUpdate,200,4)
 await stop();await start();await save(largeUpdate,200,4)
 d=new DatabaseSync(dbPath);row=d.prepare('SELECT revision,state FROM students WHERE id=1').get();assert.equal(row.revision,4);assert.deepEqual(JSON.parse(row.state).levels[0].log,bigNext.levels[0].log);d.close()
 console.log('Large-history HTTP save passed: 60,001 answers, small delta, persisted across restart')
 // Upgrade the existing session with a verified delta on the large history.
 const bank=createGradingBank(readFrontendSource('index.html','utf8'),readFileSync('backend/sets.js','utf8'),readFileSync('backend/set2.js','utf8'))
 const id=2000000,q=bank.question(0,id),opts=[q.answer,q.wrong[0]],time=Date.now()
 const startRun={i:-1,rows:[{id,opts}]}
 const wrong=structuredClone(bigNext);wrong.levels[0].run={i:-1,rows:[{id,opts,tried:[1]}]};wrong.levels[0].log.push({id,time,ok:false,p:0});wrong.levels[0].miss=[id]
 const grade=[{kind:'start',band:0,run:startRun},{kind:'choice',band:0,j:0,k:1,time}]
 const wrongSave={uid:1,rev:4,saveId:'66666666-6666-4666-8666-666666666666',delta:progressDelta.encode(bigNext,wrong),grade}
 assert(JSON.stringify(wrongSave).length<1500)
 const fake=structuredClone(wrong);fake.levels[0].log.at(-1).ok=true;fake.levels[0].log.at(-1).p=10
 assert.equal((await save({...wrongSave,delta:progressDelta.encode(bigNext,fake)},400)).code,'score_integrity')
 await save(wrongSave,200,5);await save(wrongSave,200,5)
 const correct=structuredClone(wrong);correct.levels[0].run.rows[0].done=true;correct.levels[0].log.at(-1).p=5
 const correction={uid:1,rev:5,saveId:'77777777-7777-4777-8777-777777777777',delta:progressDelta.encode(wrong,correct),grade:[{kind:'choice',band:0,j:0,k:0,time:time+1}]}
 const without={...correction};delete without.grade
 assert.equal((await save(without,409)).code,'grading_updated')
 assert.equal((await save({...correction,grade:[]},400)).code,'score_integrity')
 await save(correction,200,6);await stop();await start();await save(correction,200,6)
 d=new DatabaseSync(dbPath);row=d.prepare('SELECT revision,state FROM students WHERE id=1').get()
 assert.equal(row.revision,6);const persisted=JSON.parse(row.state);assert.deepEqual(persisted.levels[0].log,correct.levels[0].log);assert(!row.state.includes('gradeEvents'));d.close()
 console.log('Verified HTTP delta replay: wrong answer cannot claim credit, correct retry earns five points, upgraded session cannot opt out, restart-safe receipt and 60,001 historical answers preserved')

 console.log('Server: duplicate save, changed-payload rejection, retry after restart, receipt metadata, conflicting sessions, older client and paragraph points passed')
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
