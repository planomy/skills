import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
const calls=[]
const ctx=vm.createContext({page:7,live:{admin:true},teacherView(){},alert:msg=>{throw Error(msg)},escapeStop:String,btn:(label,action)=>label+' '+action,console})
ctx.request=async(path,b)=>{assert.equal(path,'community');calls.push(b);return b.action==='admin'?ctx.info:ctx.review}
vm.runInContext(fs.readFileSync(new URL('../backend/community.js',import.meta.url),'utf8'),ctx)
const current={id:1,release:10,close:30,data:{published:true},submissions:0},past={id:2,release:0,close:10,data:{published:true},submissions:3},future={id:3,release:30,close:50,data:{published:true},submissions:0},draft={id:4,release:12,close:30,data:{published:false},submissions:1}
const run=code=>vm.runInContext(code,ctx)
const target=(at,tasks)=>run('cwHubReviewTarget('+JSON.stringify({at,tasks})+')')?.id
assert.equal(target(20,[past,current,future,draft]),1);assert.equal(target(40,[past,current]),2);assert.equal(target(40,[current]),1);assert.equal(target(5,[future,draft]),undefined)
ctx.info={at:20,tasks:[past,current,future,draft],terms:[],posts:[]};ctx.review={challenge:{id:1,data:{title:'Current'}},rows:[]}
await run('cwHubReview()');assert.equal(run('cw.review.challenge.id'),1);assert.equal(calls[1].action,'submissions');assert.equal(calls[1].id,1);assert(run('cwAdminHub()').includes('Current · 0 submissions'));assert(run('cwAdminHub()').includes('← Hub'))
run('cwCloseReview()');assert(run('cwAdminHub()').includes('cwHubReview()'))
ctx.info={at:5,tasks:[future],terms:[],posts:[]};await run('cwHubReview()');assert(run('cwAdminHub()').includes('No submissions yet'));run('cwBackToHub()');assert(!run('cwAdminHub()').includes('Published challenges will be available here'))
console.log('Direct Hub review: current priority, past fallback, no challenge state, direct request and back navigation passed.')
