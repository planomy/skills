const genreNames=['Narrative','Persuasive','Informative','Analytical']
const paragraphModels=(band,genre)=>[paragraphData[band][genre],...(paragraphExtraData[band]?.[genre]||[])]
const paragraphKey=(genre,set=0)=>genre+4*set
const paragraphResults=(band,genre)=>paragraphModels(band,genre).map((_,set)=>d.paragraphs?.[paragraphKey(genre,set)])
function paragraphAccuracy(record){
 if(!record||!record.tries.some(n=>n>0))return null
 return Math.round(100*record.locked.filter((v,i)=>v&&record.tries[i]===1).length/record.tries.length)
}
function paragraphMenu(){
 const row=genreNames.map((name,i)=>{
  const records=paragraphResults(bandNumber,i),complete=records.filter(r=>r?.locked.every(Boolean)).length,checked=records.filter(r=>r?.tries.some(n=>n>0)),attempted=checked.reduce((sum,r)=>sum+r.tries.length,0),correct=checked.reduce((sum,r)=>sum+r.locked.filter((x,j)=>x&&r.tries[j]===1).length,0)
  const status=records.length>1?complete+'/'+records.length+' complete':complete?'✓ Complete':records.some(Boolean)?'In progress':'Not attempted'
  const desk=typeof deskEnabled==='function'&&deskEnabled(),displayStatus=desk?'Completed: '+complete+'/'+records.length:status
  return '<button type=button class=genre-tile onclick="chooseParagraph('+i+')">'+name+'<small class=genre-progress><span>'+displayStatus+'</span><strong title="First-attempt accuracy across checked paragraphs">'+(desk?'Accuracy: ':'')+(attempted?Math.round(100*correct/attempted)+'%':'—')+'</strong></small></button>'
 }).join('')
 return '<section class="skill-group putting-group" aria-label="Choose a genre"><h3>Choose a genre <small>Double points</small></h3><div class=genre-tiles>'+row+'</div></section>'
}
function practiceLevelSelect(){
 return '<select id=practice-level aria-label="Practice level" onchange="switchLevel(this.value)">'+bands.map((band,i)=>'<option value="'+i+'"'+(i===bandNumber?' selected':'')+'>Years '+band+'</option>').join('')+'</select>'
}
function renderParagraphDashboard(){
 const records=genreNames.flatMap((_,i)=>paragraphResults(bandNumber,i)).filter(Boolean),checked=records.filter(r=>r.tries.some(n=>n>0)),attempted=checked.reduce((n,r)=>n+r.tries.length,0),correct=checked.reduce((n,r)=>n+r.locked.filter((v,i)=>v&&r.tries[i]===1).length,0),complete=records.filter(r=>r.locked.every(Boolean)).length,total=genreNames.reduce((n,_,i)=>n+paragraphModels(bandNumber,i).length,0)
 const card=(label,value)=>'<section class=stat-card><h2>'+label+'</h2><div class=stat-number>'+value+'</div></section>'
 return '<div class="dashboard paragraph-dashboard"><div class="bar dashboard-tools">'+practiceLevelSelect()+(!live?btn('← Skills','draw(0)'):'')+'</div><div class=dashboard-kpis>'+card('PARAGRAPHS COMPLETED',complete+' / '+total)+card('PARAGRAPH ACCURACY',attempted?Math.round(100*correct/attempted)+'%':'—')+card('PARAGRAPH POINTS',records.reduce((n,r)=>n+paragraphPoints(r),0).toLocaleString('en-AU'))+'</div><div class=dashboard-groups>'+paragraphMenu()+'</div></div>'
}
function chooseParagraph(genre){
 const models=paragraphModels(bandNumber,genre)
 if(models.length===1)return openParagraph(genre,0)
 const el=document.querySelector('dialog'),close="this.closest('dialog').close();"
 el.innerHTML='<div class=skill-menu><div class=skill-menu-header><h2>'+genreNames[genre]+'</h2><form method=dialog><button aria-label="Close">×</button></form></div><div class=round-picker>'+models.map((_,set)=>{
 const r=d.paragraphs?.[paragraphKey(genre,set)],accuracy=paragraphAccuracy(r),status=r?.locked.every(Boolean)?'Complete':r?'Resume':'New'
 return btn('<span>Paragraph '+(set+1)+' · '+status+'</span><span class=round-score>'+(accuracy===null?'—':accuracy+'%')+'</span>',close+'openParagraph('+genre+','+set+')')
 }).join('')+'</div></div>'
 el.showModal()
}

