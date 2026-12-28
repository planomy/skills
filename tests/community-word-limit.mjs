import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createCommunity} from '../backend/community.mjs'
const ctx=vm.createContext({escapeStop:String,console,localStorage:{getItem:()=>null},live:{uid:1},mode:'challenge'})
vm.runInContext(readFrontendSource(new URL('../backend/community.js',import.meta.url),'utf8'),ctx)
const run=code=>vm.runInContext(code,ctx)
const words=n=>Array.from({length:n},(_,i)=>'word'+i).join(' ')
const spec={min:80,max:120,skills:[0]}
const meter=n=>JSON.parse(JSON.stringify(run('cwWordMeter('+JSON.stringify(words(n))+','+JSON.stringify(spec)+')')))
assert.equal(meter(0).label,'80 words to go');assert.equal(meter(79).label,'1 word to go');assert.equal(meter(79).tone,'red')
assert.equal(meter(80).tone,'green');assert.equal(meter(120).label,'Maximum reached ✓');assert.equal(meter(121).tone,'red')
const task={id:1,current:true,spec,work:{revision:1,body:words(119),marks:[{start:0,end:5,skill:0}]}}
run('cw.data={tasks:['+JSON.stringify(task)+']};cw.selected=1;cwSchedule=()=>{};cwRefreshEditor=()=>{};cwSelect=()=>{};')
const edit=next=>{
 ctx.el={value:next,setSelectionRange(a,b){this.selected=[a,b]}}
 run('cwInput(el)')
 return run('cwCurrentDraft().body')
}
assert.equal(edit(words(120)),words(120))
assert.equal(edit(words(121)),words(120));assert.equal(ctx.el.value,words(120));assert(/Maximum 120/.test(run('cwCurrentDraft().limitMessage')))
assert.equal(edit(words(120)+'suffix'),words(120)+'suffix')
assert.equal(edit(words(119)),words(119))
assert.equal(edit(words(130)),words(119));assert.equal(ctx.el.value,words(119))
assert.equal(edit(words(120)),words(120))
assert.deepEqual(JSON.parse(JSON.stringify(run('cwCurrentDraft().marks'))),[{start:0,end:5,skill:0}])
// Verify a client that bypasses the word meter cannot save or submit oversized writing.
const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE students(id INTEGER PRIMARY KEY,name TEXT,year INTEGER,created INTEGER,verified INTEGER,paused INTEGER)')
const start=Date.parse('2026-12-20T07:00:00Z'),now=start+86400000,u={id:1,year:3,created:start-86400000}
db.prepare('INSERT INTO students VALUES(1,?,3,?,1,0)').run('Test',u.created)
const app=createCommunity(db,{clock:()=>now,report:()=>({uid:1,rounds:[],paragraphs:[]}),cutover:start})
const term=app.adminAction({action:'term',label:'Test',start:'2026-12-20'}).terms[0]
const id=app.adminAction({action:'task',term:term.id,slot:0,revision:null,data:{title:'Test',genre:'Narrative',instructions:'Write',...spec,published:true}}).tasks[0].id
const write=(action,n,revision)=>app.studentAction({action,id,body:words(n),marks:[{start:0,end:5,skill:0}],revision},u)
assert.throws(()=>write('draft',121,0),/Maximum 120 words/)
assert.equal(write('draft',120,0).work.body,words(120))
assert.throws(()=>write('draft',121,1),/Maximum 120 words/)
assert.throws(()=>write('submit',121,1),/Maximum 120 words/)
// A legacy oversized draft is not destroyed and can be progressively shortened.
db.prepare('UPDATE challenge_work SET body=? WHERE challenge=? AND student=1').run(words(124),id)
assert.throws(()=>write('draft',125,1),/Maximum 120 words/)
assert.equal(write('draft',122,1).work.body,words(122))
assert.equal(write('submit',120,2).work.body,words(120))
console.log('Word limits passed: red/green countdown, max reached, excess typing/paste rejection, editing last word, marks preserved, server enforcement and legacy draft recovery.')
