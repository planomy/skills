import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
const calls=[]
const ctx=vm.createContext({page:8,live:{admin:true},teacherView(){},window:{scrollY:140,scrollTo(x,y){ctx.lastScroll=y}},alert:msg=>{throw Error(msg)},escapeStop:String,btn:(label,action)=>label+' '+action,console})
ctx.request=async(path,b)=>{assert.equal(path,'community');calls.push(b);return b.action==='admin'?ctx.info:ctx.review}
vm.runInContext(readFrontendSource(new URL('../backend/community.js',import.meta.url),'utf8'),ctx)
const current={id:1,release:10,close:30,data:{published:true},submissions:0},past={id:2,release:0,close:10,data:{published:true},submissions:3},future={id:3,release:30,close:50,data:{published:true},submissions:0},draft={id:4,release:12,close:30,data:{published:false},submissions:1}
const run=code=>vm.runInContext(code,ctx)
const target=(at,tasks)=>run('cwHubReviewTarget('+JSON.stringify({at,tasks})+')')?.id
assert.equal(target(20,[past,current,future,draft]),1);assert.equal(target(40,[past,current]),2);assert.equal(target(40,[current]),1);assert.equal(target(5,[future,draft]),undefined)
ctx.info={at:20,tasks:[past,current,future,draft],terms:[],posts:[]};ctx.review={challenge:{id:1,data:{title:'Current'}},rows:[]}
await run('cwLoadSubmissions()');assert.equal(run('cw.review.challenge.id'),1);assert.equal(calls[1].action,'submissions');assert.equal(calls[1].id,1);assert(run('cwSubmissionsView()').includes('Current · 0 submissions'));assert(run('cwSubmissionsView()').includes('Select challenge'));assert(!run('cwSubmissionsView()').includes('← Hub'))
ctx.review={challenge:{id:2,data:{title:'Past'}},rows:[]};await run('cwOpenReview(2)');assert.equal(calls.at(-1).id,2);assert(run('cwSubmissionsView()').includes('Past · 0 submissions'))
ctx.info={at:5,tasks:[future],terms:[],posts:[]};await run('cwLoadSubmissions()');assert(run('cwSubmissionsView()').includes('No weekly challenge submissions yet'))
const html=readFrontendSource(new URL('../index.html',import.meta.url),'utf8')
assert(html.includes("live?.admin&&live.owner?[0,1,2,3,7,8,6,9,10,4]"));assert(html.includes('engagementView,cwAdminHub,cwSubmissionsView,classGroupsView,teacherAccountsView][page]'));assert(html.includes("'Home Setup','Submissions'"));assert(html.includes("btn('Skill activities'"));assert(html.includes("btn('Paragraph activities'"))
ctx.info={at:20,posts:[],terms:[{id:10,label:'Term 1',start:10,weeks:2}],tasks:[{...current,term:10,slot:0,data:{...current.data,title:'Haunted building',genre:'Narrative',skills:[1]},locked:false}]}
ctx.page=7;await run('cwAdminLoad()');const hub=run('cwAdminHub()');assert(hub.indexOf('Announcements')<hub.indexOf('Weekly Challenges'));assert(hub.includes('Haunted building'));assert(hub.includes('cwTermNew()'));assert(hub.includes('cwAddChallenge()'));assert(!hub.includes('cwOpenReview('));assert(!hub.includes('Review submissions'));assert(hub.includes('cwDeleteSelected()'));assert(hub.includes('cwTaskEdit(0)'))
ctx.page=8
// Workspace: one visible editor, active/archived filters, selection and unsaved form state.
ctx.document={querySelector:()=>null};ctx.confirm=()=>true;ctx.bank=[{name:'Skill'}]
run("cwEditor=()=>'<textarea>Writing</textarea>';cwNotes=()=>''")
ctx.review={challenge:{id:1,data:{title:'Current'}},rows:[{student:1,name:'Alison',year:7,body:'First writing',marks:[],submitted:10,returned_at:20,writer:1,showcase:1,review_revision:2},{student:2,name:'Ben',year:5,body:'Second writing',marks:[],submitted:11,returned_at:null,review_revision:0},{student:3,name:'Cara',year:6,body:'Archived writing',marks:[],submitted:12,archived:1,review_revision:0}]}
await run('cwOpenReview(1)');assert.equal(run('cw.reviewSelected'),2)
let rendered=run('cwReviewView()');assert(rendered.includes('cw-mark-sidebar'));assert(rendered.includes('id="cw-review-2"'));assert(!rendered.includes('id="cw-review-1"'));assert(rendered.includes('Return &amp; open next'));assert(!rendered.includes('Cara'))
run("cwReviewFields(cwReviewRow(2)).feedback='Unsaved note';cwReviewRow(2).dirty=true;cwReviewChoose(1);cwReviewChoose(2)")
assert(run('cwReviewView()').includes('Unsaved note'))
run("cwReviewSetFilter('archived')");assert.equal(run('cw.reviewSelected'),3);assert(run('cwReviewView()').includes('Restore submission'))
run("cwReviewSetFilter('returned')");assert.equal(run('cw.reviewSelected'),1)
run("cwReviewSetFilter('all');cwReviewSetSort('year')");assert.equal(run('cwReviewVisibleRows()[0].student'),2)
ctx.request=async(path,b)=>{assert.equal(path,'community');assert.equal(b.action,'review-flags');assert.equal(b.student,2);assert.equal(b.flag,'writer');assert.equal(b.value,true);assert.deepEqual(Array.from(b.replaceWriters),[1]);return {flags:[{student:1,writer:0,showcase:1,archived:0,priorRevision:2,review_revision:3},{student:2,writer:1,showcase:0,archived:0,priorRevision:0,review_revision:1}]}}
ctx.alert=msg=>{ctx.lastAlert=msg}
await run("cwReviewFlag({checked:true},2,'writer')");assert.match(ctx.lastAlert,/Save your edited writing first/)
run('cwReviewRow(2).dirty=false')
await run("cwReviewFlag({checked:true},2,'writer')");assert.equal(run('cwReviewRow(1).writer'),0);assert.equal(run('cwReviewRow(2).writer'),1);assert.equal(run('cwReviewRow(2).review_revision'),1);assert.equal(run('cwReviewFields(cwReviewRow(2)).feedback'),'Unsaved note')
ctx.FormData=class{has(){return false}get(k){return k==='feedback'?'Returned note':''}}
ctx.document.getElementById=()=>({textContent:''});ctx.form={querySelector:()=>({textContent:''}),querySelectorAll:()=>[],elements:{approved:{disabled:false}}}
ctx.request=async(path,b)=>{assert.equal(b.action,'review');assert.equal(b.student,2);assert.equal(b.returnToStudent,true);assert.equal(b.reviewRevision,1);assert.equal(b.feedback,'Returned note');assert(!('writer' in b));return {reviewRevision:2,returnedAt:100}}
run('cwReviewChoose(2)');await run('cwReviewApply(form,2,true,true)');assert.equal(run('cwReviewRow(2).returned_at'),100);assert.equal(run('cw.reviewSelected'),1);assert.equal(run('cwReviewRow(2).dirty'),false)
console.log('One-at-a-time workspace, status filters, archive restore, quick award replacement, unsaved form state and Return & open next passed.')
console.log('Separate submissions menu: current priority, historical selection, empty state and clean Home Setup passed.')

