import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {createCustomMailouts} from '../backend/custom-mailouts.mjs'
const db=new DatabaseSync(':memory:')
db.exec(`CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,email TEXT,verified INTEGER,paused INTEGER);
CREATE TABLE student_classes(student INTEGER PRIMARY KEY,class_id INTEGER);
INSERT INTO students VALUES(1,'One','one@example.test',1,0),(2,'Two','parent@example.test',1,0),(3,'Three','parent@example.test',1,0),(4,'Four','four@example.test',1,0),(5,'Five','five@example.test',0,0);
INSERT INTO student_classes VALUES(1,1),(2,1),(3,2),(4,2);`)
let now=Date.parse('2026-12-24T00:00:00Z'),attempts=[],result=200,allowed=new Set([1,2,3]),ready=true
const options={clock:()=>now,ready:()=>ready,eligible:(id,email)=>allowed.has(id)&&db.prepare('SELECT email FROM students WHERE id=? AND verified=1 AND paused=0').get(id)?.email===email,from:'Test <test@example.test>',send:async(payload,key)=>{attempts.push({payload,key});return {ok:result===200,status:result}},pause:async()=>{}}
let m=createCustomMailouts(db,options)
assert.deepEqual(m.view().students.map(s=>s.uid).sort(),[1,2,3])
const campaign=(students,scheduled=null)=>({id:randomUUID(),students,scheduled,subject:'Class reminder',message:'Hello!\nPlease practise.',confirmed:true})
assert.throws(()=>m.create(campaign([5]),'Admin'))
assert.throws(()=>m.create(campaign([4]),'Admin'))
assert.throws(()=>m.create({...campaign([1]),confirmed:false},'Admin'))
assert.throws(()=>m.create({...campaign([1]),subject:'bad\nsubject'},'Admin'))
const scheduled=campaign([1,2,3],now+60000)
m.create(scheduled,'Teacher');m.create(scheduled,'Teacher')
assert.equal(m.view().campaigns[0].total,2)
await m.tick();assert.equal(attempts.length,0)
now+=60000
// Restart uses the same DB, and changes in email eligibility are checked immediately before delivery.
m=createCustomMailouts(db,options)
allowed.delete(1)
await m.tick();assert.equal(attempts.length,1);assert.deepEqual(attempts[0].payload.to,['parent@example.test'])
assert.equal(attempts[0].payload.text,'Hello!\nPlease practise.')
const detail=m.detail(scheduled.id)
assert.equal(detail.recipients.find(r=>r.names.includes('One')).status,'skipped')
assert.equal(detail.recipients.find(r=>r.names.includes('Two')).status,'accepted')
await m.tick();assert.equal(attempts.length,1)
const cancelled=campaign([2],now+60000);m.create(cancelled,'Admin');m.cancel(cancelled.id);now+=60000;await m.tick();assert.equal(attempts.length,1);assert.equal(m.detail(cancelled.id).recipients[0].status,'cancelled')
const retry=campaign([2]);m.create(retry,'Admin');result=429;await m.tick();assert.equal(m.detail(retry.id).recipients[0].status,'queued');const key=attempts.at(-1).key
now+=60000;result=200;await m.tick();assert.equal(attempts.at(-1).key,key);assert.equal(m.detail(retry.id).recipients[0].status,'accepted')
ready=false;assert.throws(()=>m.create(campaign([2]),'Admin'))
console.log('Custom mailout: recipient eligibility, class selection snapshot, scheduling, restart, deduplication, cancellation, retry, and stable idempotency key passed.')
