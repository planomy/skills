// Replay the actual submitted practice actions against the server's own copy of
// the unchanged question bank. Historical results are never retroactively graded.
import {runInNewContext} from 'node:vm'
import {isDeepStrictEqual} from 'node:util'
const requireGrade=(ok,message='Practice results could not be verified. Your previous progress is safe.')=>{
 if(!ok)throw Object.assign(Error(message),{status:400,code:'score_integrity'})
}
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const emptyLevel=()=>({log:[],miss:[],run:null,rounds:{}})
const cleanAnswer=s=>s.trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'").toLowerCase()
const cleanCopy=s=>s.trim().replace(/\s+/g,' ').replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
const topic=id=>id>=1000000?Math.floor((id-(id>=2000000?2000000:1000000))%350/10):Math.floor(id/5)
const history=r=>Array.isArray(r?.history)?r.history:(r?.recent||[]).map((v,j)=>({number:r.count-r.recent.length+j+1,correct:v.correct??v,total:v.total??5}))
const pct=r=>Math.round(100*r.correct/r.total)
const same=(a,b)=>isDeepStrictEqual(a,b)
function extract(html,begin,end){
 const a=html.indexOf(begin),b=html.indexOf(end,a+begin.length)
 if(a<0||b<0)throw Error('Missing grading bank source: '+begin)
 return html.slice(a,b)
}
export function createGradingBank(html,sets,set2){
 // These are trusted application sources, not student inputs. Extract only
 // the pure bank declarations also used by the browser, including Stop Words.
 const stop=extract(html,'const stopWords=','const courses=')
 const legacy=extract(html,'const bank=`','const emptyLevel=')
 const aliases=extract(html,'const legacySkillNames=','const packs=')
 const bank=JSON.parse(runInNewContext(sets+'\n'+set2+'\n'+stop+'\n'+legacy+'\n'+aliases+`
  const first=Array.from({length:5},(_,i)=>{const s=practiceBank(i);s[22]=stopWordSet(i);return s})
  const second=first.map((s,i)=>practiceSet2(i,s))
  JSON.stringify({first,second,legacy:bank,aliases:legacySkillNames,stop:Array.from(stopWords)})
 `,{}, {timeout:5000}))
 const stops=new Set(bank.stop)
 function group(i,packs){return i<bank.legacy.length?i:(bank.aliases[packs[i-bank.legacy.length]?.skill]??bank.legacy.findIndex(s=>s.name===packs[i-bank.legacy.length]?.skill))}
 function question(band,id,packs=[]){
  if(!integer(id,0,2001749))return null
  if(id>=1000000){
   const offset=id>=2000000?2000000:1000000,which=id-offset
   if(Math.floor(which/350)!==band)return null
   const q=(offset===2000000?bank.second:bank.first)[band]?.[topic(id)]?.items[id%10]
   return q?{...q,modern:true}:null
  }
  const i=topic(id),row=id%5
  if(i<bank.legacy.length){
   const pair=bank.legacy[i]?.a[row]
   if(!pair)return null
   const [prompt,answer,...wrong]=pair
   const alternatives=wrong.length===2?wrong:[...new Set(bank.legacy[i].a.map(a=>a[1]))].filter(x=>x!==answer)
   return {prompt,answer,wrong:alternatives,optionCount:1+Math.min(2,alternatives.length)}
  }
  const q=band===1?packs[i-bank.legacy.length]?.items[row]:null
  return q?{prompt:q.prompt,answer:q.answer,wrong:q.options.filter(x=>x!==q.answer),optionCount:q.options.length}:null
 }
 const parts=text=>text.match(/\p{L}+(?:[’'-]\p{L}+)*|[^\p{L}]+/gu)||[]
 const stopTargets=q=>parts(q.prompt).map((p,i)=>stops.has(p.toLowerCase())?i:-1).filter(i=>i>=0)
 return {question,group,parts,stops,stopTargets,baseCount:bank.legacy.length}
}
function logView(x){return {id:x.id,time:x.time,ok:x.ok,p:x.p,completed:x.completed===true}}
function runView(run){
 if(!run)return null
 return {i:run.i,retry:run.retry,counted:!!run.counted,retryOutcome:run.retryOutcome,rows:run.rows.map(r=>({id:r.id,opts:r.opts,tried:r.tried,done:!!r.done,stopPicked:r.stopPicked||[],stopWrong:r.stopWrong||[],selected:r.selected}))}
}
function paragraphView(r,n){return {tries:r?.tries||Array(n).fill(0),locked:r?.locked||Array(n).fill(false),checkCount:r?.checkCount||0}}
function levels(s,band){return s?.levels||(!s?{}:{[band]:s})}
export function verifyPractice(next,previous,events,{bank,registeredBand,paragraphCounts,packs=[],at=Date.now()}){
 requireGrade(Array.isArray(events)&&events.length<=20000,'Reload Scribblab before saving practice.')
 const original=levels(previous,registeredBand),requested=levels(next,registeredBand),replay=structuredClone(original)
 const levelFor=b=>replay[b]??=emptyLevel()
 function rowFor(l,e){
  requireGrade(l.run&&Array.isArray(l.run.rows)&&integer(e.j,0,l.run.rows.length-1))
  const r=l.run.rows[e.j],q=bank.question(e.band,r.id,packs)
  requireGrade(q&&!r.done)
  return [r,q]
 }
 function completeRound(l){
  const run=l.run
  if(run.counted||run.i<0||![5,10].includes(run.rows.length)||!run.rows.every(r=>r.done))return
  const key=bank.group(run.i,packs)
  requireGrade(integer(key,0,34))
  const item=l.rounds[key]??={count:0,recent:[]}
  requireGrade(l.log.length>0)
  l.log.at(-1).completed=true
  const h=history(item).slice(),result={correct:run.rows.filter(r=>!r.tried.length).length,total:run.rows.length,i:run.i,ids:run.rows.map(r=>r.id)}
  const index=Number.isInteger(run.retry)?h.findIndex(x=>x.number===run.retry):-1
  if(index>=0){
   const old=h[index],before=pct(old),after=pct(result)
   if(after>before)h[index]={...result,number:old.number}
   run.retryOutcome={before,after}
  }else{item.count++;h.push({...result,number:item.count})}
  item.history=h;item.recent=h.slice(-5).map(({correct,total})=>({correct,total}));run.counted=true
 }
 function attempt(l,r,ok,k,time){
  requireGrade(!r.done&&!r.tried?.includes(k)&&integer(time,1,at+24*3600000))
  if(!r.tried){
   l.log.push({id:r.id,ok,p:ok?10:0,time});l.miss=l.miss.filter(x=>x!==r.id)
   if(!ok)l.miss.push(r.id)
   r.tried=[]
  }
  if(ok){
   r.done=true
   if(r.tried.length===1){const entry=l.log.findLast(x=>x.id===r.id);requireGrade(entry&&!entry.ok&&entry.p===0);entry.p=5}
  }else r.tried.push(k)
  completeRound(l)
 }
 function start(l,e){
  const run=e.run,rows=run?.rows
  requireGrade(plain(run)&&integer(run.i,-2,bank.baseCount+packs.length-1)&&Array.isArray(rows)&&integer(rows.length,1,10)&&new Set(rows.map(r=>r?.id)).size===rows.length)
  const skill=bank.group(run.i,packs)
  if(run.i>=0){
   requireGrade(integer(skill,0,34)&&[5,10].includes(rows.length))
   let exact=null
   if(run.retry!==undefined){
    const retry=history(l.rounds[skill]).find(r=>r.number===run.retry)
    requireGrade(retry&&pct(retry)<90)
    if(integer(retry.i,0,bank.baseCount+packs.length-1)&&bank.group(retry.i,packs)===skill&&Array.isArray(retry.ids)&&[5,10].includes(retry.ids.length)&&retry.ids.every(id=>bank.question(e.band,id,packs)&&bank.group(topic(id),packs)===skill))exact=retry.ids
   }
   if(!exact){
    if(run.i>=bank.baseCount)exact=Array.from({length:5},(_,j)=>run.i*5+j)
    else{
     const offset=rows[0]?.id>=2000000?2000000:1000000
     exact=Array.from({length:10},(_,j)=>offset+e.band*350+run.i*10+j)
    }
   }
   requireGrade(rows.length===exact.length&&rows.every(r=>exact.includes(r?.id)))
  }else requireGrade(run.retry===undefined)
  const newRows=rows.map(r=>{
   const q=bank.question(e.band,r?.id,packs)
   requireGrade(q&&Array.isArray(r.opts)&&r.opts.every(o=>typeof o==='string')&&new Set(r.opts).size===r.opts.length)
   if(run.i>=0)requireGrade(bank.group(topic(r.id),packs)===skill)
   const allowed=[q.answer,...(q.wrong||[])],count=q.modern?allowed.length:q.optionCount
   requireGrade(r.opts.length===count&&r.opts.includes(q.answer)&&r.opts.every(o=>allowed.includes(o)))
   return {id:r.id,opts:r.opts.slice()}
  })
  l.run={i:run.i,...(run.retry===undefined?{}:{retry:run.retry}),rows:newRows}
 }
 for(const e of events){
  requireGrade(plain(e)&&integer(e.band,0,4))
  const l=levelFor(e.band);l.rounds??={};l.miss??=[]
  switch(e.kind){
   case 'start':start(l,e);break
   case 'clear-run':l.run=null;break
   case 'choice':{
    const [r,q]=rowFor(l,e)
    requireGrade(!q.stopActivity&&!q.typedChoice&&!q.allValid&&(!q.modern||Array.isArray(q.wrong))&&integer(e.k,0,r.opts.length-1))
    const word=r.opts[e.k],ok=q.allValid?Object.hasOwn(q.feedback,word):word===q.answer
    if(ok&&q.allValid)r.selected=word
    attempt(l,r,ok,e.k,e.time);break
   }
   case 'typed':{
    const [r,q]=rowFor(l,e)
    requireGrade(q.modern&&!q.stopActivity&&typeof e.text==='string'&&e.text.length<=900&&cleanAnswer(e.text))
    const text=cleanAnswer(e.text)
    let k,ok
    if(q.typedChoice){
     k=r.opts.findIndex(w=>cleanAnswer(w)===text);requireGrade(k>=0);ok=r.opts[k]===q.answer
    }else if(q.allValid){
     const selected=Object.keys(q.feedback).find(w=>cleanAnswer(w)===text);requireGrade(selected)
     r.opts=Object.keys(q.feedback);k=r.opts.indexOf(selected);r.selected=selected;ok=true
    }else{
     requireGrade(Array.isArray(q.also)&&!q.wrong)
     ok=[q.answer,...q.also].some(a=>cleanAnswer(a)===text);k=ok?0:1+(r.tried?.length||0)
    }
    attempt(l,r,ok,k,e.time);break
   }
   case 'stop-pick':{
    const [r,q]=rowFor(l,e);requireGrade(q.stopActivity)
    const parts=bank.parts(q.prompt),targets=bank.stopTargets(q),part=parts[e.index]
    r.stopPicked??=[];r.stopWrong??=[]
    requireGrade(integer(e.index,0,parts.length-1)&&/^\p{L}/u.test(part)&&!targets.every(i=>r.stopPicked.includes(i))&&!r.stopPicked.includes(e.index)&&!r.stopWrong.includes(e.index))
    if(targets.includes(e.index))r.stopPicked.push(e.index)
    else{r.stopWrong.push(e.index);attempt(l,r,false,1+(r.tried?.length||0),e.time)}
    break
   }
   case 'stop-copy':{
    const [r,q]=rowFor(l,e)
    requireGrade(q.stopActivity&&bank.stopTargets(q).every(i=>r.stopPicked?.includes(i))&&typeof e.text==='string'&&e.text.length<=900)
    const ok=cleanCopy(e.text)===cleanCopy(q.answer)
    attempt(l,r,ok,ok?0:1+(r.tried?.length||0),e.time);break
   }
   case 'paragraph':{
    const n=paragraphCounts[e.band]?.[e.key],a=e.answers
    requireGrade(integer(e.key,0,paragraphCounts[e.band].length-1)&&integer(n,1,100)&&Array.isArray(a)&&a.length===n&&new Set(a).size===n&&a.every(x=>integer(x,0,n-1)))
    l.paragraphs??={};const r=l.paragraphs[e.key]??={tries:Array(n).fill(0),locked:Array(n).fill(false),checkCount:0}
    requireGrade(!r.locked.every(Boolean)&&r.locked.every((locked,i)=>!locked||a[i]===i))
    r.checkCount=(r.checkCount||0)+1
    for(let i=0;i<n;i++)if(!r.locked[i]){r.tries[i]=Math.min(3,r.tries[i]+1);if(a[i]===i)r.locked[i]=true}
    break
   }
   default:requireGrade(false)
  }
 }
 // Match all scored fields, even when a save contains no scoring actions.
 // Unchecked paragraph layouts and stop-word draft text are UI-only state.
 for(const b of new Set([...Object.keys(replay),...Object.keys(requested)])){
  const a=replay[b]||emptyLevel(),n=requested[b]||emptyLevel()
  requireGrade(Array.isArray(n.log)&&a.log.length===n.log.length&&a.log.every((r,i)=>same(logView(r),logView(n.log[i]))))
  requireGrade(same(a.miss||[],n.miss||[])&&same(a.rounds||{},n.rounds||{})&&same(runView(a.run),runView(n.run)))
  for(const k of new Set([...Object.keys(a.paragraphs||{}),...Object.keys(n.paragraphs||{})])){
   const size=paragraphCounts[b]?.[k];requireGrade(integer(size,1,100))
   requireGrade(same(paragraphView(a.paragraphs?.[k],size),paragraphView(n.paragraphs?.[k],size)))
  }
 }
}