let paragraphGenre=0,paragraphSet=0,paragraphGap=0,paragraphMessage=''
function paragraphSpec(band,genre,set=0){
 const raw=paragraphModels(band,genre)[set],parts=raw.split(/\[\[([^\]]+)\]\]/g),words=parts.filter((_,i)=>i%2===1)
 return {parts,words}
}
function paragraphRecord(){return d.paragraphs[paragraphKey(paragraphGenre,paragraphSet)]}
function paragraphPoints(record){return record.locked.reduce((total,locked,i)=>total+(locked?record.tries[i]===1?20:record.tries[i]===2?10:0:0),0)}
function lifetimeParagraphPoints(){return Object.values(levels).reduce((total,level)=>total+Object.values(level.paragraphs||{}).reduce((sum,r)=>sum+paragraphPoints(r),0),0)}
function openParagraph(i,set=0){
 if(!Number.isInteger(i)||i<0||i>=genreNames.length||!Number.isInteger(set)||set<0||set>=paragraphModels(bandNumber,i).length)return
 paragraphGenre=i;paragraphSet=set;d.paragraphs??={}
 const n=paragraphSpec(bandNumber,i,set).words.length
 const record=d.paragraphs[paragraphKey(i,set)]??={answers:Array(n).fill(null),tries:Array(n).fill(0),locked:Array(n).fill(false),order:mix(Array.from({length:n},(_,j)=>j))}
 paragraphGap=record.locked.findIndex(v=>!v);paragraphMessage=''
 draw('paragraph');focusScreen();restoreParagraphScroll()
}
// Preserve each pane's scroll position when the paragraph is redrawn. On narrow
// screens, bring the selected gap into view within the paragraph pane only.
function paragraphScrollPositions(){
 return {paper:m.querySelector('.paragraph-paper')?.scrollTop||0,bank:m.querySelector('.paragraph-bank-list')?.scrollTop||0}
}
function restoreParagraphScroll(scroll={paper:0,bank:0}){
 const paper=m.querySelector('.paragraph-paper'),bankList=m.querySelector('.paragraph-bank-list')
 if(bankList)bankList.scrollTop=scroll.bank
 if(!paper)return
 paper.scrollTop=scroll.paper
 const gap=document.getElementById('paragraph-gap-'+paragraphGap)
 if(!gap||paper.scrollHeight<=paper.clientHeight)return
 const p=paper.getBoundingClientRect(),g=gap.getBoundingClientRect(),inset=12
 if(g.top<p.top+inset)paper.scrollTop+=g.top-p.top-inset
 else if(g.bottom>p.bottom-inset)paper.scrollTop+=g.bottom-p.bottom+inset
}
function selectParagraphGap(i){
 const r=paragraphRecord()
 if(!r||r.locked[i])return
 const scroll=paragraphScrollPositions()
 paragraphGap=i;paragraphMessage=''
 m.innerHTML=renderParagraph()
 restoreParagraphScroll(scroll)
 document.getElementById('paragraph-gap-'+i)?.focus({preventScroll:true})
}
function placeParagraphPhrase(k){
 const r=paragraphRecord(),i=paragraphGap
 if(!r||i<0||r.locked[i]||!r.order.includes(k))return
 const scroll=paragraphScrollPositions()
 const previous=r.answers.indexOf(k)
 if(previous>=0&&r.locked[previous])return
 const old=r.answers[i]
 if(previous>=0&&previous!==i)r.answers[previous]=old
 r.answers[i]=k
 let next=r.answers.findIndex((v,j)=>v===null&&!r.locked[j])
 if(next<0)next=r.locked.findIndex((v,j)=>!v&&j!==i)
 paragraphGap=next<0?i:next;paragraphMessage=''
 draw('paragraph')
 restoreParagraphScroll(scroll)
 document.getElementById('paragraph-gap-'+paragraphGap)?.focus({preventScroll:true})
}
function checkParagraph(){
 const r=paragraphRecord();if(!r||r.answers.some(v=>v===null)||r.locked.every(Boolean))return
 const scroll=paragraphScrollPositions()
 const before=paragraphPoints(r)
 recordScore({kind:'paragraph',key:paragraphKey(paragraphGenre,paragraphSet),answers:r.answers.slice()})
 r.checkCount=(r.checkCount||0)+1
 for(let i=0;i<r.answers.length;i++)if(!r.locked[i]){
  r.tries[i]=Math.min(3,r.tries[i]+1)
  if(r.answers[i]===i)r.locked[i]=true
 }
 const earned=paragraphPoints(r)-before,left=r.locked.filter(x=>!x).length
 paragraphGap=r.locked.findIndex(x=>!x)
 paragraphMessage=left?left+' gap'+(left===1?'':'s')+' left to correct. '+(earned?'+'+earned+' points earned.':''):'Paragraph complete! '+paragraphPoints(r)+' points earned.'
 draw('paragraph');restoreParagraphScroll(scroll);document.getElementById('paragraph-check')?.focus({preventScroll:true})
}
function renderParagraph(){
 const r=paragraphRecord(),{parts,words}=paragraphSpec(bandNumber,paragraphGenre,paragraphSet),n=words.length,done=r.locked.filter(Boolean).length,complete=done===n
 const text=parts.map((part,k)=>{
  if(k%2===0)return escapeStop(part)
  const i=(k-1)/2,value=r.answers[i],locked=r.locked[i]
  const classes=['paragraph-gap',value===null?'empty':'',locked?'correct':r.tries[i]>0&&value!==i?'wrong':'',paragraphGap===i&&!locked?'active':''].filter(Boolean).join(' ')
  return '<button type=button id="paragraph-gap-'+i+'" class="'+classes+'" '+(locked?'disabled':'onclick="selectParagraphGap('+i+')"')+' aria-label="Gap '+(i+1)+(locked?' correct':'')+'">'+(value===null?(i+1)+' · ?':escapeStop(words[value]))+'</button>'
 }).join('')
 const list=r.order.map(k=>{
  const used=r.answers.indexOf(k),locked=used>=0&&r.locked[used]
  return '<button type=button class="phrase'+(used>=0?' used':'')+'" '+(locked?'disabled':'onclick="placeParagraphPhrase('+k+')"')+'><span>'+escapeStop(words[k])+'</span>'+(used>=0?'<small>'+(locked?'✓ ':'')+'Gap '+(used+1)+'</small>':'')+'</button>'
 }).join('')
 return '<div class=paragraph-work><div class=bar>'+btn('← Paragraphs',"draw('paragraphs')")+'<h2>'+genreNames[paragraphGenre]+' · Paragraph '+(paragraphSet+1)+' <small>Years '+bands[bandNumber]+'</small></h2><b>'+done+' of '+n+' correct</b></div><div class=paragraph-caption><span>Choose a gap, then an item from the bank. Items can be moved before checking.</span><span>Double points · '+paragraphPoints(r)+' earned</span></div><div class=paragraph-layout><section class=paragraph-paper aria-label="Complete the paragraph"><p>'+text+'</p></section><section class=paragraph-bank><h3>Word &amp; phrase bank'+(complete?'':'<span class=paragraph-target>Gap '+(paragraphGap+1)+' of '+n+'</span>')+'</h3><div class=paragraph-bank-list aria-label="Word and phrase choices">'+list+'</div><p class=paragraph-status role=status>'+escapeStop(paragraphMessage||(complete?'Paragraph complete!':'When all gaps are filled, check your paragraph.'))+'</p>'+(complete?btn('Back to paragraphs',"draw('paragraphs')",'blue'):'<button type=button class=blue id=paragraph-check onclick="checkParagraph()"'+(r.answers.some(x=>x===null)?' disabled':'')+'>Check paragraph</button>')+'</section></div></div>'
}


