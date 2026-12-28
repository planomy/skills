const readFrontendSource=require('../backend/frontend-sources.cjs');
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const source=readFrontendSource('backend/community.js','utf8')
const context=vm.createContext({live:{uid:1},cw:{drafts:new Map(),selected:0},clearTimeout(){},cwRefreshEditor(){},alert(){},confirm:()=>false})
const storage=new Map()
context.localStorage={setItem(k,v){storage.set(k,v)},getItem(k){return storage.get(k)||null},removeItem(k){storage.delete(k)}}
const save=source.slice(source.indexOf('async function cwSave(d)'),source.indexOf('async function cwSaveNow'))
vm.runInContext(source.slice(source.indexOf('function cwKey('),source.indexOf('function cwGetDraft('))+save,context)
const run=s=>vm.runInContext(s,context)
;(async()=>{
 context.d={id:1,dirty:true,body:'Synthetic writing',marks:[],revision:0,status:'Saving draft…'}
 context.cw.drafts.set(1,context.d)
 context.cwApi=async()=>{throw Error('Network unavailable')}
 assert.equal(await run('cwSave(d)'),false)
 assert.match(context.d.status,/Local copy retained/)
 assert.equal(context.d.localSaved,true)
 assert.equal(JSON.parse(storage.get('skillsChallenge:1:1')).body,'Synthetic writing')
 context.localStorage.setItem=()=>{throw Error('Quota')}
 context.d.body='Unsaved additional sentence'
 assert.equal(await run('cwSave(d)'),false)
 assert.equal(context.d.localSaved,false)
 assert.match(context.d.status,/NOT SAVED/)
 assert.doesNotMatch(context.d.status,/Local copy retained/)
 assert.equal(await run('cwCanLeave()'),false)
 context.cwApi=async()=>({work:{revision:1}})
 assert.equal(await run('cwCanLeave()'),true)
 assert.equal(context.d.dirty,false)
 assert.equal(context.d.localSaved,false)
 assert.equal(context.d.revision,1)
 assert.equal(storage.size,0)
 console.log('Challenge recovery: confirmed local writes, storage failure, truthful status, navigation protection and retry passed.')
})().catch(e=>{console.error(e);process.exitCode=1})
