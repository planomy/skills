import assert from 'node:assert/strict'
import {checkProgressContinuity} from '../backend/progress-guard.mjs'
const time=Date.parse('2026-12-22T00:00:00Z')
const entry={id:1000000,time,ok:false,p:0}
const p={answers:[0,1],tries:[1,2],locked:[true,true],order:[0,1]}
const round={count:1,recent:[{correct:4,total:10}],history:[{number:1,correct:4,total:10}]}
const state={levels:{0:{log:[entry],miss:[],run:null,rounds:{0:round},paragraphs:{0:p}}},practiceBand:0}
const clone=()=>JSON.parse(JSON.stringify(state))
const run=(next,old=state,opts={})=>checkProgressContinuity(next,old,{at:time,registeredBand:0,...opts})
const rejects=next=>assert.throws(()=>run(next),e=>e.code==='progress_integrity')
let next=clone();next.levels[0].log[0].p=5;next.levels[0].log[0].completed=true;next.levels[0].log.push({id:1000001,time:time+1,ok:true,p:10});run(next)
next=clone();next.levels[1]={log:[],miss:[],rounds:{},run:null};next.practiceBand=1;run(next)
next=clone();next.levels[0].rounds[0].history[0].correct=8;run(next)
next=clone();next.levels[0].log=[];rejects(next)
next=clone();next.levels[0].log[0].ok=true;rejects(next)
next=clone();next.levels[0].log[0].time++;rejects(next)
next=clone();next.levels[0].log[0].p=10;rejects(next)
next=clone();next.levels[0].log.push({id:1000350,time,ok:true,p:10});rejects(next)
next=clone();next.levels[0].log.push({id:999999999,time,ok:true,p:10});rejects(next)
next=clone();next.levels[0].log.push({id:2000130,time,ok:true,p:10});run(next)
next=clone();next.levels[0].log.push({id:2000220,time,ok:true,p:10});rejects(next)
next=clone();next.levels[0].log.push({id:2000350,time,ok:true,p:10});rejects(next)
next=clone();next.levels[0].log.push({id:1000001,time,ok:true,p:5});rejects(next)
next=clone();delete next.levels[0].paragraphs;rejects(next)
next=clone();next.levels[0].paragraphs[0].tries[0]=0;rejects(next)
next=clone();next.levels[0].paragraphs[0].locked[0]=false;rejects(next)
next=clone();delete next.levels[0].rounds[0];rejects(next)
next=clone();next.levels[0].rounds[0].history[0].correct=2;rejects(next)
next=clone();next.levels[0].rounds[0].history=[];rejects(next)
next=clone();delete next.levels[0];rejects(next)
run(clone(),state.levels[0])
console.log('Progress integrity: answer history, legitimate retry, year-level changes, paragraph locks, round history and legacy migration passed')
