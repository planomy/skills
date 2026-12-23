import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createCommunity} from '../backend/community.mjs'
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE challenge_terms(id INTEGER PRIMARY KEY,label TEXT NOT NULL,start INTEGER NOT NULL UNIQUE,revision INTEGER NOT NULL DEFAULT 0); CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,year INTEGER,created INTEGER,verified INTEGER,paused INTEGER)")
const WEEK=604800000, now=Date.parse('2026-12-23T02:00:00Z'), start=Date.parse('2026-12-20T07:00:00Z'), end=start+WEEK
db.prepare('INSERT INTO challenge_terms VALUES(1,?,?,0)').run('Future term',end)
db.prepare('INSERT INTO students VALUES(1,?,3,?,1,0)').run('Sample Student',start-WEEK)
const u={id:1,year:3,created:start-WEEK}, p={uid:1,rounds:[],paragraphs:[]}
let clock=now
const app=createCommunity(db,{clock:()=>clock,report:()=>p,cutover:start})
const action=(action,attrs={})=>app.adminAction({action,...attrs})
const task={title:'Example',genre:'Narrative',instructions:'Example',min:10,max:100,skills:[0],published:true}
const view=()=>action('admin')
const save=(term,slot)=>action('task',{term,slot,revision:null,data:task})
const remove=(term,ids)=>action('delete-tasks',{term,ids,revision:view().terms.find(t=>t.id===term).revision})
assert.equal(view().terms[0].weeks,10)
const current=action('current-term').currentTerm
assert.notEqual(current,1)
assert.equal(view().terms.find(t=>t.id===current).weeks,1)
assert.equal(action('current-term').currentTerm,current)
let a=save(current,0).tasks.find(t=>t.term===current)
assert.equal(a.release,start);assert.equal(a.close,end)
assert.equal(app.studentAction({action:'view'},u).tasks[0].id,a.id)
remove(current,[a.id]);assert(!view().terms.some(t=>t.id===current))
assert.equal(app.studentAction({action:'view'},u).tasks.length,0)
const second=action('current-term').currentTerm
let b=save(second,0).tasks.find(t=>t.term===second)
assert(second>current);assert(b.id>a.id)
app.studentAction({action:'draft',id:b.id,revision:0,body:'Private student writing',marks:[]},u)
assert.throws(()=>remove(second,[b.id]),/Student drafts/)
assert.equal(app.studentAction({action:'view'},u).tasks[0].work.body,'Private student writing')
assert.throws(()=>action('delete-tasks',{term:second,ids:[b.id],revision:-1}),/Planner changed/)
save(1,0);save(1,1);save(1,2)
let future=view().tasks.filter(t=>t.term===1)
assert.throws(()=>remove(1,[future[0].id,b.id]),/Planner changed/)
assert.equal(view().tasks.filter(t=>t.term===1).length,3)
remove(1,[future[0].id,future[2].id])
assert.equal(view().tasks.find(t=>t.term===1).slot,1)
remove(1,[future[1].id])
assert(!view().terms.some(t=>t.id===1))
const empty=action('term',{label:'Empty',start:'2027-01-03'}).terms.find(t=>t.label==='Empty')
remove(empty.id,[]);assert(!view().terms.some(t=>t.id===empty.id))
const one=action('term',{label:'Rewards',start:'2026-12-27'}).terms.find(t=>t.label==='Rewards')
let rw=save(one.id,0).tasks.find(t=>t.term===one.id)
db.prepare('INSERT INTO challenge_rewards VALUES(1,?,?,?,?)').run(rw.id,'submission',200,now)
assert.throws(()=>remove(one.id,[rw.id]),/rewards/)
assert.equal(db.prepare('SELECT points FROM challenge_rewards WHERE challenge=?').get(rw.id).points,200)
clock=end;assert.equal(action('current-term').currentTerm,one.id)
console.log('Challenge planner passed: migration, current-week release/close, visibility, bulk deletion, empty term removal, protected drafts/rewards, stable IDs and Sunday rollover.')
// Archive a real returned submission: student history, points and awards survive;
// the former week can receive a replacement challenge without reusing IDs.
clock=now
const body='The bright moon shone through the window above the trees.'
app.studentAction({action:'submit',id:b.id,revision:1,body,marks:[{skill:0,start:0,end:3}]},u)
action('review',{challenge:b.id,student:1,reviewRevision:0,annotation:{body,marks:[{skill:0,start:0,end:3}],bold:[],comments:[]},feedback:'Great work!',publicNote:'Great!',approved:true,showcase:true,writer:true,permission:true,returnToStudent:true})
assert.equal(app.studentAction({action:'view'},u).progress.total,500) // 300 from b, 200 existing reward.
const archived=action('delete-tasks',{term:second,ids:[b.id],revision:view().terms.find(t=>t.id===second).revision,mode:'archive'})
assert(!archived.terms.some(t=>t.id===second));assert(!archived.tasks.some(t=>t.id===b.id));assert(archived.archivedTasks.some(t=>t.id===b.id))
const history=app.studentAction({action:'view'},u)
assert.equal(history.tasks.find(t=>t.id===b.id).work.returned.feedback,'Great work!')
assert.equal(history.tasks.find(t=>t.id===b.id).current,false);assert(history.tasks.find(t=>t.id===b.id).archived)
assert.equal(history.showcased.length,0);assert.equal(history.progress.total,500)
assert.equal(action('submissions',{id:b.id}).rows[0].writer,1)
assert.throws(()=>app.studentAction({action:'draft',id:b.id,revision:2,body,marks:[]},u),/closed/)
const replacementTerm=action('current-term').currentTerm
const replacement=save(replacementTerm,0).tasks.find(t=>t.term===replacementTerm)
assert(replacement.id>b.id);assert(app.studentAction({action:'view'},u).tasks.find(t=>t.id===replacement.id).current)
assert.throws(()=>action('purge-archived',{id:b.id,revision:b.revision,confirmation:''}),/Type DELETE/)
action('purge-archived',{id:b.id,revision:b.revision,confirmation:'DELETE'})
assert(!view().archivedTasks.some(t=>t.id===b.id))
assert.equal(db.prepare('SELECT COUNT(*) n FROM challenge_work WHERE challenge=?').get(b.id).n,0)
assert.equal(db.prepare('SELECT COUNT(*) n FROM challenge_rewards WHERE challenge=?').get(b.id).n,0)
app.studentAction({action:'draft',id:replacement.id,revision:0,body,marks:[]},u)
const rev=view().terms.find(t=>t.id===replacementTerm).revision
assert.throws(()=>action('delete-tasks',{term:replacementTerm,ids:[replacement.id],revision:rev,mode:'purge'}),/Type DELETE/)
action('delete-tasks',{term:replacementTerm,ids:[replacement.id],revision:rev,mode:'purge',confirmation:'DELETE'})
assert(!view().tasks.some(t=>t.id===replacement.id))
assert.equal(db.prepare('SELECT COUNT(*) n FROM challenge_work WHERE challenge=?').get(replacement.id).n,0)
console.log('Archive/purge: student returned work, rewards, writer count, public visibility, replacement week, explicit confirmation and transactional removal passed.')
