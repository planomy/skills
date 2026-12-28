import readFrontendSource from '../backend/frontend-sources.cjs';
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createGradingBank,verifyPractice} from '../backend/grading.mjs'
const html=readFrontendSource('index.html','utf8'),sets=readFileSync('backend/sets.js','utf8'),set2=readFileSync('backend/set2.js','utf8')
const bank=createGradingBank(html,sets,set2)
const snip=(a,b)=>{const start=html.indexOf(a);assert(start>=0,a);const end=html.indexOf(b,start+a.length);assert(end>start,b);return html.slice(start,end)}
const counts=JSON.parse(html.includes('const paragraphCounts=')?snip('const paragraphCounts=','\n').split('=')[1]:readFileSync('backend/server.mjs','utf8').match(/const paragraphCounts=(\[.*\])\n/)[1])
const ctx=vm.createContext({console,Date,Math,live:{grading:1},document:{getElementById:()=>null,querySelector:()=>null},m:{querySelector:()=>null},confirm:()=>true,draw:()=>{},focusScreen:()=>{},replaceStopRow:()=>{},activePractice:()=>false})
vm.runInContext(sets+'\n'+set2+'\n'+snip('const stopWords=','function practiceInstructions')+'\n'+snip('const bank=`','const emptyLevel=')+'\n'+snip('const legacySkillNames=','const packs=')+`
 const packs=[],baseCount=bank.length,group=i=>i<baseCount?i:(legacySkillNames[packs[i-baseCount]?.skill]??-1);
 const pair=answerPair,skill=id=>bank[topic(id)],mix=a=>a.slice();
 let bandNumber=0,levels={},d={log:[],miss:[],run:null,rounds:{}},gradeEvents=[],ids=[],activeIds=[];
 function recordScore(e){gradeEvents.push({...e,band:bandNumber})}
 `+snip('function stopTargets','function stopWordRow')+snip('function noteStopMistake','function practiceRow')+snip('function start(i, replay','function focusScreen')+snip('function roundPercent','function tileStats')+snip('function answer(j,k,evidence','const dashboardGroups'),ctx)
const run=s=>vm.runInContext(s,ctx),snapshot=()=>JSON.parse(run('JSON.stringify({practiceBand:bandNumber,levels})')),events=()=>JSON.parse(run('JSON.stringify(gradeEvents)'))
const verify=(n,p,e)=>verifyPractice(n,p,e,{bank,registeredBand:0,paragraphCounts:counts})
function newBand(b){run(`bandNumber=${b};d=levels[bandNumber]={log:[],miss:[],run:null,rounds:{}};ids=Array.from({length:350},(_,i)=>1000000+350*bandNumber+i);gradeEvents=[]`)}
function form(text){ctx.answerText=text;return '({elements:{response:{value:answerText,focus(){}}},querySelector(){return {}}})'}
function play(j,incorrect){
 const q=JSON.parse(run(`JSON.stringify(itemFor(d.run.rows[${j}].id))`))
 if(q.stopActivity){
  if(incorrect){
   const non=run(`stopParts(itemFor(d.run.rows[${j}].id).prompt).findIndex(p=>isWord(p)&&!isStopWord(p))`)
   if(non>=0)run(`pickStopWord(${j},${non})`)
  }
  run(`for(const i of stopTargets(itemFor(d.run.rows[${j}].id)))pickStopWord(${j},i)`)
  if(incorrect)run(`checkStopCopy(${j},${form("Not the model.")})`)
  run(`checkStopCopy(${j},${form(q.answer)})`)
 }else if(q.typedChoice||q.allValid||!q.wrong){
  if(incorrect&&!q.allValid)run(`checkWord(${j},${form(q.typedChoice?q.wrong[0]:"not the answer")})`)
  run(`checkWord(${j},${form(q.allValid?Object.keys(q.feedback).at(-1):q.also?.at(-1)||q.answer)})`)
 }else{
  if(incorrect&&q.wrong.length)run(`answer(${j},d.run.rows[${j}].opts.indexOf(itemFor(d.run.rows[${j}].id).wrong[0]))`)
  run(`answer(${j},d.run.rows[${j}].opts.indexOf(itemFor(d.run.rows[${j}].id).answer))`)
 }
 assert.equal(run(`d.run.rows[${j}].done`),true)
}
let checked=0
for(let b=0;b<5;b++){
 const before=snapshot();newBand(b);let prior=before
 for(const set of [1,2])for(let skill=0;skill<35;skill++){
  run(`start(${skill},null,null,${set})`)
  for(let j=0;j<10;j++)play(j,j===0)
  const next=snapshot(),grade=events()
  verify(next,prior,grade)
  // Independently reject a fabricated increase to the derived round result.
  const forged=structuredClone(next),r=forged.levels[b].rounds[skill].history.at(-1)
  if(r.correct<r.total){r.correct=r.total;assert.throws(()=>verify(forged,prior,grade),{code:'score_integrity'})}
  checked+=10;prior=next;run('gradeEvents=[]')
 }
 const last=snapshot();run('start(22,null,null,2)');let prev=last
 // Check individual Stop Words saves, including stage-one selections.
 const flush=()=>{const next=snapshot();verify(next,prev,events());prev=next;run('gradeEvents=[]')}
 flush()
 for(const i of run('stopTargets(itemFor(d.run.rows[0].id))')){run(`pickStopWord(0,${i})`);flush()}
 run(`checkStopCopy(0,${form(bank.question(b,2000000+b*350+220).answer)})`);flush()
}
assert.equal(checked,3500)
// Verify an actual improved round with the same questions and no extra round credit.
newBand(0)
const retryBase=snapshot()
run('start(0,null,null,2)')
for(let j=0;j<10;j++)play(j,j<3)
const retryPrior=snapshot()
verify(retryPrior,retryBase,events())
run('gradeEvents=[]; start(0,d.rounds[0].history[0].ids,1)')
for(let j=0;j<10;j++)play(j,false)
const retryNext=snapshot()
verify(retryNext,retryPrior,events())
assert.equal(retryNext.levels[0].rounds[0].count,1)
assert.deepEqual(retryNext.levels[0].run.retryOutcome,{before:70,after:100})

// Independently replay a paragraph with a wrong first check, then a correction.
const previous={practiceBand:0,levels:{0:{log:[],miss:[],rounds:{},run:null}}}
const next=structuredClone(previous);next.levels[0].paragraphs={0:{answers:[0,1,2,3,4,5],tries:[1,1,1,1,2,2],locked:Array(6).fill(true),order:[5,4,3,2,1,0],checkCount:2}}
const checks=[{kind:'paragraph',band:0,key:0,answers:[0,1,2,3,5,4]},{kind:'paragraph',band:0,key:0,answers:[0,1,2,3,4,5]}]
verify(next,previous,checks)
const cheated=structuredClone(next);cheated.levels[0].paragraphs[0].tries=[1,1,1,1,1,1]
assert.throws(()=>verify(cheated,previous,checks),{code:'score_integrity'})
assert.throws(()=>verify(next,previous,[]),{code:'score_integrity'})
const fake=structuredClone(previous);fake.levels[0].log.push({id:1000010,ok:true,p:10,time:Date.now()})
assert.throws(()=>verify(fake,previous,[]),{code:'score_integrity'})
console.log('Server scoring replay matches browser scoring across all 3,500 Set 1/2 questions and five bands, typed alternatives, retries, stop stages, round history and paragraph checks. Fabricated scores rejected.')
