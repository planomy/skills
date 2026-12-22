import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes} from 'node:crypto'
import {isolatedServer} from './isolated-server.mjs'
const cutoff=Date.parse('2026-12-27T07:00:00Z'),before=cutoff-3600000,app=await isolatedServer('sunday',{now:before})
const token=randomBytes(32).toString('hex'),cookie='lab='+token
const post=async(path,data={})=>{const r=await app.post(path,data,cookie);assert.equal(r.status,200,JSON.stringify(r.data));return r.data}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
try{
 let db=new DatabaseSync(app.dbPath)
 const insert=db.prepare('INSERT INTO students(id,username,name,email,year,password,verified,paused,created,state) VALUES(?,?,?,?,?,?,?,?,?,?)')
 const state=(n,after=false)=>JSON.stringify({practiceBand:0,levels:{0:{log:Array.from({length:n},(_,j)=>({id:1000000+j%350,time:before-86400000+j*1000,ok:true,p:10})).concat(after?[{id:1000001,time:cutoff+60000,ok:false,p:0}]:[]),miss:[],rounds:{},run:null}}})
 for(const [id,verified,paused,n] of [[1,1,0,50],[2,1,0,0],[3,1,1,50],[4,0,0,50],[5,1,0,50]])insert.run(id,'sample'+id,'Sample '+id,'sample'+id+'@example.invalid',3,'unused',verified,paused,before-10*86400000,state(n,id===1))
 db.prepare('INSERT INTO weekly_mail_preferences VALUES(5,1)').run()
 db.prepare("INSERT INTO tokens VALUES(?,0,'session',?)").run(createHash('sha256').update(token).digest('hex'),cutoff+86400000)
 db.close()
 const enabled=await post('/api/weekly-automation',{enabled:true,confirmed:true});assert.equal(enabled.enabledFrom,cutoff)
 assert.equal(app.mailHistory().length,0)
 // Restart after the scheduled cutoff to simulate a service restart at mailout
 // time. The real production scheduler runs at startup, with only its clock and
 // mail transport substituted in this isolated process.
 await app.stop();app.setNow(cutoff+120000);await app.start()
 let result
 const deadline=Date.now()+25000
 do{result=await post('/api/weekly-history');if(result.automation.runs[0]?.counts.accepted===2)break;await delay(150)}while(Date.now()<deadline)
 assert.equal(result.automation.runs[0]?.counts.accepted,2,JSON.stringify(result.automation))
 const sent=app.mailHistory();assert.equal(sent.length,2)
 assert.deepEqual(sent.map(x=>x.payload.to[0]).sort(),['sample1@example.invalid','sample2@example.invalid'])
 const first=sent.find(x=>x.payload.to[0]==='sample1@example.invalid'),idle=sent.find(x=>x.payload.to[0]==='sample2@example.invalid')
 assert.equal(first.key,'skills-weekly/'+cutoff+'/1');assert.equal(first.payload.attachments.length,2)
 assert(first.payload.attachments.every(a=>Buffer.from(a.content,'base64').subarray(0,5).toString()==='%PDF-'))
 assert(first.payload.html.includes('100%'));assert(!first.payload.html.includes('ADMIN TEST ONLY'))
 assert(!idle.payload.attachments);assert(idle.payload.html.includes('fresh start'))
 const history=await post('/api/weekly-history',{cutoff,uid:1})
 assert.equal(history.history.message.html,first.payload.html);assert.equal(history.history.message.status,'accepted')
 assert.equal(history.history.message.attachments.length,2);assert(history.history.message.attachments.every(a=>Number.isInteger(a.awardId)))
 db=new DatabaseSync(app.dbPath)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM weekly_mail_queue').get().n,2)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM achievements WHERE student=1').get().n,2)
 db.close()
 await app.stop();app.setNow(cutoff+180000);await app.start()
 await delay(1000)
 assert.equal(app.mailHistory().length,2)
 await post('/api/weekly-automation',{enabled:false,confirmed:true})
 console.log('Sunday end-to-end: real server scheduler at Brisbane cutoff, eligible recipients only, actual PDF attachments, archived HTML, no duplicates after restart, no external email passed')
}finally{await app.close()}
