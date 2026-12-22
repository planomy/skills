import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createMailoutEngine} from '../backend/mailouts.mjs'
const cutoff=Date.parse('2026-12-27T07:00:00Z'),HOUR=3600000
let now=cutoff-1000,requests=[],builds=0,failFirst=true,allowed=true,reportCalls=0
const db=new DatabaseSync(':memory:')
const args={clock:()=>now,ready:()=>true,pause:async()=>{},
 makeReports:t=>{assert.equal(t,cutoff);reportCalls++;return {dates:'21–27 Dec',items:[{student:1,recipient:'one@example.invalid',report:{student:'One',awards:[]}},{student:2,recipient:'two@example.invalid',report:{student:'Two',awards:[]}}]}},
 makePayload:async(r,recipient)=>{builds++;return {to:[recipient],subject:r.student,html:'<p>Original report</p>',text:'Original report',attachments:[{filename:'Example.pdf',content:'test'}],nonce:builds}},
 eligible:(id)=>id===1||allowed,
 send:async(payload,key)=>{requests.push({payload,key});if(failFirst){failFirst=false;throw Error('Connection lost')}return {ok:true,json:async()=>({id:'accepted-'+key})}}
}
let engine=createMailoutEngine(db,args)
await engine.tick();assert.equal(requests.length,0);assert.equal(engine.status().enabled,false)
engine.setEnabled(true);assert.equal(engine.status().enabledFrom,cutoff)
await engine.tick();assert.equal(requests.length,0)
now=cutoff;allowed=false
await engine.tick();assert.equal(requests.length,1);assert.equal(builds,1);assert.equal(engine.status().runs[0].counts.retry,1);assert.equal(engine.status().runs[0].counts.skipped,1)
engine=createMailoutEngine(db,args);now+=5*60000;await engine.tick()
assert.equal(requests.length,2);assert.deepEqual(requests[0],requests[1]);assert.equal(builds,1);assert.equal(reportCalls,1)
assert.equal(engine.status().runs[0].counts.accepted,1);assert.equal(engine.status().runs[0].counts.skipped,1)
const history=engine.history(cutoff,1)
assert.equal(history.message.status,'accepted');assert.equal(history.message.html,'<p>Original report</p>')
assert.equal(history.message.subject,'One');assert.equal(history.message.attachments[0].filename,'Example.pdf')
assert.equal(engine.history(cutoff,2).message.html,null);assert.equal(history.recipients.length,2)
assert.equal(engine.history(cutoff-7*24*HOUR,1),null)
assert.equal(engine.history(cutoff,999).message,null)
await engine.tick();assert.equal(requests.length,2)
engine.setEnabled(false);await engine.tick();assert.equal(requests.length,2)
const db2=new DatabaseSync(':memory:');now=cutoff-1000;failFirst=true;requests=[];reportCalls=0
let e2=createMailoutEngine(db2,args);e2.setEnabled(true);now=cutoff;await e2.tick();assert.equal(requests.length,1)
now+=21*HOUR;e2=createMailoutEngine(db2,args);await e2.tick();assert.equal(requests.length,1);assert.equal(e2.status().runs[0].counts.review,1)
console.log('Scheduler: Sunday cutoff, disabled state, eligibility, restart-safe retry, exact idempotency payload, no duplicates and expired retry protection passed')
