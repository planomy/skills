import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {challengeActivity} from '../backend/community.mjs'
const boundary=Date.parse('2026-12-27T07:00:00Z')
const source=fs.readFileSync('backend/server.mjs','utf8')
let at=boundary+5000
const ctx=vm.createContext({now:()=>at,check:(ok)=>assert(ok),validNumber:Number.isSafeInteger})
vm.runInContext(source.slice(source.indexOf('function validateLevel('),source.indexOf('function validateState(')),ctx)
const old={log:[{id:1000000,ok:false,p:0,time:boundary-1000}],miss:[],rounds:{}}
ctx.old=old;ctx.next={...old,log:[{...old.log[0],p:5,completed:true,completedAt:boundary-1000}]}
const first=vm.runInContext('validateLevel(next,0,old)',ctx)
assert.equal(first.log[0].completedAt,at)
assert.equal(first.log[0].time,old.log[0].time)
assert.deepEqual(challengeActivity(first.log,[],at),[{start:boundary,rounds:1,paragraphs:0}])
ctx.first=first
at+=600000
assert.equal(vm.runInContext('validateLevel(next,0,first)',ctx).log[0].completedAt,boundary+5000)
assert.equal(vm.runInContext('validateLevel(next,0,next)',ctx).log[0].completedAt,boundary-1000)
ctx.legacy={...old,log:[{...old.log[0],completed:true}]}
assert.equal(vm.runInContext('validateLevel(next,0,legacy)',ctx).log[0].completedAt,boundary-1000)
console.log('Completion dates: server timestamp, Sunday rollover, immutable completion and legacy compatibility passed.')
