import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createCommunity,challengeActivity} from '../backend/community.mjs'
const db=new DatabaseSync(':memory:')
db.exec("CREATE TABLE hub_posts(id INTEGER PRIMARY KEY,kind TEXT NOT NULL,data TEXT NOT NULL); CREATE TABLE challenge_terms(id INTEGER PRIMARY KEY,label TEXT NOT NULL,start INTEGER NOT NULL UNIQUE,revision INTEGER NOT NULL DEFAULT 0); CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,year INTEGER,created INTEGER,verified INTEGER,paused INTEGER)")
const WEEK=604800000, now=Date.parse('2026-12-23T02:00:00Z'), start=Date.parse('2026-12-20T07:00:00Z'), end=start+WEEK
db.prepare('INSERT INTO challenge_terms VALUES(1,?,?,0)').run('Future term',end)
db.prepare('INSERT INTO students VALUES(1,?,3,?,1,0)').run('Sample Student',start-WEEK)
const u={id:1,year:3,created:start-WEEK}, p={uid:1,rounds:[],paragraphs:[]}
let clock=now
const app=createCommunity(db,{clock:()=>clock,report:()=>p,cutover:start})
const action=(action,attrs={})=>app.adminAction({action,...attrs})
// Event flyers are optional, fetched separately, and retained on ordinary edits.
const {PNG}=await import('pngjs')
const flyerPNG=new PNG({width:2,height:2});flyerPNG.data.fill(255)
const flyerImage='data:image/png;base64,'+PNG.sync.write(flyerPNG).toString('base64')
const eventData={title:'Workshop',body:'Details',date:'2027-01-26',time:'9am',link:'https://example.com/tickets'}
const eventPost=action('post',{kind:'event',data:{...eventData,flyer:flyerImage}}).posts.find(p=>p.title==='Workshop')
assert.equal(eventPost.hasFlyer,true);assert.equal(eventPost.flyer,undefined)
const studentPost=app.studentAction({action:'view'},u).posts.find(p=>p.id===eventPost.id)
assert.equal(studentPost.hasFlyer,true);assert.equal(studentPost.flyer,undefined)
assert.equal(app.studentAction({action:'event-flyer',id:eventPost.id},u).image,flyerImage)
assert.equal(action('post',{kind:'event',id:eventPost.id,data:{...eventData,time:'10am'}}).posts.find(p=>p.id===eventPost.id).hasFlyer,true)
assert.throws(()=>action('post',{kind:'event',id:eventPost.id,data:{...eventData,flyer:'data:image/svg+xml;base64,AAAA'}}),/PNG, JPEG or WebP/)
assert.throws(()=>action('post',{kind:'event',id:eventPost.id,data:{...eventData,flyer:'data:image/png;base64,AAAAAAAAAAAAAAAAAAAA'}}),/valid PNG, JPEG or WebP/)
assert.equal(action('post',{kind:'event',id:eventPost.id,data:{...eventData,flyer:null}}).posts.find(p=>p.id===eventPost.id).hasFlyer,false)
assert.equal(app.studentAction({action:'event-flyer',id:eventPost.id},u).image,'')
action('post',{kind:'event',id:eventPost.id,data:{...eventData,flyer:flyerImage,date:'2020-01-01'}})
assert.throws(()=>app.studentAction({action:'event-flyer',id:eventPost.id},u),/Event not found/)
action('delete-post',{id:eventPost.id})
assert.equal(db.prepare('SELECT COUNT(*) n FROM hub_posts').get().n,0)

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

// The first challenge may open before the Sunday reporting cutover configured
// for mailouts. Its saved practice must still count from its actual release.
const transition=createCommunity(db,{clock:()=>clock,report:()=>p,cutover:end})
const week=transition.adminAction({action:'current-term'}).currentTerm
const goal=transition.adminAction({action:'task',term:week,slot:0,revision:null,data:task}).tasks.find(t=>t.term===week)
assert.equal(goal.release,start)
const practice=[{time:start-1,completed:true},{time:start,completed:true},{time:start+1000,completed:true},{time:now,completed:true},{time:now,completed:false},{time:end,completed:true}]
const paragraphEvents=[{events:[{at:start-1,completed:1},{at:start,completed:0},{at:now,completed:1},{at:end,completed:1}]}]
p.challengeActivity=challengeActivity(practice,paragraphEvents,now)
assert.deepEqual(p.challengeActivity.find(w=>w.start===start),{start,rounds:3,paragraphs:1})
assert.equal(p.challengeActivity.find(w=>w.start===start-WEEK).paragraphs,1)
assert.equal(p.challengeActivity.some(w=>w.start===end),false)
let progress=transition.studentAction({action:'view'},u).progress
assert.deepEqual(progress.current,{rounds:3,paragraphs:1,submitted:false,trifecta:false,close:end})
progress=transition.studentAction({action:'submit',id:goal.id,revision:0,body,marks:[{skill:0,start:0,end:3}]},u).progress
assert.equal(progress.current.trifecta,true)
assert.equal(transition.studentAction({action:'view'},u).progress.total,progress.total)
assert.equal(db.prepare("SELECT count(*) n FROM challenge_rewards WHERE challenge=? AND kind='trifecta'").get(goal.id).n,1)
clock=end;p.challengeActivity=challengeActivity(practice,paragraphEvents,clock)
assert.deepEqual(p.challengeActivity.find(w=>w.start===end),{start:end,rounds:1,paragraphs:1})
assert.deepEqual(p.challengeActivity.find(w=>w.start===start),{start,rounds:3,paragraphs:1})
console.log('Weekly goals: pre-cutover challenge, exact Sunday boundaries, saved paragraph and skill credit, and idempotent reward passed.')
