import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import {PNG} from 'pngjs'
import {nextSundayCutoff} from '../backend/weekly.mjs'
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
 for(const simultaneous of [30,50,100,200]){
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
 // Measure a realistic home-screen burst after a term of illustrated
 // challenges. Only the image displayed by the browser needs downloading.
 const fixture=new DatabaseSync(app.dbPath),week=7*86400000,termStart=nextSundayCutoff(Date.now())-10*week
 const png=PNG.sync.write({width:200,height:200,data:randomBytes(200*200*4)})
 const image='data:image/png;base64,'+png.toString('base64')
 fixture.exec('BEGIN')
 fixture.prepare('UPDATE students SET created=?').run(termStart-1)
 fixture.prepare('INSERT INTO challenge_terms(id,label,start,weeks) VALUES(100,?,?,10)').run('Illustrated term',termStart)
 fixture.prepare('INSERT INTO challenge_terms(id,label,start,weeks) VALUES(101,?,?,10)').run('Future term',termStart+10*week)
 const challenge=fixture.prepare('INSERT INTO challenges(id,term,slot,data,revision) VALUES(?,?,?,?,1)')
 const work=fixture.prepare('INSERT INTO challenge_work(challenge,student,revision,body,marks,submitted) VALUES(?,?,1,?,?,?)')
 for(let j=0;j<11;j++){
  challenge.run(j+100,j===10?101:100,j===10?0:j,JSON.stringify({title:'Illustrated week '+j,genre:'Narrative',instructions:'Continue the story.',min:10,max:100,skills:[0],published:true,image}))
  if(j<9)for(let i=0;i<N;i++)if(i!==1||j!==0)work.run(j+100,i+1,'This is a synthetic test submission.','[]',termStart+j*week+1000)
 }
 fixture.exec('COMMIT');fixture.close()
 const legacy=await request('/api/community',{action:'view'},cookies[0])
 assert.equal(legacy.tasks.length,10);assert.equal(legacy.tasks[9].spec.image,image)
 const tiny=await request('/api/community',{action:'view',imageLinks:true},cookies[0])
 assert.equal(tiny.tasks.length,10);assert.equal(tiny.tasks[9].spec.image,'')
 assert.match(tiny.tasks[9].spec.imageUrl,/^\/api\/challenge-image\/109\?v=1$/)
 assert.deepEqual(tiny.progress,legacy.progress)
 const legacyBytes=Buffer.byteLength(JSON.stringify(legacy)),linkBytes=Buffer.byteLength(JSON.stringify(tiny))
 assert(linkBytes<legacyBytes/10)
 const imageRequest=(id,cookie='')=>fetch(app.origin+'/api/challenge-image/'+id,{headers:cookie?{Cookie:cookie}:{}})
 assert.equal((await imageRequest(109)).status,403)
 assert.equal((await imageRequest(110,cookies[0])).status,404)
 assert.equal((await imageRequest(100,cookies[1])).status,404)
 const picture=await imageRequest(109,cookies[0]);assert.equal(picture.status,200);assert.equal(picture.headers.get('cache-control'),'no-store');assert.equal(picture.headers.get('content-type'),'image/png')
 assert.deepEqual(Buffer.from(await picture.arrayBuffer()),png)
 const homeStart=performance.now()
 const homes=await Promise.all(cookies.map(cookie=>request('/api/community',{action:'view',imageLinks:true},cookie)))
 assert(homes.every(h=>h.tasks.some(x=>x.current&&x.id===109)))
 const homeWallMs=Math.round(performance.now()-homeStart)
 const full=await request('/api/roster',{summary:true},admin)
 assert.match(full.rosterVersion,/^[a-f0-9]{64}$/)
 const idle=await request('/api/roster',{summary:true,known:full.rosterVersion},admin)
 assert.equal(idle.unchanged,true);assert.equal(idle.roster,undefined)
 const p=full.roster.find(p=>p.uid===1)
 const state=p.activity
 await request('/api/presence',{screen:state.screen,skill:state.skill,band:state.band,set:state.set,done:state.done,total:state.total},cookies[0])
 assert.equal((await request('/api/roster',{summary:true,known:full.rosterVersion},admin)).unchanged,true)
 await request('/api/presence',{screen:'away',skill:-1,done:0,total:0},cookies[0])
 const updated=await request('/api/roster',{summary:true,known:full.rosterVersion},admin)
 assert.equal(updated.roster.find(p=>p.uid===1).online,false);assert.notEqual(updated.rosterVersion,full.rosterVersion)
 console.log('200-student illustrated home load: '+JSON.stringify({students:N,homeWallMs,legacyBytes,linkBytes,unchangedRosterBytes:Buffer.byteLength(JSON.stringify(idle)),fullRosterBytes:Buffer.byteLength(JSON.stringify(full)),privateImageAccess:true}))
 const db2=new DatabaseSync(app.dbPath);for(let i=0;i<N;i++){
  const row=db2.prepare('SELECT state,revision FROM students WHERE id=?').get(i+1)
  assert.equal(row.revision,revisions[i]);const state=JSON.parse(row.state)
  assert.equal(state.levels[state.practiceBand].log.length,BASE+revisions[i])
 }
 db2.close()
 assert.equal(app.mail(),null)
 console.log('Classroom load test: '+JSON.stringify({students:N,initialAnswers:N*BASE,requests:duration.length,metrics,allSaved:true,externalEmails:0}))
}finally{await app.close()}
