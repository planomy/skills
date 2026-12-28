const readFrontendSource=require('../backend/frontend-sources.cjs');
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const saved=new Map()
const storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}
const body={dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}}}
const context=vm.createContext({live:{uid:1,admin:false},location:{search:'?desk=1'},URLSearchParams,sessionStorage:storage,localStorage:storage,document:{body,addEventListener(){},getElementById(){return null},querySelector(){return null}},levels:{0:{rounds:{0:{count:4},1:{count:5}},paragraphs:{a:{locked:[true,true]},b:{locked:[true,false]}}},1:{rounds:{0:{count:1}},paragraphs:{a:{locked:[true]},b:{locked:[true,true]},c:{locked:[false,true]},d:{locked:[true]}}}}})
vm.runInContext(readFrontendSource('backend/desk.js','utf8'),context)
const run=s=>vm.runInContext(s,context)
assert.equal(run('deskEnabled()'),true)
assert.deepEqual(Array.from(run('deskProgress()')),[0,10,4,0,0,0])
assert.equal(run('deskRoomAvailable(0)'),true)
assert.equal(run('deskRoomAvailable(1)'),true)
assert.equal(run('deskRoomAvailable(2)'),false)
run('deskApplyRoom(); deskChooseRoom(1)')
assert.equal(body.dataset.deskRoom,'treehouse')
assert.equal(saved.get('scribblab-room:1'),'treehouse')
run('deskChooseRoom(2)')
assert.equal(body.dataset.deskRoom,'treehouse')
run('levels[1].paragraphs.c.locked=[true,true]; deskChooseRoom(2)')
assert.equal(body.dataset.deskRoom,'observatory')
run('live.uid=2; deskApplyRoom()')
assert.equal(body.dataset.deskRoom,'midnight')
run('live.admin=true')
assert.equal(run('deskEnabled()'),false)
run('live.admin=false; deskOn=false')
assert.equal(run('deskEnabled()'),false)
console.log('Desk room thresholds, completed vs unfinished paragraphs, per-student room selection, default classic and admin isolation passed.')
context.cw={data:{tasks:[],showcased:[],progress:{current:{rounds:2,paragraphs:1,submitted:true,trifecta:false}}}}
context.ssIcon=()=>'';context.cwE=String
const goals=run('deskRailHTML()')
assert.equal((goals.match(/class="desk-goal-tile(?: earned)?"/g)||[]).length,3)
assert.equal((goals.match(/class="desk-goal-tile earned"/g)||[]).length,2)
assert.match(goals,/3 skill rounds — 2 of 3 completed/)
assert.match(goals,/1 paragraph — completed/)
assert.match(goals,/Weekly Challenge — completed/)
assert(!goals.includes('desk-goal-track'))
context.cw.data.progress.current.rounds=3
context.cw.data.progress.current.trifecta=true
const allEarned=run('deskRailHTML()')
assert.equal((allEarned.match(/class="desk-goal-tile earned"/g)||[]).length,3)
assert.match(allEarned,/Badge earned/)
console.log('Desk badge tiles reflect actual weekly completion.')
function fakeMenu(){
 const events={},summaryEvents={}
 return {open:false,events,summaryEvents,contains:()=>false,querySelector:()=>({addEventListener:(k,f)=>summaryEvents[k]=f}),addEventListener:(k,f)=>events[k]=f}
}
const menus=[fakeMenu(),fakeMenu(),fakeMenu()]
context.fakeNav={querySelectorAll:()=>menus}
run('deskBindHoverMenus(fakeNav)')
menus[0].summaryEvents.pointerenter({pointerType:'mouse'})
assert.equal(menus[0].open,true)
menus[1].summaryEvents.pointerenter({pointerType:'mouse'})
assert.equal(menus[0].open,false)
assert.equal(menus[1].open,true)
menus[1].events.pointerleave({pointerType:'mouse'})
assert.equal(menus[1].open,false)
menus[2].summaryEvents.pointerenter({pointerType:'touch'})
assert.equal(menus[2].open,false)
menus[2].summaryEvents.pointerdown({pointerType:'touch'})
menus[2].summaryEvents.click({detail:1,preventDefault(){}})
assert.equal(menus[2].open,true)
menus[2].summaryEvents.click({detail:1,preventDefault(){}})
assert.equal(menus[2].open,false)
console.log('Desk navigation opens and closes on mouse hover and explicit touch taps.')

