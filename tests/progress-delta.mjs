import assert from 'node:assert/strict'
import delta from '../backend/progress-delta.js'
import {checkProgressContinuity} from '../backend/progress-guard.mjs'
const at=Date.now()
const base={practiceBand:0,levels:{0:{log:Array.from({length:50000},(_,i)=>({id:1000000+i%350,time:at-50000+i,ok:i!==49999,p:i===49999?0:10,...(i%10===9&&i!==49999?{completed:true,completedAt:at}:{} )})),miss:[1000000+49999%350],run:null,rounds:{0:{count:5000,recent:Array.from({length:5},()=>({correct:9,total:10})),history:Array.from({length:5000},(_,i)=>({number:i+1,correct:9,total:10,ids:Array.from({length:10},(_,j)=>1000000+j)}))}}}}}
const next=structuredClone(base)
next.levels[0].log.at(-1).p=5
next.levels[0].log.at(-1).completed=true
next.levels[0].log.push({id:1000000,time:at,ok:true,p:10})
next.levels[0].miss=[]
next.levels[0].rounds[0].history[42].correct=10
next.levels[0].rounds[0].history.push({number:5001,correct:10,total:10})
next.levels[0].rounds[0].count++
next.levels[0].rounds[0].recent.shift();next.levels[0].rounds[0].recent.push({correct:10,total:10})
next.levels[1]={log:[],miss:[],rounds:{},run:null};next.practiceBand=1
const changes=delta.encode(base,next),size=Buffer.byteLength(JSON.stringify(changes)),full=Buffer.byteLength(JSON.stringify(next))
assert(full>3*1024*1024);assert(size<2048)
assert.deepEqual(delta.apply(base,changes),next)
checkProgressContinuity(delta.apply(base,changes),base,{registeredBand:0,at})
// The server may have added metadata that the client has not yet received.
const local=structuredClone(base);delete local.levels[0].log[9].completedAt
const localNext=structuredClone(local);localNext.levels[0].log.push({id:1000001,time:at,ok:true,p:10})
assert.equal(delta.apply(base,delta.encode(local,localNext)).levels[0].log[9].completedAt,at)
assert.equal(delta.encode({log:[]},next),null)
for(const ops of [[[['levels','__proto__','polluted'],true]],[[['levels','0','log','999999999'],{}]],[[['levels','0','log','0']]],[[['levels','5','log'],[]]]]){
 assert.throws(()=>delta.apply(base,{v:1,ops}),{code:'invalid_progress_delta'})
}
assert.equal({}.polluted,undefined)
const tampered=delta.apply(base,{v:1,ops:[[['levels','0','log','2','time'],at]]})
assert.throws(()=>checkProgressContinuity(tampered,base,{registeredBand:0,at}),{code:'progress_integrity'})
console.log('Progress delta: '+full.toLocaleString()+' byte history -> '+size+' byte update, retry points, round changes, new band, server metadata, invalid paths and history tampering passed')
