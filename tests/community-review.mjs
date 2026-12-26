import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createCommunity,publicEmojiReactions} from '../backend/community.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,year INTEGER,created INTEGER,verified INTEGER,paused INTEGER)')
const start=Date.parse('2026-12-20T07:00:00Z'),WEEK=604800000
let now=start+86400000
const insert=db.prepare('INSERT INTO students VALUES(?,?,3,?,1,0)')
insert.run(1,'Student One',start-WEEK);insert.run(2,'Student Two',start-WEEK)
const opts={clock:()=>now,report:uid=>({uid,rounds:[],paragraphs:[]}),cutover:start,publicAlias:uid=>uid===1?'Approved Quill':'Approved Owl'}
let app=createCommunity(db,opts)
const admin=(action,b={})=>app.adminAction({action,...b}),student=(uid,action,b={})=>app.studentAction({action,...b},{id:uid,year:3,created:start-WEEK})
const term=admin('term',{label:'Term',start:'2026-12-20'}).terms[0]
const data={title:'Challenge',genre:'Narrative',instructions:'Write a paragraph.',skills:[0],min:10,max:100,published:true}
const id=admin('task',{term:term.id,slot:0,revision:null,data}).tasks[0].id
const body='A student stood beneath the tree and wrote a story today.',marks=[{start:2,end:9,skill:0}]
const submitted=student(1,'submit',{id,body,marks,revision:0}).work
assert.equal(submitted.body,body);assert.equal(submitted.returned,null)
const reviewBody=body+' 👊',annotation={body:reviewBody,marks,bold:[{start:2,end:9}],comments:[{start:2,end:9,text:'Strong image!'}]}
const review=(rev,send,extra={})=>admin('review',{challenge:id,student:1,annotation,feedback:'Good work!',publicNote:'Great writing',reviewRevision:rev,returnToStudent:send,approved:true,showcase:true,permission:true,...extra})
const draft=review(0,false)
assert.equal(draft.reviewRevision,1);assert.equal(draft.returnedAt,null)
const view=()=>student(1,'view').tasks.find(t=>t.id===id).work
assert.equal(view().returned,null);assert.equal(view().feedback,'');assert.equal(view().body,body)
assert(!JSON.stringify(student(2,'view')).includes('Strong image!'))
assert.equal(student(2,'view').showcased[0].body,reviewBody)
assert.equal(student(2,'view').showcased[0].first,'Approved Quill')
assert.equal(Object.hasOwn(student(2,'view').showcased[0],'year'),false)
assert(!JSON.stringify(student(2,'view')).includes('Student One'))
assert.equal(student(2,'view').showcased[0].note,'Great writing')
assert.deepEqual(student(2,'view').showcased[0].reactions,[])
assert.equal(JSON.parse(admin('submissions',{id}).rows[0].teacher_draft).body,reviewBody)
assert.throws(()=>review(0,true),/Feedback changed/)
assert.throws(()=>review(1,true,{annotation:{...annotation,bold:[{start:0,end:999}]}}),/Invalid bold/)
now+=1000
const result=review(1,true)
assert.equal(result.returnedAt,now)
assert.deepEqual(view().returned,{...annotation,feedback:'Good work!',at:now,unread:true})
assert.equal(view().body,body);assert.deepEqual(view().marks,marks)
assert.equal(view().feedback,'Good work!')
assert.equal(student(2,'view').showcased[0].body,reviewBody)
assert(!JSON.stringify(student(2,'view')).includes('Strong image!'))
assert.throws(()=>student(2,'feedback-seen',{id,returnedAt:now}),/not found/)
student(1,'feedback-seen',{id,returnedAt:now-1});assert.equal(view().returned.unread,true)
student(1,'feedback-seen',{id,returnedAt:now});assert.equal(view().returned.unread,false)
now+=1000
const changed={...annotation,body:body+' 🔥'}
review(2,false,{annotation:changed,feedback:'Private draft update',permission:false})
assert.equal(student(2,'view').showcased.length,0)
assert.equal(view().returned.body,reviewBody);assert.equal(view().feedback,'Good work!')
db.exec('UPDATE challenge_work SET showcase_reactions=NULL');app=createCommunity(db,opts);assert.equal(view().returned.body,reviewBody)
assert.equal(student(2,'view').showcased.length,0)
assert.equal(JSON.parse(admin('submissions',{id}).rows[0].teacher_draft).feedback,'Private draft update')
review(3,true,{annotation:changed,feedback:'Returned update'})
assert.equal(view().returned.body,changed.body);assert.equal(view().returned.unread,true)
assert.equal(view().feedback,'Returned update')
assert.equal(student(2,'view').showcased[0].body,changed.body)
assert.throws(()=>student(1,'draft',{id,body:'overwrite',marks:[],revision:1}),/closed or already submitted/)
assert.equal(db.prepare("SELECT COUNT(*) n FROM challenge_rewards WHERE student=1 AND kind='approved'").get().n,1)
// Quick actions must not overwrite any feedback or allow multiple winners.
student(2,'submit',{id,body,marks,revision:0})
const flag=(uid,flag,value,extra={})=>{const w=admin('submissions',{id}).rows.find(w=>w.student===uid);return admin('review-flags',{challenge:id,student:uid,flag,value,reviewRevision:w.review_revision,...extra})}
assert.throws(()=>flag(2,'showcase',true),/Confirm permission/)
flag(1,'writer',true,{permission:true})
assert.throws(()=>flag(2,'writer',true,{permission:true}),/confirm replacement/)
assert.throws(()=>flag(2,'writer',true,{permission:true,replaceWriters:[99]}),/confirm replacement/)
assert.throws(()=>admin('review',{challenge:id,student:2,annotation:{body,marks,bold:[],comments:[]},feedback:'',publicNote:'',writer:true,permission:true,reviewRevision:0}),/Select or replace/)
const replacement=flag(2,'writer',true,{permission:true,replaceWriters:[1]})
assert.equal(replacement.flags.length,2)
assert.equal(admin('submissions',{id}).rows.filter(w=>w.writer).length,1)
assert.equal(admin('submissions',{id}).rows.find(w=>w.writer).student,2)
assert.throws(()=>admin('review-flags',{challenge:id,student:2,flag:'showcase',value:true,reviewRevision:0}),/Review changed/)
flag(1,'archived',true)
assert.equal(admin('submissions',{id}).rows.find(w=>w.student===1).archived,1)
assert.equal(view().returned.body,changed.body)
assert.equal(view().feedback,'Returned update')
assert.equal(student(2,'view').showcased.find(w=>w.first==='Approved Quill'&&w.showcase).body,changed.body)
flag(1,'archived',false)
assert.equal(admin('submissions',{id}).rows.find(w=>w.student===1).archived,0)
assert.equal(db.prepare("SELECT COUNT(*) n FROM challenge_rewards WHERE student=1 AND kind='approved'").get().n,1)
const current=admin('submissions',{id}).rows.find(w=>w.student===2)
admin('review',{challenge:id,student:2,annotation:{body,marks,bold:[],comments:[]},feedback:'',publicNote:'',reviewRevision:current.review_revision})
assert.equal(admin('submissions',{id}).rows.find(w=>w.student===2).writer,1)
now=start+WEEK+1000
assert.equal(view().returned.body,changed.body)
assert.equal(view().body,body)
// Redaction and legacy migration: original identifiers must never reach another student.
const redacted={...annotation,body:'A REDACTED student stood beneath the tree and wrote a story today.',marks:[]}
const row=admin('submissions',{id}).rows.find(w=>w.student===1)
review(row.review_revision,false,{annotation:redacted,permission:true})
assert.equal(student(2,'view').showcased.find(w=>w.first==='Approved Quill').body,redacted.body)
db.exec('UPDATE challenge_work SET public_copy=NULL')
app=createCommunity(db,opts)
assert.equal(student(2,'view').showcased.length,0)
assert.equal(view().body,body)
assert.equal(admin('submissions',{id}).rows[0].showcase,1)
flag(1,'showcase',true,{permission:true})
assert.equal(student(2,'view').showcased[0].body,redacted.body)
console.log('Teacher review: private originals, explicit edited copies, pen names, redaction, legacy hiding, stale revisions and idempotent points passed.')

const sample='The house loomed above the trees. Wow! 👏'
const marked='The house loomed 👏 👏 👏 above the trees 😱 🤣 . Wow! 👏'
assert.deepEqual(publicEmojiReactions(sample,marked),[{at:16,emoji:'👏'},{at:16,emoji:'👏'},{at:16,emoji:'👏'},{at:sample.indexOf('trees')+5,emoji:'😱'},{at:sample.indexOf('trees')+5,emoji:'🤣'}])
const edited='The old house loomed 👏 above the trees. private words Only 🔥 hidden. Wow! 👏'
assert.deepEqual(publicEmojiReactions(sample,edited),[{at:16,emoji:'👏'}])
console.log('Showcase reaction extraction, privacy, original emoji preservation and backfill passed.')
