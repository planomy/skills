const readFrontendSource=require('../backend/frontend-sources.cjs');
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto')
const progressDelta=require('../backend/progress-delta.js')
const html=readFrontendSource('index.html','utf8'),code=html.slice(html.indexOf('let saving=null,confirmedState='),html.indexOf('async function manage(data)'))
function storage(){const s={};return new Proxy(s,{get(t,k){if(k==='getItem')return key=>t[key]??null;if(k==='setItem')return(key,v)=>t[key]=String(v);if(k==='removeItem')return key=>delete t[key];return t[k]}})}
const session=storage(),local=storage(),state=n=>({levels:{0:{log:Array.from({length:n},(_,i)=>({id:i,ok:true,p:10})),miss:[],rounds:{},run:null}},practiceBand:0})
let serverRev=0,lastId=null,serverState=state(0),drop=false,requests=[],timers=new Map(),seq=0
function setup(){
 let current=serverState
 const live={uid:1,rev:serverRev,lastSaveId:lastId,state:serverState,progressDelta:1,grading:1},status={dataset:{},innerHTML:''}
 const ctx=vm.createContext({live,bandNumber:0,crypto:webcrypto,sessionStorage:session,localStorage:local,document:{getElementById:()=>status},window:{addEventListener(){}},progressState:()=>current,progressDelta,AbortController,console,setTimeout:(f,t)=>{const id=++seq;timers.set(id,{f,t});return id},clearTimeout:id=>timers.delete(id),fetch:async(url,config)=>{
 const b=JSON.parse(config.body);requests.push(b)
 if(b.saveId===lastId&&b.rev+1===serverRev)return {ok:true,json:async()=>({rev:serverRev})}
 if(b.rev!==serverRev)return {ok:false,status:409,json:async()=>({code:'save_conflict',error:'conflict'})}
 serverRev++;lastId=b.saveId;serverState=b.delta?progressDelta.apply(serverState,b.delta):b.state
 if(drop){drop=false;throw Error('response lost')}
 return {ok:true,json:async()=>({rev:serverRev})}
 }})
 vm.runInContext(code,ctx)
 const run=s=>vm.runInContext(s,ctx)
 const recovered=run('prepareDraft()');if(recovered)current=recovered
 run('initializeSaving()')
 return {run,set:n=>{current=state(n);run('recordScore({kind:"fixture",n:'+n+'})')},status}
}
async function settle(c){for(let i=0;i<20;i++){const p=c.run('saving');if(!p)break;await p}}
(async()=>{
 let c=setup();c.run('syncProgress()');assert.equal(requests.length,0)
 drop=true;c.set(1);c.run('syncProgress()');await settle(c)
 assert.equal(serverRev,1);assert.equal(c.run('dirtySave()'),true);assert.match(c.status.innerHTML,/retrying automatically/)
 const first=JSON.parse(JSON.stringify(requests[0]))
 assert(first.delta);assert(!first.state);assert.deepEqual(first.grade,[{kind:'fixture',n:1,band:0}])
 c.set(2);c.run('syncProgress()');assert.equal(requests.length,1)
 c.run('retrySaveNow()');await settle(c);assert.equal(requests.length,3);assert.deepEqual(requests[1],first);assert.equal(serverRev,2);assert.deepEqual(requests[2].grade,[{kind:'fixture',n:2,band:0}]);assert.equal(serverState.levels[0].log.length,2);assert.equal(c.run('dirtySave()'),false);assert.equal(Object.keys(local).length,0)
 // Simulate loss of response then a reload, with an additional local answer.
 drop=true;c.set(3);c.run('syncProgress()');await settle(c);c.set(4);c.run('syncProgress()')
 c=setup();assert.equal(c.run('latestState.includes("log")'),true);c.run('syncProgress()');await settle(c);assert.equal(serverRev,4);assert.deepEqual(requests.at(-1).grade,[{kind:'fixture',n:4,band:0}]);assert.equal(serverState.levels[0].log.length,4);assert.equal(c.run('gradeEvents.length'),0)
 // Another tab has saved first. Old tab must retain conflict rather than overwrite.
 serverRev++;serverState=state(5);lastId='different-session-save-id'
 c.set(6);c.run('syncProgress()');await settle(c);assert.equal(c.run('saveError'),'conflict')
 const reqCount=requests.length
 c=setup();assert.equal(c.run('saveError'),'conflict');c.run('syncProgress()');await settle(c);assert.equal(requests.length,reqCount);assert.equal(serverState.levels[0].log.length,5)
 c=setup();assert.equal(c.run('saveError'),'conflict');assert.equal(c.run('saveBaseRev'),4);assert.match(c.status.innerHTML,/^$|changed in another session/)
 // Home opened during a queued paragraph check must not request goals until
 // both saves have settled, even if the first save finishes after navigation.
 const community=readFrontendSource('backend/community.js','utf8')
 const loadCode=community.slice(community.indexOf('async function cwLoad(view)'),community.indexOf('const hubLibrary='))
 let finishFirst,finishLast,views=0
 const firstSave=new Promise(resolve=>finishFirst=resolve),lastSave=new Promise(resolve=>finishLast=resolve)
 const ctx=vm.createContext({live:{rev:0},cw:{seq:0,drafts:new Map()},saving:firstSave,mode:'hub',draw:()=>{},cwApi:async()=>{views++;return {progress:{total:150,current:{paragraphs:1}},tasks:[]}}})
 vm.runInContext(loadCode,ctx)
 const pending=vm.runInContext("cwLoad('hub')",ctx)
 assert.equal(views,0)
 ctx.saving=lastSave;ctx.live.rev=1;finishFirst()
 await Promise.resolve();assert.equal(views,0)
 ctx.saving=null;ctx.live.rev=2;finishLast()
 await pending;assert.equal(views,1);assert.equal(ctx.cw.data.progress.current.paragraphs,1)
 console.log('Home waits for the final queued save before reading weekly goals')
 console.log('Client: no redundant initial save, lost-response retry with same ID, queued latest progress, reload recovery, persistent conflict protection passed')
})().catch(e=>{console.error(e);process.exitCode=1})
