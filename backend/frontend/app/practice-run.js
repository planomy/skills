const emptyLevel=()=>({log:[],miss:[],run:null,rounds:{}})
let savedState = emptyLevel()
let local = true
try {
  const savedProgress = live ? null : localStorage.getItem('lab56v5') ?? localStorage.getItem('lab56')
  if (savedProgress) savedState = JSON.parse(savedProgress) ?? savedState
} catch {
  local = false
}
if(live?.state)savedState=live.state
if(live&&!live.admin)savedState=prepareDraft()??savedState
const validBand=n=>Number.isInteger(n)&&n>=0&&n<5
const levels=savedState.levels??{[registeredBand]:{log:savedState.log??[],miss:savedState.miss??[],run:savedState.run??null,rounds:savedState.rounds??{},...(savedState.paragraphs?{paragraphs:savedState.paragraphs}:{})}}
bandNumber=validBand(savedState.practiceBand)?savedState.practiceBand:registeredBand
let d=levels[bandNumber]??=emptyLevel()
const progressState=()=>({levels,practiceBand:bandNumber})
const allLog=()=>Object.values(levels).flatMap(level=>level.log)
const saveLocal=()=>localStorage.setItem('lab56v5',JSON.stringify({...progressState(),packs}))
let m=document.querySelector('main'),mode='home',stats=a=>[a.length,a.length?Math.round(100*a.filter(x=>x.ok).length/a.length)+'%':'–',a.reduce((s,x)=>s+x.p,0)],mix=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),ids=bank.flatMap((_,i)=>[0,1,2,3,4].map(j=>i*5+j)),skill=id=>bank[topic(id)],pair=answerPair,btn=(t,f,c='')=>'<button class="'+c+'" onclick="'+f+'">'+t+'</button>'
const tips=`Replace the whole phrase. Keep the speed, direction and manner of movement. A kite flew round and round → A kite circled.
Find a property you can picture. A brittle twig snaps easily.
Picture the colour first. Scarlet is a vivid shade of red.
Choose one word that carries the extra strength of very. Very cold → freezing.
Swap the words and check the meaning stays the same. A swift reply is a quick reply.
Imagine how you would notice the detail. A scent reaches your nose. A crunch reaches your ears.
Read past the gap. A clue like ocean helps you choose sea instead of see.
Count four actions by the same character. Grabbing her bag, Ella ran, stumbled and fell.
Build three groups that describe the same thing. With its tall mast, white sails and narrow hull, the boat looked fast.
Use who for a person, which for a thing and where for a place something happens. The hall, where we practise, is empty.
Add a phrase that explains why, how or what happened next. Jo tiptoed past, hoping to escape unseen.
Picture both hands. A map in one hand, a compass in the other, Mo led the way.
Give two roles, then name the person and show what they do. A singer and dancer, Ava took the stage.
Read the sentence without the dashes first. Then add two details that fit. The path — steep and slippery — twisted downhill.
Read the clue for the relationship. Without shows absence. Despite introduces an obstacle. Instead of gives an alternative. With a view to introduces a goal.
Picture where one thing sits in relation to another. Beyond the fence, a horse grazed.
Put the events on a timeline. Before comes earlier, after comes later and while links overlapping actions.
Find the cause of the result. Because of the snow, the road closed.
The person after the comma must perform the opening action. Gripping the rope, Finn climbed.
Use the reaction as evidence. Relieved by the news, she let out a long breath.
Look at the job of the opening. Perhaps signals uncertainty. Like a fox compares. Carefully tells how.
Find the action hidden in the phrase. Gave a reply → replied. Keep the tense.
Remove the word and reread. Does the basic fact survive? We actually finished → We finished.
Keep the meaning in fewer words. At a later date → later.
Like or as can signal comparison. A metaphor says one thing is another. Personification gives human qualities to something else.
Ask what the line adds. A movement shows action. A private question reveals thought. A mood across the scene creates atmosphere.
Look for actions that reveal the emotion. Instead of saying he felt nervous, show him twisting his sleeve.
WHO → WHERE → WHAT → TENSION → COMPLICATION → RESOLUTION. Start with action, add description or atmosphere, then move the story along.
Find the hook that raises a question about this specific issue. A ticking clock might introduce a speech about time.
Decide what the next sentence does. Furthermore adds a point. However changes direction. For instance gives an example.
Look for the main device. Together includes the reader. Repeated openings emphasise an idea. A rhetorical question invites thought.
Match the strength to the purpose. Might suggests a possibility. Should recommends. Must requires.
Choose evidence that measures the exact claim. To show a route is shorter, compare distances.
Read the whole sentence. A direct question needs a question mark. A colon can introduce a list after a complete clause.
Check the subject and the time clue together. Yesterday she walked. Tomorrow she will walk.`.split('\n')
const legacySkillNames={"Powerful Verbs":0,"Adjectives":1,"Fancy Colours":2,"Eliminate VERY":3,"Sophisticated Vocab":4,"Synonyms":4,"Sensory Language":5,"Replacing Adverbs":6,"Quadruple Verbs":7,"Triple Descriptors":8,"Information Adders":9,"Phrase Injectors":10,"Double Hand":11,"A / And / Name":12,"Em Dash Descriptors":13,"Context Starts":14,"WHERE Starts":15,"WHEN Starts":16,"WHY Starts":17,"Verb Starts":18,"Feeling Starts":19,"Advanced Starts":20,"Weak Verbs":21,"Stop Words":22,"Concise Writing":23,"Figurative Language":24,"Story Sentences":25,"Author Sentences":25,"Show, Don’t Tell":26,"Super Dooper":27,"Powerful Hooks":28,"Persuasive Starts":29,"Persuasive Devices":30,"Powerful Opinions":31,"Supporting Arguments":32,"Punctuation":33,"Sentence Repair":34,"Word Choice":6,"PREP Starts":14,"Other Starts":20,"Small Words":21,"Tight Writing":23,"Building Tension":27}
const packs=live?.packs??savedState.packs??[],baseCount=bank.length,group=i=>i<baseCount?i:(legacySkillNames[packs[i-baseCount]?.skill]??bank.findIndex(s=>s.name===packs[i-baseCount]?.skill))
function attach(s){
let i=bank.length
bank.push({name:s.skill,h:s.instruction,a:s.items.map(q=>[q.prompt,q.answer,...q.options.filter(x=>x!==q.answer)])})
tips.push(s.teachMe)
s.items.forEach((_,j)=>ids.push(i*5+j))
}
packs.forEach(attach)
bank[27].name='Building Tension'
let activeIds=[]
const legacyIds=ids.slice()
function refreshLevel(){
  const extraIds=packs.flatMap((_,i)=>Array.from({length:5},(_,j)=>(i+baseCount)*5+j))
  activeIds=bank.slice(0,baseCount).flatMap((_,i)=>courseIds(i))
  if(bandNumber===1)activeIds.push(...extraIds)
  ids=[...legacyIds.filter(id=>id<baseCount*5),...(bandNumber===1?extraIds:[]),...activeIds.filter(id=>id>=offset),...set2Skills.flatMap(i=>courseIds(i,2))]
  d.rounds??={}
  if (d.run) {
  const validRows = Array.isArray(d.run.rows) && d.run.rows.length > 0 &&
    d.run.rows.every(row => row && ids.includes(row.id) && Array.isArray(row.opts) &&
      row.opts.includes(pair(row.id)[1]) &&
      (!itemFor(row.id)?.wrong || (row.opts.length === pair(row.id).length - 1 && row.opts.every(option => pair(row.id).slice(1).includes(option)))))
  if (!validRows){d.run=null;recordScore({kind:'clear-run'})}
  }
}
refreshLevel()
initializeSaving()
function switchLevel(value){
 const next=Number(value)
 if(!validBand(next)||next===bandNumber||!['home','paragraphs'].includes(mode))return
 bandNumber=next
 d=levels[next]??=emptyLevel()
 refreshLevel()
 draw(mode)
 document.getElementById('practice-level')?.focus({preventScroll:true})
}
function validate(a){
if(!Array.isArray(a)||!a.length)throw Error('Expected a JSON array of sets.')
let keys=new Set(packs.map(s=>s.setId)),qid=new Set(packs.flatMap(s=>s.items.map(q=>q.id)))
let valid=x=>typeof x==='string'&&x.trim()&&!/[<>\u0000-\u0008]/.test(x)
function check(test,msg){if(!test)throw Error(msg)}
for(let s of a){
check(s?.schemaVersion===1&&Number.isInteger(s.revision)&&s.revision>0&&s.band==='5–6','Use schema v1, Years 5–6 and a positive revision.')
check(valid(s.setId)&&!keys.has(s.setId),'Missing or duplicate set ID. No changes made.');keys.add(s.setId)
check(bank.some(b=>b.name===s.skill)&&valid(s.instruction)&&valid(s.teachMe)&&Array.isArray(s.items)&&s.items.length===5,'Check skill, instruction, Teach Me and five items.')
for(let q of s.items){
check([q?.id,q?.prompt,q?.opening,q?.topic,q?.answer].every(valid)&&!qid.has(q.id),'Missing text, unsafe characters or duplicate question ID.');qid.add(q.id)
check(q.type==='select'&&Number.isInteger(q.stage)&&q.stage>=1&&q.stage<=5&&Array.isArray(q.options)&&q.options.length===3&&q.options.every(valid)&&new Set(q.options.map(x=>x.trim().toLowerCase())).size===3&&q.options.includes(q.answer),'Check stage, three distinct choices and answer for '+q.id)
check(q.feedback&&q.options.every(x=>x===q.answer||valid(q.feedback[x])),'Missing distractor feedback for '+q.id)
let t=q.prompt.match(/\[[^\[\]]+\]|__/g)||[]
check(t.length<=1&&!/[\[\]_]/.test(q.prompt.replace(/\[[^\[\]]+\]|__/g,''))&&!/\[\s*\]/.test(q.prompt)&&(!/highlight/i.test(s.instruction)||t.length===1),'Check target in '+q.id)
}}
return a}
function panel(){
document.getElementById('imports').insertAdjacentHTML('afterbegin','<section style="padding:18px;background:#eff6ff;border-radius:18px;margin-bottom:22px"><div class=bar><h2>Question packs</h2><input type=file accept=".json" aria-label="Choose JSON pack" onchange="previewPack(this)"></div><small>Years 5–6 · Multiple choice · '+(live?'Shared with students':local?'Saved in this browser':'Session only')+'</small><div id=preview role=status></div>'+'</section>')
}
async function previewPack(input){
let f=input.files[0],box=document.getElementById('preview');box.replaceChildren();if(!f)return
try{
let a=validate(JSON.parse(await f.text()))
if(input.files[0]!==f)return
let seen=new Set(bank.flatMap(b=>b.a.map(q=>q[0].trim().toLowerCase()))),n=0
for(let s of a){let el=document.createElement('details');el.open=a.length===1
el.innerHTML='<summary>'+s.skill+' · '+s.setId+'</summary><p>'+s.instruction+'</p>'+s.items.map(q=>{let k=q.prompt.trim().toLowerCase();if(seen.has(k))n++;seen.add(k);return '<p>'+q.prompt+' → <b>'+q.answer+'</b></p>'}).join('');box.append(el)}
let p=document.createElement('p');p.textContent=a.length+(a.length===1?' set · ':' sets · ')+a.length*5+' questions · '+n+' repeated prompts. Existing sets will remain available.';box.append(p)
let b=document.createElement('button');b.className='blue';b.textContent=live?'Import for class':local?'Import into this browser':'Import for this session'
b.onclick=async()=>{validate(a);if(live){try{b.disabled=true;await request('manage',{packs:[...packs,...a]})}catch(e){box.textContent=e.message;return}}packs.push(...a);a.forEach(attach);refreshLevel();draw(2);document.getElementById('preview').textContent='Imported '+a.length+(a.length===1?' set. ':' sets. ')+(live?'Saved for class.':local?'Saved locally.':'Session only.')}
box.append(b)
}catch(err){box.textContent=err.message}
}
function activePractice(run=d.run){return !!(run&&run.rows?.length&&run.rows.some(r=>!r.done))}
function resumePractice(){if(activePractice()){draw(1);focusScreen()}}
function resumeSkill(i){if(activePractice()&&d.run.i>=0&&group(d.run.i)===i)resumePractice()}
function toggleSkillPanel(button,id){
 const menu=button.closest('.skill-menu'),panel=menu.querySelector('#'+id),open=panel.hidden
 menu.querySelectorAll('.skill-panel').forEach(p=>p.hidden=true)
 menu.querySelectorAll('[aria-controls]').forEach(b=>b.setAttribute('aria-expanded','false'))
 panel.hidden=!open
 button.setAttribute('aria-expanded',String(open))
}
function skillOption(title,detail,action,disabled=false,primary=false,panel=''){
 return '<button type=button class="skill-option'+(primary?' blue':'')+'" '+(disabled?'disabled':'onclick="'+action+'"')+(panel?' aria-expanded=false aria-controls="'+panel+'"':'')+'><span class=skill-option-title>'+title+'</span><small>'+detail+'</small></button>'
}
function choose(i){
 const canResume=activePractice()&&d.run.i>=0&&group(d.run.i)===i
 const progress=canResume?'Set '+practiceSet(d.run)+' · '+d.run.rows.filter(r=>r.done).length+'/'+d.run.rows.length+' completed':'No unfinished set'
 const improve=roundHistory(d.rounds[i]).filter(r=>roundPercent(r)<90).sort((a,b)=>a.number-b.number)
 const matches=bandNumber===1?packs.map((s,j)=>j+baseCount).filter(j=>group(j)===i):[]
 const second=hasSet2(i),choice=second||matches.length
 if(!canResume&&!(d.rounds[i]?.count>0)&&!improve.length&&!choice)return start(i)
 const setDetail=set=>{const h=roundHistory(d.rounds[i]).filter(r=>roundSet(r)===set),recent=h.slice(-5);return h.length?h.length+' round'+(h.length===1?'':'s')+' · '+Math.round(100*recent.reduce((n,r)=>n+r.correct,0)/recent.reduce((n,r)=>n+r.total,0))+'%':'Not attempted'}
 const setButton=(set)=>btn('<span>Set '+set+' <small>· 10 questions</small></span><small>'+setDetail(set)+'</small>',"this.closest('dialog').close();start("+i+",null,null,"+set+")")
 const el=document.querySelector('dialog'),close="this.closest('dialog').close();"
 const newAction=choice?"toggleSkillPanel(this,'skill-new-panel')":close+'start('+i+')'
 el.innerHTML='<div class=skill-menu><div class=skill-menu-header><h2>'+bank[i].name+'</h2><form method=dialog><button aria-label="Close" title="Close">×</button></form></div><div class=skill-menu-actions>'+
  skillOption('Resume',progress,close+'resumePractice()',!canResume)+
  skillOption('New set',choice?'Choose a set':'10 questions',newAction,false,true,choice?'skill-new-panel':'')+
  skillOption('Improve a round',improve.length?improve.length+' available':'No rounds to improve',"toggleSkillPanel(this,'skill-improve-panel')",!improve.length,false,improve.length?'skill-improve-panel':'')+'</div>'+
  (choice?'<section id=skill-new-panel class=skill-panel'+(second?'':' hidden')+'><h3>Choose a set</h3><div class=round-picker>'+setButton(1)+(second?setButton(2):'')+matches.slice().reverse().map(j=>btn(packs[j-baseCount].setId,close+'start('+j+')')).join('')+'</div></section>':'')+
  (improve.length?'<section id=skill-improve-panel class=skill-panel hidden><h3>Select a round to improve</h3><div class=round-picker>'+improve.map(r=>btn('<span>Round '+r.number+' · Set '+roundSet(r)+(hasReplay(i,r)?'':' · Current skill set')+'</span><span class="round-score '+roundColour(r)+'">'+roundPercent(r)+'%</span>',close+'retryRound('+i+','+r.number+')')).join('')+'</div></section>':'')+'</div>'
 if(second)el.querySelector('[aria-controls="skill-new-panel"]')?.setAttribute('aria-expanded','true')
 el.showModal()
}
function hasReplay(i,r){
 return Number.isInteger(r.i)&&r.i>=0&&group(r.i)===i&&Array.isArray(r.ids)&&[5,10].includes(r.ids.length)&&r.ids.every(id=>ids.includes(id)&&group(topic(id))===i)
}
function retryRound(i,number){
 const r=roundHistory(d.rounds[i]).find(x=>x.number===number)
 if(!r||roundPercent(r)>=90)return
 const exact=hasReplay(i,r)
 start(exact?r.i:i,exact?r.ids:null,number)
}
function help(i){
let el=document.querySelector('dialog')
el.innerHTML='<form method=dialog><button style="float:right">Close</button></form><h2>'+bank[i].name+'</h2>'+(group(i)===25?authorGuide():group(i)===28?hookGuide():group(i)===30?deviceGuide():'<p>'+((practiceSet(d.run)===2?secondCourses[bandNumber][i]?.tip:null)||courses[bandNumber][i]?.tip||tips[i])+'</p>')
el.showModal()
}
function clue(r){
let x=r.opts[r.tried.at(-1)],i=Math.floor(r.id/5)
let hints={dived:'Dived means dropped rapidly. What shape did the eagle trace?',hovered:'Hovering keeps the bird in one spot. This eagle kept moving.',bounded:'Bounding means taking big leaps. Look at the speed of the mouse.',scampered:'Scampering is quick. The mouse moved slowly.',drizzled:'Drizzle is light rain. Look at the words “heavy sheets”.',sprinkled:'Sprinkles are tiny drops. How heavy was this rain?',jogged:'Jogging is steady running below top speed.',trotted:'Trotting is a moderate pace. Mia was moving flat out.',sampled:'Sampling means trying a little. How much did the wolf eat?',nibbled:'Nibbling means taking tiny bites. Look at the time and quantity.'}
if(i===0)return hints[x]
if(i>=baseCount)return packs[i-baseCount].items[r.id%5].feedback[x];let other=bank[i].a.find(a=>a[1]===x)[0].replace('__','…')
return '“'+x+'” fits “'+other+'” instead. '+tips[i].split('. ')[0]+'.'
}
function toggle(j){let r=d.run.rows[j];r.before=!r.before;draw(1)}
function row(r,j,mixed,gain){
if(itemFor(r.id))return practiceRow(r,j,gain)
let [,a]=pair(r.id),q=displayPrompt(r),after=r.done&&!r.before
let text=q.replace(/\[([^\]]+)\]/,(_,w)=>after?'<mark class=solved>'+a+'</mark>':'<mark>'+w+'</mark>').replace('__',after?'<mark class=solved>'+a+'</mark>':'<mark>　?　</mark>')
if(after&&!q.includes('__')&&!q.includes('['))text+=' → <mark class=solved>'+a+'</mark>'
let title=questionLabel(r,j)+(mixed?'<span class=hint>'+skill(r.id).h+'</span>':'')
let card=r.done?btn(title+text+'<span class=hint>↔ Show '+(after?'original':'answer')+'</span>','toggle('+j+')','q'): '<div class=q>'+title+text+'</div>'
let opts=r.done?resultLabel(r,a):r.opts.map((x,k)=>r.tried?.includes(k)?'<button class=bad disabled>✕ '+x+'</button>':btn(x,'answer('+j+','+k+')')).join('')
return '<div class="line'+(r.done?' completed':'')+'">'+card+'<div class=choices>'+opts+'</div></div>'
}
let flash
function questionKey(id) {
  return pair(id)[0].trim().replace(/\s+/g, ' ').toLowerCase()
}
function mixedQuestions() {
  const previous = new Set((d.run?.rows ?? []).map(r => questionKey(r.id)))
  const attempted = new Set(d.log.map(entry => questionKey(entry.id)))
  const shuffled = mix(activeIds).filter(id => !previous.has(questionKey(id)))
  const candidates = [...shuffled.filter(id => !attempted.has(questionKey(id))),
    ...shuffled.filter(id => attempted.has(questionKey(id)))]
  const selected = new Set()
  return candidates.filter(id => {
    const key = questionKey(id)
    if (selected.has(key)) return false
    selected.add(key)
    return true
  }).slice(0, 10)
}
function start(i, replay = null, retry = null, set = 1) {
  if(set===2&&!hasSet2(i))return
  if(activePractice()&&d.run.rows.some(r=>r.done||r.tried?.length||r.stopPicked?.length||r.stopDraft)&&!confirm('Start a new practice round? Your unfinished round will be replaced. Your recorded results will remain saved.'))return
  const list = replay ? mix(replay) : i === -1 ? mixedQuestions() :
    i === -2 ? mix(d.miss).filter(id=>ids.includes(id)).slice(0,10) : i<baseCount?mix(courseIds(i,set)):mix(ids.slice(i*5,i*5+5))
  if (!list.length) return draw('home')
  d.run = {i, ...(retry===null?{}:{retry}), rows:list.map(id => {
    const [prompt, answer, ...distractors] = pair(id)
    if(itemFor(id))return {id,opts:distractors.length?mix([answer,...distractors]):[answer]}
    const options = distractors.length === 2 ? distractors :
      mix([...new Set(skill(id).a.map(q => q[1]))].filter(choice => choice !== answer)).slice(0,2)
    return {id, opts:mix([answer, ...options])}
  })}
  recordScore({kind:'start',run:JSON.parse(JSON.stringify(d.run))})
  draw('play')
  focusScreen()
}
function focusScreen() {
  window.scrollTo(0,0)
  const heading = m.querySelector('h1, h2')
  if (heading) {
    heading.tabIndex = -1
    heading.focus({preventScroll:true})
  }
}
function unseenSkillSet(run) {
  if (run.i < 0 || bandNumber!==1) return -1
  const attempted = new Set(d.log.map(entry => questionKey(entry.id)))
  const current = new Set(run.rows.map(r => questionKey(r.id)))
  return bank.findIndex((_, i) => group(i) === group(run.i) && i !== run.i &&
    (i<baseCount?courseIds(i):ids.slice(i*5,i*5+5)).every(id => !current.has(questionKey(id)) && !attempted.has(questionKey(id))))
}
function nextSet2(run){return run.i>=0&&hasSet2(run.i)&&practiceSet(run)===1&&!roundHistory(d.rounds[run.i]).some(r=>roundSet(r)===2)}
function nextPractice() {
  if(nextSet2(d.run))return start(d.run.i,null,null,2)
  start(unseenSkillSet(d.run))
}
function completionBar(run) {
  const first = run.rows.filter(row => !row.tried.length).length
  const points = run.rows.reduce((sum,row) => sum + ([10,5,0][row.tried.length] ?? 0),0)
  const nextLabel = nextSet2(run)?'Next set: '+bank[run.i].name+' · Set 2':unseenSkillSet(run) >= 0 ? 'Next set: ' + bank[unseenSkillSet(run)].name : 'Next set: Mixed practice'
  return '<section class=completion aria-label="Set complete"><p><strong>Set complete</strong><br>'+
    first+' of '+run.rows.length+' right first try · '+points+' points earned'+(run.retryOutcome?'<br>Round '+run.retry+' · '+(run.retryOutcome.after>run.retryOutcome.before?'Improved from '+run.retryOutcome.before+'% to '+run.retryOutcome.after+'%':'Best result remains '+run.retryOutcome.before+'%'):'')+'</p>'+
    '<div class=completion-actions>'+btn('Back to skills','draw(0);focusScreen()')+
    '<button class=blue title="'+nextLabel+'" onclick="nextPractice()">Move on →</button></div></section>'
}
d.rounds ??= {}
function roundPercent(r){return Math.round(100*r.correct/r.total)}
function roundColour(r){const p=roundPercent(r);return p>=90?'green':p>=70?'amber':'red'}
function roundHistory(item){
 if(!item)return []
 if(Array.isArray(item.history))return item.history
 const recent=item.recent||[]
 return recent.map((r,j)=>({number:item.count-recent.length+j+1,correct:r.correct??r,total:r.total??5}))
}
function recordRound(run){
 if(run.counted || run.i<0 || ![5,10].includes(run.rows.length) || !run.rows.every(row=>row.done)) return
 const item=d.rounds[group(run.i)] ??= {count:0,recent:[]}
 if(live&&d.log.length)d.log.at(-1).completed=true
 const history=roundHistory(item).slice()
 const result={correct:run.rows.filter(row=>!row.tried.length).length,total:run.rows.length,i:run.i,ids:run.rows.map(row=>row.id)}
 const index=Number.isInteger(run.retry)?history.findIndex(x=>x.number===run.retry):-1
 if(index>=0){
  const old=history[index],before=roundPercent(old),after=roundPercent(result)
  if(after>before)history[index]={...result,number:old.number}
  run.retryOutcome={before,after}
 }else{
  item.count++
  history.push({...result,number:item.count})
 }
 item.history=history
 item.recent=history.slice(-5).map(({correct,total})=>({correct,total}))
 run.counted=true
}
function tileStats(i){
 const item=d.rounds[i]||{count:0,recent:[]},count=item.count
 const history=roundHistory(item),recent=history.slice(-5)
 const percent=recent.length?Math.round(100*recent.reduce((a,b)=>a+b.correct,0)/recent.reduce((a,b)=>a+b.total,0)):null
 const mastered=count>=5&&percent>=90
 const run=activePractice()&&d.run.i>=0&&group(d.run.i)===i?d.run:null
 const inProgress=run?(Number.isInteger(run.retry)?run.retry:count+1):null
 const span=Math.max(count,inProgress||0),goal=span<=5?5:span<=10?10:15
 const medal=count>=15?'🥇':count>=10?'🥈':count>=5?'🥉':''
 const label=count>15?count+' ✓':count+'/'+goal
 const offset=Math.max(0,span-goal)
 const numbers=Array.from({length:goal},(_,j)=>offset+j+1)
 // A retry of an older round must remain reachable even outside the latest 15.
 if(inProgress!==null&&!numbers.includes(inProgress))numbers[0]=inProgress
 const activeIndex=numbers.indexOf(inProgress)
 const description=count+(count===1?' completed round. ':' completed rounds. ')+(count?'Best first-try results over the latest '+recent.length+' recorded rounds. ':'')+(mastered?'Mastered. ':'')+(count>15?'Showing the latest 15 rounds. ':'')
 const bars=numbers.map(number=>{
   const r=history.find(x=>x.number===number),active=number===inProgress
   const color=active?'in-progress':r?roundColour(r):number<=count?'unknown':''
   const title=active?'Round '+number+' · In progress · '+run.rows.filter(row=>row.done).length+'/'+run.rows.length+' completed'+(r?' · Best result '+roundPercent(r)+'%':''):r?'Round '+number+' · '+roundPercent(r)+'%':number<=count?'Round '+number+' · Score unavailable':'Round '+number+' · Not attempted'
   return '<i class="'+color+'" title="'+title+'" aria-label="'+title+'"></i>'
 }).join('')
 return {mastered,goal,activeIndex,inProgress,html:'<small class="rounds" title="'+description+'"><span>'+medal+label+'</span><strong>'+(mastered?'✓ ':'')+(percent===null?'—':percent+'%')+'</strong></small><span class="round-track" style="grid-template-columns:repeat('+goal+',1fr)">'+bars+'</span>'}
}
function answer(j,k,evidence={kind:'choice',k}){let r=d.run.rows[j];if(r.done||r.tried?.includes(k))return;const time=Date.now();recordScore({...evidence,j,time});let q=itemFor(r.id),ok=q?.allValid?Object.hasOwn(q.feedback,r.opts[k]):r.opts[k]==pair(r.id)[1];if(ok&&q?.allValid)r.selected=r.opts[k];if(!r.tried){d.log.push({id:r.id,ok,p:ok?10:0,time});d.miss=d.miss.filter(x=>x!=r.id);if(!ok)d.miss.push(r.id);r.tried=[]}if(ok){flash=[j,[10,5,0][Math.min(r.tried.length,2)]];r.done=true;if(r.tried.length==1)d.log.slice().reverse().find(x=>x.id==r.id).p=5}else r.tried.push(k);recordRound(d.run);draw('play')
  if (d.run.rows.every(row => row.done)) m.querySelector('.completion .blue')?.focus()}