ctx.bands=['3–4','5–6','7–8','9–10','11–12'];ctx.bank=Array.from({length:35},(_,i)=>({name:'Skill '+i}))
const existing={min:80,max:120,skills:[0,1],bands:{1:{min:60,max:90,skills:[1,2],enabled:true},3:{enabled:false}}}
ctx.existing=existing
const output=JSON.parse(JSON.stringify(run('cwMatrixPayload(cwMatrixDefaults(existing))')))
assert.deepEqual(output,existing)
const matrix=run('cwMatrixMarkup(existing)')
assert.equal((matrix.match(/data-all-skill=/g)||[]).length,35)
assert.equal((matrix.match(/data-skill=/g)||[]).length,175)
assert.equal((matrix.match(/data-include=/g)||[]).length,5)
for(const row of matrix.match(/<tr><th scope=row>.*?<\/tr>/g))assert.equal((row.match(/<td>/g)||[]).length,6)
assert.throws(()=>run('cwMatrixPayload(cwMatrixDefaults({min:80,max:120,skills:[],bands:{}}))'),/choose 1–12/)
assert.throws(()=>run('cwMatrixPayload(cwMatrixDefaults({min:120,max:80,skills:[1],bands:{}}))'),/valid word range/)
assert.throws(()=>run('cwMatrixPayload(cwMatrixDefaults({min:80,max:120,skills:[1],bands:{0:{enabled:false},1:{enabled:false},2:{enabled:false},3:{enabled:false},4:{enabled:false}}}))'),/at least one year/)
assert.throws(()=>run('cwMatrixPayload(cwMatrixDefaults({min:80,max:120,skills:Array.from({length:13},(_,i)=>i),bands:{}}))'),/choose 1–12/)
console.log('Challenge requirements matrix: 35 rows, 175 individual cells, legacy effective requirements preserved, year exclusion, invalid ranges and skill limits checked.')

// Completed Home challenge: no deadline or instructions; awarded points remain clear.
ctx.homeChallenge={id:1,title:'A story',genre:'Narrative',close:100,spec:{instructions:'Continue the story',min:80,max:120},work:{submitted:10}}
const complete=run('hubChallenge(homeChallenge)')
assert.match(complete,/Weekly Challenge Completed/);assert.match(complete,/Successfully submitted · \+200 points earned/);assert.match(complete,/View submission/);assert.doesNotMatch(complete,/Closes|Continue the story|80–120 words/)
ctx.homeChallenge.work=null
const incomplete=run('hubChallenge(homeChallenge)')
assert.match(incomplete,/Start challenge/);assert.match(incomplete,/Closes/);assert.doesNotMatch(incomplete,/Weekly Challenge Completed/)
assert.match(run("renderNoticeRow({kind:'writer-award',id:1,title:'A story',created:100,read:false})"),/Congratulations! You’re our Writer of the Week!/)
assert.match(run("hubRecognition([{first:'Author',title:'A story',body:'Sample excerpt'}])"),/hub-spotlight-quote/)
console.log('Completed challenge, featured excerpt wrapper and award notification rendering passed.')