context.live.uid=3;context.deskMediaWidth=1600
context.matchMedia=q=>({matches:context.deskMediaWidth>=Number(q.match(/min-width:(\d+)px/)[1])})
assert.equal(run('deskShelfCapacity()'),10)
context.deskMediaWidth=1440
assert.equal(run('deskShelfCapacity()'),9)
context.deskMediaWidth=1366
assert.equal(run('deskShelfCapacity()'),8)
context.deskMediaWidth=390
assert.equal(run('deskShelfCapacity()'),2)
run('deskOn=true;deskApplyRoom(false)')
assert.equal(run('deskRooms.length'),6)
assert.equal(run('deskRoomAvailable(3)'),false)
context.tracks=[
 {key:'paragraph',progress:10,milestones:[{key:'paragraphs-10',earned:true}]},
 {key:'practice',progress:499,milestones:[{key:'answers-500',earned:false}]},
 {key:'flame',progress:4,milestones:[{key:'streak-4',earned:true}]}
]
run('deskRoomBadges=tracks')
assert.equal(run('deskRoomAvailable(3)'),true)
assert.equal(run('deskRoomAvailable(4)'),false)
assert.equal(run('deskRoomAvailable(5)'),true)
run('deskChooseRoom(3)')
assert.equal(body.dataset.deskRoom,'underwater')
run('deskChooseRoom(4)')
assert.equal(body.dataset.deskRoom,'underwater')
run('deskChooseRoom(5)')
assert.equal(saved.get('scribblab-room:3'),'conservatory')
run('live.uid=4;deskApplyRoom(false)')
assert.equal(run('deskRoomAvailable(5)'),false)
assert.equal(body.dataset.deskRoom,'midnight')
run('live.uid=3;deskApplyRoom(false)')
assert.equal(body.dataset.deskRoom,'midnight')
assert.equal(run('deskRoom'),'conservatory')
run('deskRoomBadges=tracks;deskApplyRoom(false)')
assert.equal(body.dataset.deskRoom,'conservatory')
assert.match(run('deskRoomsHTML()'),/Paragraph Builder badge/)
assert.match(run('deskRoomsHTML()'),/5 of 6 rooms unlocked/)
console.log('Expanded rooms use actual permanent achievements, isolate students, restore saved rooms, and adapt the shelf to viewport width.')

context.cw.data.posts=[]
assert.equal(run('deskNewsCount()'),0)
assert.doesNotMatch(run('deskNewsButton()'),/ss-notice-count/)
context.cw.data.posts=[{kind:'event'},{kind:'announcement'},{kind:'announcement'}]
assert.equal(run('deskNewsCount()'),3)
assert.match(run('deskNewsButton()'),/<span class=ss-notice-count aria-hidden=true>3<\/span>/)
assert.match(run('deskNewsButton()'),/aria-description="3 current items"/)
console.log('Desk news count reflects current announcements and events; empty news has no badge.')

// A layout change always returns to Classic Home, without abandoning a blocked challenge.
context.studioState={acting:false,inflight:false,loading:false,work:{id:1},dirty:true}
context.mode='studio'
context.openHub=()=>{context.mode='hub'}
;(async()=>{
 run('deskOn=true;deskProjectBusy=false;deskCloseChallenge=async()=>false')
 await run('deskSetEnabled(false)')
 assert.equal(run('deskEnabled()'),true);assert.equal(context.mode,'studio')
 run('deskCloseChallenge=async()=>true')
 await run('deskSetEnabled(false)')
 assert.equal(run('deskEnabled()'),false);assert.equal(context.mode,'hub')
 assert.equal(context.studioState.dirty,true);assert.equal(context.studioState.work.id,1)
 console.log('Classic switching returns Home and respects pending challenges and manuscript state.')
})().catch(e=>{console.error(e);process.exitCode=1})

