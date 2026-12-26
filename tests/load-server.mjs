import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import {readFileSync} from 'node:fs'
import {createGradingBank} from '../backend/grading.mjs'
import progressDelta from '../backend/progress-delta.js'
const gradingBank=createGradingBank(readFileSync('index.html','utf8'),readFileSync('backend/sets.js','utf8'),readFileSync('backend/set2.js','utf8'))
import {isolatedServer} from './isolated-server.mjs'
const app=await isolatedServer('load')
const N=200,BASE=500,states=[],cookies=[],revisions=Array(N).fill(0)
const t=Date.now()-86400000,hash=x=>createHash('sha256').update(x).digest('hex')
const adminToken=randomBytes(32).toString('hex'),admin='lab='+adminToken
const duration=[],metrics=[]
try{
 const db=new DatabaseSync(app.dbPath),insert=db.prepare('INSERT INTO students(id,username,name,email,year,password,verified,paused,created,state) VALUES(?,?,?,?,?,?,1,0,?,?)'),session=db.prepare("INSERT INTO tokens VALUES(?,?,'session',?)");
 db.exec('BEGIN')
 session.run(hash(adminToken),0,Date.now()+3600000)
 for(let i=0;i<N;i++){
  const band=i%5,id=i+1,token=randomBytes(32).toString('hex');cookies.push('lab='+token)
  const log=Array.from({length:BASE},(_,j)=>({id:1000000+band*350+j%350,time:t-86400000*(j%28)+j*1000,ok:j%5!==0,p:j%5!==0?10:0}))
  const state={practiceBand:band,levels:{[band]:{log,miss:[],run:null,rounds:{}}}}
  states.push(state);insert.run(id,'sample'+id,'Sample '+id,'sample'+id+'@example.invalid',3+band*2,'unused',t-30*86400000,JSON.stringify(state));session.run(hash(token),id,Date.now()+3600000);db.prepare('INSERT INTO grading_sessions VALUES(?)').run(hash(token))
 }
 db.exec('COMMIT');db.close()
 const request=async(path,data,cookie)=>{
  const start=performance.now(),r=await app.post(path,data,cookie)
  duration.push({path,ms:performance.now()-start});assert.equal(r.status,200,path+': '+JSON.stringify(r.data).slice(0,200));return r.data
 }
 for(const simultaneous of [30,50,100]){
  const start=performance.now(),from=duration.length
  for(let wave=0;wave<3;wave++){
   const work=Array.from({length:simultaneous},async(_,i)=>{
    const state=states[i],band=state.practiceBand
    const before=structuredClone(state),id=2000000+band*350+revisions[i],q=gradingBank.question(band,id),opts=[q.answer,...q.wrong],time=Date.now()
    const run={i:-1,rows:[{id,opts}]},grade=[{kind:'start',band,run},{kind:'choice',band,j:0,k:0,time}]
    state.levels[band].run={i:-1,rows:[{id,opts,tried:[],done:true}]}
    state.levels[band].log.push({id,time,ok:true,p:10})
    const next=await request('/api/save',{uid:i+1,rev:revisions[i],saveId:randomBytes(16).toString('hex'),delta:progressDelta.encode(before,state),grade},cookies[i])
    assert.equal(next.rev,++revisions[i])
    await request('/api/presence',{screen:'play',skill:i%35,band,done:1,total:10},cookies[i])
   })
   const roster=request('/api/roster',{summary:true},admin).then(data=>assert.equal(data.roster.length,N))
   await Promise.all([...work,roster])
  }
  const slice=duration.slice(from),save=slice.filter(x=>x.path==='/api/save').map(x=>x.ms).sort((a,b)=>a-b)
  const percentile=(values,p)=>Math.round(values[Math.max(0,Math.ceil(values.length*p)-1)])
  const result={simultaneous,requests:slice.length,wallMs:Math.round(performance.now()-start),saveP50Ms:percentile(save,.5),saveP95Ms:percentile(save,.95),saveMaxMs:Math.round(save.at(-1)),rosterMaxMs:Math.round(Math.max(...slice.filter(x=>x.path==='/api/roster').map(x=>x.ms)))}
  metrics.push(result)
  // Only broad correctness/time-out bounds gate the build; detailed timings
  // are diagnostic, not production latency promises.
  assert(result.saveMaxMs<30000)
 }
 const db2=new DatabaseSync(app.dbPath);for(let i=0;i<N;i++){
  const row=db2.prepare('SELECT state,revision FROM students WHERE id=?').get(i+1)
  assert.equal(row.revision,revisions[i]);const state=JSON.parse(row.state)
  assert.equal(state.levels[state.practiceBand].log.length,BASE+revisions[i])
 }
 db2.close()
 assert.equal(app.mail(),null)
 console.log('Classroom load test: '+JSON.stringify({students:N,initialAnswers:N*BASE,requests:duration.length,metrics,allSaved:true,externalEmails:0}))
}finally{await app.close()}
