const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const saved=new Map()
const storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)}
const body={dataset:{},classList:{add(){},remove(){},toggle(){},contains(){return false}}}
const context=vm.createContext({live:{uid:1,admin:false},location:{search:'?desk=1'},URLSearchParams,sessionStorage:storage,localStorage:storage,document:{body,addEventListener(){},getElementById(){return null},querySelector(){return null}},levels:{0:{rounds:{0:{count:4},1:{count:5}},paragraphs:{a:{locked:[true,true]},b:{locked:[true,false]}}},1:{rounds:{0:{count:1}},paragraphs:{a:{locked:[true]},b:{locked:[true,true]},c:{locked:[false,true]},d:{locked:[true]}}}}})
vm.runInContext(fs.readFileSync('backend/desk.js','utf8'),context)
const run=s=>vm.runInContext(s,context)
assert.equal(run('deskEnabled()'),true)
assert.deepEqual(Array.from(run('deskProgress()')),[0,10,4])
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
menus[0].events.pointerenter({pointerType:'mouse'})
assert.equal(menus[0].open,true)
menus[1].events.pointerenter({pointerType:'mouse'})
assert.equal(menus[0].open,false)
assert.equal(menus[1].open,true)
menus[1].events.pointerleave({pointerType:'mouse'})
assert.equal(menus[1].open,false)
menus[2].events.pointerenter({pointerType:'touch'})
assert.equal(menus[2].open,false)
console.log('Desk navigation opens and closes on mouse hover without changing touch disclosure.')