// The premium cabinet is presentation-only and cannot be used from Classic
// or by a free/Academy-only account. Real book indexes remain intact.
context.live={uid:50,admin:false,academy:true,plus:false,plusShelf:null}
run('deskOn=true');assert.equal(run('deskPlusAvailable()'),false)
run('live.plus=true');assert.equal(run('deskPlusAvailable()'),true)
run('deskOn=false');assert.equal(run('deskPlusAvailable()'),false)
run('deskOn=true;live.plusShelf="celestial"');assert.equal(run('deskPlusTheme()'),'celestial')
run('live.plusShelf=null');body.dataset.deskRoom='treehouse';assert.equal(run('deskPlusTheme()'),'treehouse')
assert.equal(run('deskPlusCapacity(390)'),2);assert.equal(run('deskPlusCapacity(1600)'),6)
context.discoverState={query:'',genre:'All',libraryStatus:''}
context.discoverBooks=Array.from({length:13},(_,i)=>({title:'Book '+i,author:'Writer',reading:{listed:true,saved:true,started:i===0,finished:i===1,position:1,latestPosition:2}}))
context.discoverCover=b=>'<div class=dc-cover>'+b.title+'</div>'
run('deskPlusReset(true)')
let cabinet=run('deskPlusShelfResults(discoverBooks)')
assert.equal((cabinet.match(/class="dc-book desk-plus-read"/g)||[]).length,12)
assert.match(cabinet,/data-shelf-theme="treehouse"/);assert.match(cabinet,/Next shelf page/);assert.match(cabinet,/desk-plus-stage[\s\S]+desk-plus-page-arrow desk-plus-prev/);assert.match(cabinet,/desk-plus-page-arrow desk-plus-next/)
run('deskPlusPage=1');cabinet=run('deskPlusShelfResults(discoverBooks)')
assert.equal((cabinet.match(/class="dc-book desk-plus-read"/g)||[]).length,1)
run('deskPlusFilter="finished";deskPlusPage=0');cabinet=run('deskPlusShelfResults(discoverBooks)')
assert.match(cabinet,/Read Book 1 by Writer/);assert.doesNotMatch(cabinet,/Read Book 0 by Writer/)
run('deskPlusReset(true)');assert.match(run('deskPlusShelfResults([])'),/Browse Discover/);assert.doesNotMatch(run('deskPlusShelfResults([])'),/desk-plus-page-arrow/)
console.log('Plus cabinets: independent entitlement, selected and room-matched themes, two-row pagination, reading status and empty shelf passed.')

context.studioBook=w=>w;context.studioLabel=s=>s
context.projects=Array.from({length:5},(_,i)=>({id:i+1,title:'Manuscript '+i,genre:'Fantasy',status:i?'draft':'published'}))
run('deskProjects=projects;deskProjectFilter="all";deskProjectQuery="";deskProjectPage=0;deskProjectsLoading=false')
assert.equal((run('deskProjectsHTML()').match(/class="desk-project-card/g)||[]).length,3)
assert.match(run('deskProjectsHTML()'),/Next projects/)
run('deskProjectPage=1');assert.equal((run('deskProjectsHTML()').match(/class="desk-project-card/g)||[]).length,2)
run('deskProjectQuery="Manuscript 4";deskProjectPage=0')
assert.match(run('deskProjectsHTML()'),/Manuscript 4/);assert.doesNotMatch(run('deskProjectsHTML()'),/Manuscript 0/)
run('deskProjectQuery="";deskProjectFilter="all";deskProjectPage=0')
assert.equal((run('deskProjectsHTML()').match(/class=desk-cabinet-row/g)||[]).length,1)
assert.doesNotMatch(run('deskProjectsHTML()'),/desk-manage-actions/)
run('deskManagingProjects=true')
assert.match(run('deskProjectsHTML()'),/Done/)
assert.match(run('deskProjectsHTML()'),/Recycle bin/)
assert.equal((run('deskProjectsHTML()').match(/class=desk-manage-delete/g)||[]).length,2)
assert.doesNotMatch(run('deskProjectsHTML()'),/Delete Manuscript 0/)
assert.match(run('deskProjectsHTML()'),/Open Manuscript 0/)
run('deskProjectPage=1')
assert.match(run('deskProjectsHTML()'),/Manuscript 4/)
assert.equal((run('deskProjectsHTML()').match(/class=desk-manage-delete/g)||[]).length,2)
run('deskCabinetTrash={loading:false,error:"",items:[]}')
assert.match(run('deskProjectsHTML()'),/Your recycle bin is empty/)
assert.doesNotMatch(run('deskProjectsHTML()'),/desk-project-card/)
run('deskCabinetTrash=null;deskManagingProjects=false')
assert.match(run('deskAuthorButton()'),/Author activity/)
console.log('Studio cabinet: pagination and search passed.')
