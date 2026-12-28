import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createRosterSync} from '../backend/roster-sync.mjs'
const html=readFrontendSource('index.html','utf8')
const ctx=vm.createContext({})
vm.runInContext(html.slice(html.indexOf('function mergeRosterDelta('),html.indexOf('async function refreshRoster()')),ctx)
const serial=v=>JSON.parse(JSON.stringify(v))
const merge=(rows,response,base)=>serial(ctx.mergeRosterDelta(rows,response.rosterDelta,base))
const sync=createRosterSync(),groups=[{id:1,name:'TV1',students:1,code:'owner-code'}],waiting={at:1,menu:{8:0}}
const row=(uid,id,name,classId=0)=>({id,uid,name,username:'test'+uid,classId,band:1,verified:1,emailConfirmed:true,paused:0,online:true,activity:{screen:'play',done:1,total:10,at:123},challengeDays:[2],writerOfWeekCount:0,publicationDays:[],pendingPublications:0,lastDay:0,rounds:[{day:0,skill:1,band:1,set:1,n:1,correct:1,minutes:0,points:10,completedCount:0}],paragraphs:[]})
const before=[row(10,0,'A'),row(20,1,'B',1),row(30,2,'C')]
const opts={scope:'owner',delta:true},base=sync.version(before,groups,opts.scope)
const idle=sync.update(before,groups,{...waiting,at:2},{...opts,known:base});assert.equal(idle.unchanged,true);assert.equal(idle.waiting.at,2)
const ping=before.map(r=>({...r,activity:{...r.activity,at:999}}));assert.equal(sync.update(ping,groups,waiting,{...opts,known:base}).unchanged,true)
const status=before.map(r=>r.uid===20?{...r,online:false,activity:null}:r)
const patch=sync.update(status,groups,waiting,{...opts,known:base})
assert.deepEqual(patch.rosterDelta.order,[10,20,30]);assert.equal(patch.rosterDelta.rows.length,0);assert.deepEqual(patch.rosterDelta.metadata.map(r=>r.uid),[20]);assert.equal(patch.rosterDelta.metadata[0].rounds,undefined)
assert.deepEqual(merge(before,patch,base),status)
assert.equal(ctx.mergeRosterDelta(before,patch.rosterDelta,'wrong-base'),null)
assert.equal(ctx.mergeRosterDelta(before,{...patch.rosterDelta,order:[10,20,40]},base),null)
assert.equal(ctx.mergeRosterDelta(before,{...patch.rosterDelta,order:[10,20,20]},base),null)
assert.equal(ctx.mergeRosterDelta(before,{...patch.rosterDelta,metadata:[{...patch.rosterDelta.metadata[0],rounds:[]}]},base),null)
assert.equal(before[1].online,true)
const progress=status.map(r=>r.uid===10?{...r,lastDay:1,rounds:[{...r.rounds[0],n:2}],paragraphs:[{band:1,events:[{day:1,completed:1}]}]}:r)
const saved=sync.update(progress,groups,waiting,{...opts,known:patch.rosterVersion})
assert.deepEqual(saved.rosterDelta.rows.map(r=>r.uid),[10]);assert.deepEqual(saved.rosterDelta.metadata,[])
assert.deepEqual(merge(status,saved,patch.rosterVersion),progress)
// Catch up across missed versions without requiring intermediate changes.
const skipped=sync.update(progress,groups,waiting,{...opts,known:base});assert.deepEqual(merge(before,skipped,base),progress)
// Stable UID, re-sorted positional IDs; added/removed students; assignment changes;
// updated group names, badges and owner/teacher scope.
const next=[{...progress[2],name:'AA',id:0,classId:1,verified:0,paused:1},row(40,1,'New'),{...progress[0],name:'Z',id:2}]
const newGroups=[{...groups[0],name:'TV3',students:1}]
const change=sync.update(next,newGroups,{at:3,menu:{8:2}},{...opts,known:saved.rosterVersion})
assert.deepEqual(change.rosterDelta.order,[30,40,10])
assert.deepEqual(change.rosterDelta.rows.map(r=>r.uid),[40])
assert.deepEqual(change.rosterDelta.metadata.map(r=>r.uid),[30,10])
assert.deepEqual(merge(progress,change,saved.rosterVersion),next)
assert.deepEqual(change.groups,newGroups);assert.equal(change.waiting.menu[8],2)
const groupOnly=sync.update(next,[{...newGroups[0],name:'Renamed'}],waiting,{...opts,known:change.rosterVersion})
assert.deepEqual(groupOnly.rosterDelta.rows,[]);assert.deepEqual(groupOnly.rosterDelta.metadata,[]);assert.deepEqual(merge(next,groupOnly,change.rosterVersion),next)
const legacy=sync.update(next,newGroups,waiting,{scope:'owner',known:base});assert.deepEqual(legacy.roster,next)
assert.deepEqual(sync.update(next,newGroups,waiting,{...opts,known:'missing'}).roster,next)
const teacherGroups=newGroups.map(({code,...g})=>g)
const crossScope=sync.update(next,teacherGroups,waiting,{scope:'teacher',delta:true,known:base});assert.deepEqual(crossScope.roster,next);assert(!crossScope.groups.some(g=>g.code));assert.notEqual(crossScope.rosterVersion,change.rosterVersion)
const limited=createRosterSync({maxSnapshots:1}),old=limited.version(before,groups,'owner')
limited.version(status,groups,'owner')
assert.deepEqual(limited.update(progress,groups,waiting,{...opts,known:old}).roster,progress)
assert.deepEqual(createRosterSync().update(progress,groups,waiting,{...opts,known:base}).roster,progress)
const noCache=createRosterSync({maxBytes:10})
const unremembered=noCache.version(before,groups,'owner')
assert.deepEqual(noCache.update(status,groups,waiting,{...opts,known:unremembered}).roster,status)
// Exercise actual refreshRoster control flow as well as the merge helper.
const browser=vm.createContext({live:{admin:true,rosterVersion:base,groups},mode:'admin',page:1,resultsTab:'skills',selected:null,document:{hidden:false},rosterBusy:false,groupBusy:false,rosterEpoch:0,roster:serial(before),allRounds:[],m:{querySelector:()=>null},teacherView:()=>{},searchRows:()=>{},request:async()=>patch})
vm.runInContext(html.slice(html.indexOf('function mergeRosterDelta('),html.indexOf('let adminWaitingBusy=')),browser)
await browser.refreshRoster()
assert.deepEqual(serial(browser.roster),status);assert.equal(browser.live.rosterVersion,patch.rosterVersion)
assert.equal(browser.allRounds.length,0) // no history rebuilding for metadata only
browser.request=async()=>saved
await browser.refreshRoster()
assert.deepEqual(serial(browser.roster),progress);assert.equal(browser.allRounds.length,3)
let resolveRequest
browser.request=()=>new Promise(resolve=>{resolveRequest=resolve})
const inFlight=browser.refreshRoster()
browser.rosterEpoch++;browser.live.rosterVersion=null
resolveRequest(change);await inFlight
assert.deepEqual(serial(browser.roster),progress);assert.equal(browser.live.rosterVersion,null)
browser.request=async()=>({...change,rosterDelta:{...change.rosterDelta,base:null,order:[999]}})
await browser.refreshRoster()
assert.equal(browser.live.rosterVersion,null);assert.deepEqual(serial(browser.roster),progress)
browser.request=async()=>({roster:next,groups:newGroups,rosterVersion:change.rosterVersion})
await browser.refreshRoster()
assert.deepEqual(serial(browser.roster),next);assert.equal(browser.live.rosterVersion,change.rosterVersion)
console.log('Incremental roster sync passed: presence-only, practice/paragraph history, skipped revisions, new/removed/reordered students, class changes, group-only changes, badges, invalid patches, role isolation, legacy clients and bounded-cache recovery.')
