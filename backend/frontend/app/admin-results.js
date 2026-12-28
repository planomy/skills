function plot(rows,multiplier=live?1:5,plan=chartPlan(rows)){
 const values=plan.buckets.map(({lo,hi})=>rows.filter(r=>r.day>=lo&&r.day<hi).reduce((n,r)=>n+(r.checks??r.n??multiplier),0))
 const gap=values.length>7?'1.5%':'4%',max=values.reduce((n,v)=>Math.max(n,v),1)
 return '<div class=report-chart-scroll><div class=report-chart-inner style="min-width:'+Math.max(0,values.length*39)+'px"><div class=plot style="gap:'+gap+'">'+values.map(v=>'<div>'+v.toLocaleString('en-AU')+'<i style="height:'+Math.round(145*v/max)+'px"></i></div>').join('')+'</div><div class=axis style="gap:'+gap+'">'+plan.buckets.map(b=>'<small>'+b.label+'</small>').join('')+'</div></div></div>'
}
const filters={
 'All students':()=>true,'Online now':p=>p.active,'Practised':p=>p.n>0||p.paragraph.checks>0||(period===Infinity&&p.paragraph.total>0),'No practice':p=>!filters.Practised(p),
 'Below 70%':p=>(p.n&&p.rate<70)||(p.paragraph.rate!==null&&p.paragraph.rate<70),'Improving':p=>p.change>0||p.paragraphChange>0
}
function overview(people,rows){
 const t=totals(rows),active=people.filter(filters.Practised).length,online=people.filter(filters['Online now']),skills=skillData(rows)
 const challenges=people.reduce((n,x)=>n+x.challengesCompleted,0),published=people.reduce((n,x)=>n+(x.publicationDays||[]).filter(day=>day>=0&&day<period).length,0),pending=people.reduce((n,x)=>n+(x.pendingPublications||0),0)
 const records=people.flatMap(p=>p.paragraphs||[]),p=paragraphStats(records,paragraphRange()),events=records.flatMap(r=>r.events||[]),plan=chartPlan([...rows,...events])
 const mostActive=people.map(student=>({student,count:student.n+student.paragraph.total})).filter(x=>x.count>0).sort((a,b)=>b.count-a.count||a.student.name.localeCompare(b.student.name)).slice(0,3)
 const groups=dashboardGroups.map(([name],i)=>({name,...totals(rows.filter(r=>Math.floor(r.skill/7)===i))}))
 const genres=genreNames.map((name,i)=>{const r=records.filter(r=>r.genre===i);return {name,...paragraphStats(r,paragraphRange())}})
 const bar=g=>'<div class="entry accuracy-entry"><span>'+g.name+'</span><span class=track><i style="width:'+(g.rate||0)+'%"></i></span><b>'+g.accuracy+'</b></div>'
 return `<div class="cards overview-cards">
 ${shortcutCard(period===Infinity?'Participation · All time':'Participation in the last '+period+' days',active+' / '+people.length,'','View participating students',"navigate(1,'Practised')")}
 ${shortcutCard('Skill questions',t.n.toLocaleString('en-AU'),t.accuracy+' accuracy','View skill results',"resultsTab='skills';navigate(2)")}
 ${shortcutCard('Paragraphs completed',p.completed,p.rate===null?'No accuracy data':p.accuracy+' accuracy','View paragraph results',"resultsTab='paragraphs';paragraphScope='period';paragraphReportBand='All levels';navigate(2)")}
 ${shortcutCard('Weekly challenges submitted',challenges,'','View weekly challenges',"navigate(8)")}
 ${shortcutCard('Student publications',published,'Published · '+pending+' awaiting review','Review publications',"navigate(8);studioReviewOpen()")}
 ${onlineCard(online.length)}
 </div>
 <div class=split><section class=box><div class=bar><h2>Skill questions answered</h2><small>${plan.caption}</small></div>${plot(rows,live?1:5,plan)}</section>
 <section class=box><div class=bar><h2>Paragraph checks</h2><small>${plan.caption}</small></div>${plot(events,1,plan)}</section></div>
 <div class=split><section class=box><div class=bar><h2>Accuracy by group</h2>${link('Skill results →',"resultsTab='skills';navigate(2)")}</div>${groups.map(bar).join('')}
 <div class=bar><h2>Putting it together</h2>${link('Paragraph results →',"resultsTab='paragraphs';navigate(2)")}</div>${genres.map(bar).join('')}</section>
 <div><section class=box><h2>Class check-in</h2>${['Online now','No practice','Below 70%',...(period===Infinity?[]:['Improving'])].map(f=>`<div class=entry>${link(f+' →',"navigate(1,'"+f+"')")}${badge(people.filter(filters[f]).length+' students',f==='No practice'?'warn':'')}</div>`).join('')}</section>
 <section class=box><h2>Skills to revisit</h2><small>Lowest accuracy with at least 20 questions</small>${skills.filter(s=>s.n>=20).sort(lowFirst).slice(0,5).map(s=>`<div class=entry>${link(s.name,'navigate(2,filterBy,'+s.i+')')}${badge(s.accuracy,'warn')}</div>`).join('')}</section><section class="box most-active"><div class=bar><h2>Most active students</h2><small>Top 3</small></div>${mostActive.length?mostActive.map(({student,count},i)=>`<div class=entry><span class=activity-rank>${i+1}</span>${studentLink(student)}<span class=track><i style="width:${100*count/mostActive[0].count}%"></i></span><b title="Skill answers and first-checked paragraph gaps">${count}</b></div>`).join(''):'<small>No practice in this period</small>'}<small>Skill answers + paragraph gaps attempted</small></section></div></div>`
}
function activityLabel(p){
 if(!p.active||!p.activity)return '—'
 const a=p.activity
 const level=validBand(a.band)?' · Years '+bands[a.band]:''
 if(a.screen==='home')return 'On dashboard'+level
 if(a.screen==='paragraphs')return 'Browsing paragraphs'+level
 if(Number.isInteger(a.genre)&&genreNames[a.genre])return 'Paragraph · '+genreNames[a.genre]+' · '+a.done+'/'+a.total+(a.screen==='complete'?' complete':'')+level
 if(a.screen==='challenge')return 'Weekly Challenge'+level
 const name=bank[a.skill]?.name||(a.skill===-2?'Review mistakes':'Mixed practice')
 return name+(a.set===2?' · Set 2':'')+' · '+a.done+'/'+a.total+(a.screen==='complete'?' complete':'')+level
}
function students(people){
  if(selected===-1){
    const [n,a,p]=stats(d.log)
    return link('← Students','navigate(1,filterBy)')+'<h2>Oliver · This browser only</h2><p>All time · '+n+' questions · '+a+' accuracy · '+p+' points · '+d.miss.length+' mistakes for review</p><p>Last answer '+(n?new Date(d.log.at(-1).time).toLocaleString('en-AU'):'—')+'</p>'+table(['Skill','Questions','Accuracy','Points'],bank.slice(0,baseCount).map((s,i)=>[s.name,...stats(d.log.filter(x=>group(topic(x.id))===i))]))
  }
  if(selected!==null){
    const p=people.find(p=>p.id===selected);if(!p){selected=null;return students(people)}const levelRows=p.rounds.filter(r=>(reportBand==='All levels'||bands[r.band??p.band]===reportBand)&&matchReportSet(r)),current=totals(levelRows.filter(r=>r.day<period)),skills=skillData(levelRows.filter(r=>r.day<period))
    return link('← Students','navigate(1,filterBy)')+'<h2>'+p.name+' · Years '+bands[p.band]+'</h2>'+(live?selectMenu('Practice level',['All levels',...bands],reportBand,'reportBand=this.value;teacherView()')+setReportMenu():'')+'<div class=cards>'+card('Skill questions',current.n,current.accuracy+' accuracy · '+(live?current.completed:current.n/5)+' rounds')+card('Paragraphs completed',paragraphStats((p.paragraphs||[]).filter(r=>reportBand==='All levels'||bands[r.band]===reportBand),paragraphRange()).completed,'Selected period')+card('Skills tried',current.skills+'/35','Distinct skills')+card('Skill minutes',current.minutes,live?'Estimated practice':'Practice time')+'</div><div class=box><h2>Skill questions answered</h2>'+plot(levelRows)+'</div>'+table(['Skill','Rounds','Questions','Accuracy'],skills.sort(lowFirst).map(s=>[s.name,live?s.completed:s.n/5,s.n,sortCell(s.accuracy,s.rate)]),{key:'student-skill-results',default:{col:3,asc:true}})+(live?'<h2>Paragraph results · Selected period</h2>'+paragraphResultTable([p],reportBand,false,paragraphRange())+(period===Infinity?'':'<details><summary>Lifetime paragraph results</summary>'+paragraphResultTable([p],reportBand,false,null)+'</details>'):'')
  }
  return '<div class=bar>'+selectMenu('Filter students',reportingFilters(),filterBy,'filterBy=this.value;teacherView();refreshRoster()')+'<input type=search placeholder="Find a student" aria-label="Find a student" oninput="searchRows(this.value)">'+(live?'':link('Oliver · local results','navigate(1,filterBy,-1)'))+'</div><small>Results use the selected period. Challenges count weekly submissions. Writer of the Week counts are all-time. Older undated paragraphs are included when All time is selected. '+(period===Infinity?'Change is not available for All time.':'Change compares skill accuracy with the previous '+period+' days.')+'</small>'+
    table(['Student','Years','Last practice','Current Activity','Skill questions','Skill accuracy','Skill minutes','Skills','Skill change','Paragraphs completed','Paragraph accuracy','Weekly challenges completed','Writer of the Week (all time)','Class'],people.filter(filters[filterBy]).sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[sortCell(studentLink(p),p.name),sortCell(bands[p.band],p.band),sortCell(p.active?badge('Online','on'):p.last,p.active?-1:(live?p.lastDay:p.rounds[0]?.day)??null),sortCell(activityLabel(p),p.active&&p.activity?activityLabel(p):null),p.n,sortCell(p.accuracy,p.rate),p.minutes,sortCell(p.skills+'/35',p.skills),sortCell(p.change===null?'—':badge((p.change>0?'+':'')+p.change,p.change>0?'on':p.change<0?'warn':''),p.change),p.paragraph.completed,sortCell(p.paragraph.accuracy,p.paragraph.rate),p.challengesCompleted,sortCell('<span class="writer-week-count'+((p.writerOfWeekCount||0)===0?' writer-week-zero':'')+'">'+(p.writerOfWeekCount||0)+'</span>',p.writerOfWeekCount||0),sortCell(live?classAssignment(p):'—',p.classId||0)]),{key:'students-list',widths:[10,4,6,12,6,6,5,5,5,7,7,8,8,11],headerLabels:['Student','Years','Last\npractice','Current\nActivity','Skill\nquestions','Skill\naccuracy','Skill\nminutes','Skills','Skill\nchange','Paragraphs\ncompleted','Paragraph\naccuracy','Challenges\ncompleted','Writer of\nthe Week','Class']})
}
function searchRows(value){
  m.querySelectorAll('tbody tr').forEach(row=>row.hidden=!row.cells[0].textContent.toLowerCase().includes(value.trim().toLowerCase()))
}
const matchReportSet=r=>reportSet==='All sets'||(r.set??1)===Number(reportSet.at(-1))
const setReportMenu=()=>selectMenu('Practice set',['All sets','Set 1','Set 2'],reportSet,'reportSet=this.value;teacherView()')
function skillsReport(people,rows){
  rows=rows.filter(matchReportSet)
  if(selected!==null){
    const list=people.map(p=>({...p,...totals(p.rounds.filter(r=>r.day<period&&r.skill===selected&&matchReportSet(r)))}))
    return link('← Results','navigate(2)')+'<h2>'+bank[selected].name+'</h2>'+setReportMenu()+table(['Student',live?'Questions':'Rounds','Accuracy'],list.map(p=>[sortCell(studentLink(p),p.name),live?p.n:p.n/5,sortCell(p.accuracy,p.rate)]),{key:'skill-student-results'})
  }
  const list=skillData(rows)
  return '<div class=bar><input type=search aria-label="Find a skill" placeholder="Find a skill" oninput="searchRows(this.value)">'+setReportMenu()+'</div>'+
    table(['Skill','Group','Students','Questions','Accuracy'],list.sort(lowFirst).map(s=>[sortCell(link(s.name,'navigate(2,filterBy,'+s.i+')'),s.name),dashboardGroups[Math.floor(s.i/7)][0],sortCell(s.students+'/'+people.length,s.students),s.n,sortCell(s.n?badge(s.accuracy,s.rate<70?'warn':''):s.accuracy,s.rate)]),{key:'skills-results',default:{col:4,asc:true}})
}
function accounts(people){
  if(live)return liveAccounts(people)
  return '<p>Try changing a year band or pausing a fictional account. Changes apply to the demo roster only. No student logins are connected.</p>'+
    table(['Student','Year band','Demo status','Action'],people.map(p=>[p.name,sortCell(selectMenu('Years for '+p.name,bands,bands[p.band],"updateProfile("+p.id+",'band',this.selectedIndex)"),p.band),badge(p.paused?'Paused':'Active',p.paused?'warn':'on'),btn(p.paused?'Restore':'Pause',"updateProfile("+p.id+",'paused',"+!p.paused+")")]),{key:'demo-accounts'})
}
function paragraphLibraryView(){
 const count=genreNames.reduce((n,_,i)=>n+paragraphModels(auditBand,i).length,0)
 return '<div class=bar><h2>Paragraph bank · '+count+'</h2>'+selectMenu('Preview year band',bands,bands[auditBand],'auditBand=this.selectedIndex;teacherView()')+'</div>'+genreNames.map((name,i)=>'<section class=box paragraph-audit><h2>'+name+'</h2>'+paragraphModels(auditBand,i).map((raw,set)=>{
  const {parts,words}=paragraphSpec(auditBand,i,set),length=parts.join('').trim().split(/\s+/).length
  return '<details><summary>Paragraph '+(set+1)+' <small> · '+length+' words · '+words.length+' gaps</small></summary><p class=audit-model>'+parts.map((part,k)=>k%2?'<mark>'+escapeStop(part)+'</mark>':escapeStop(part)).join('')+'</p><ol class=audit-phrases>'+words.map(part=>'<li>'+escapeStop(part)+'</li>').join('')+'</ol></details>'
 }).join('')+'</section>').join('')
}
function activities(){return '<div class=bar>'+btn('Skill activities',"activityTab='skills';teacherView()",activityTab==='skills'?'blue':'')+btn('Paragraph activities',"activityTab='paragraphs';teacherView()",activityTab==='paragraphs'?'blue':'')+'</div>'+(activityTab==='skills'?libraryView():paragraphLibraryView())}
function paragraphStats(records,range=null,from=0){
 const events=records.flatMap(r=>r.events||[]).filter(e=>range===null||(e.day>=from&&e.day<range))
 const sum=k=>events.reduce((n,e)=>n+(e[k]||0),0)
 const total=range===null?records.reduce((n,r)=>n+(r.checked?r.total:0),0):sum('gaps')
 const first=range===null?records.reduce((n,r)=>n+r.first,0):sum('first'),rate=total?Math.round(100*first/total):null
 return {started:range===null?records.length:sum('started'),completed:range===null?records.filter(r=>r.done===r.total).length:sum('completed'),checks:sum('checks'),total,first,rate,accuracy:rate===null?'—':rate+'%',points:range===null?records.reduce((n,r)=>n+r.points,0):sum('points')}
}
function paragraphResultTable(people,level='All levels',showStudent=true,range=paragraphRange()){
 const items=people.flatMap(p=>(p.paragraphs||[]).filter(r=>(level==='All levels'||bands[r.band]===level)&&(range===null||(r.events||[]).some(e=>e.day>=0&&e.day<range))).map(r=>({p,r})))
 const totals=paragraphStats(items.map(x=>x.r),range),scope=range===null?'All time':'Last '+range+' days'
 const cols=[...(showStudent?['Student']:[]),'Years','Genre','Paragraph','Gaps correct · lifetime','First-check accuracy','Points earned','Status']
 return '<div class=cards>'+card(range===null?'Paragraphs started':'First checks',totals.started,scope)+card('Completed',totals.completed,scope)+card('Accuracy',totals.accuracy,'First checks')+card('Points',totals.points,scope)+'</div>'+
 table(cols,items.map(({p,r})=>{const q=paragraphStats([r],range);return [...(showStudent?[sortCell(studentLink(p),p.name)]:[]),sortCell(bands[r.band],r.band),genreNames[r.genre],r.set+1,sortCell(r.done+'/'+r.total,r.total?r.done/r.total:null),sortCell(q.accuracy,q.rate),q.points,sortCell(badge(r.done===r.total?'Complete':r.checked?'In progress':'Not checked',r.done===r.total?'on':''),r.done===r.total?'Complete':r.checked?'In progress':'Not checked')]}),{key:'paragraph-results-'+(showStudent?'class':'student')+'-'+(range===null?'lifetime':'period')})
}
function resultsView(people,rows){
 const tabs='<div class=bar>'+btn('Skill results',"resultsTab='skills';selected=null;teacherView();refreshRoster()",resultsTab==='skills'?'blue':'')+btn('Paragraph results',"resultsTab='paragraphs';selected=null;teacherView();refreshRoster()",resultsTab==='paragraphs'?'blue':'')+'</div>'
 if(resultsTab==='skills')return tabs+skillsReport(people,rows)
 return tabs+'<div class=bar><h2>Paragraph results</h2>'+selectMenu('Practice level',['All levels',...bands],paragraphReportBand,'paragraphReportBand=this.value;teacherView()')+selectMenu('Paragraph result scope',['Selected period','Lifetime'],paragraphScope==='period'?'Selected period':'Lifetime',"paragraphScope=this.selectedIndex?'lifetime':'period';teacherView()")+'</div><small>Older undated paragraph results are available under Lifetime. Progress and status are current; accuracy and points use the selected scope.</small>'+paragraphResultTable(people,paragraphReportBand,true,paragraphScope==='period'?paragraphRange():null)
}
function paragraphsView(){return paragraphLibraryView()}
let engagementStudent=null,engagementCertificates=[]
function awardRibbon(symbol,color){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" width="100" height="116" aria-hidden="true"><path d="M31 72L20 135 48 121 59 133 65 78" fill="'+color+'"/><path d="M55 78L68 133 80 121 104 135 88 72" fill="'+color+'"/><path d="M31 83L25 124M88 83L98 124" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><path d="M60 5L70 11 82 9 89 19 101 23 103 35 111 45 106 57 108 69 97 76 92 88 79 89 69 98 60 94 49 98 40 89 27 88 22 76 11 69 14 57 9 45 17 35 19 23 31 19 38 9 50 11Z" fill="'+color+'" stroke="#d5b66b" stroke-width="2"/><circle cx="60" cy="51" r="36" fill="'+color+'" stroke="#fff" stroke-width="2"/><circle cx="60" cy="51" r="31" fill="none" stroke="#fff" stroke-opacity=".6"/><text x="60" y="64" text-anchor="middle" font-size="36" font-family="Arial,sans-serif" fill="white">'+escapeStop(symbol)+'</text></svg>'}
// Restore the paper texture in the three placeholder panels of the original certificate art.
function repairCertificatePixels(src,W,H){
 const p=new Uint8ClampedArray(src),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},idx=(x,y)=>(y*W+x)*4,tri=(n,m)=>{n=((n%(2*m))+2*m)%(2*m);return n<=m?n:2*m-n};
 if(W!==1800||H!==1400)throw Error("Unexpected certificate artwork size");
 // Restore the name strip from the original neighbouring paper.
 for(let y=577;y<=660;y++)for(let x=89;x<=1696;x++){
  const i=idx(x,y),d=y-577,sa=idx(x,576-tri(d,30)),sb=idx(x,661+tri(660-y,19));
  const mix=Math.max(smooth(d/83),smooth((d-8)/21)*smooth((195-x)/105));
  const a=y===577?.9:y===660?.6:1;
  for(let k=0;k<3;k++)p[i+k]=src[i+k]*(1-a)+(src[sa+k]*(1-mix)+src[sb+k]*mix)*a;
 }
 // Restore both lower areas, preserving the original ribbon shadows and ornament.
 const base=[237.5,231.5,217.5];
 for(let y=1067;y<=1302;y++){
  const d=y-1067,ys=1066-tri(d,100),ay=y===1067?.1:y===1068?.4:y===1069?.8:y===1070?.97:y<=1298?1:y===1299?.8:y===1300?.45:y===1301?.18:.05;
  for(let x=89;x<=1696;x++){
   const left=x<=624,right=x>=1185;if(!left&&!right)continue;
   const dx=left?Math.max(0,623-x):Math.max(0,x-1186),ax=left?(x===624?.2:x===623?.78:1):(x===1185?.2:x===1186?.75:x===1187?.95:1);
   const i=idx(x,y),r=src[i],g=src[i+1],b=src[i+2];
   const neutral=clamp((19-(r-g))/8)*clamp((24-(g-b))/7)*clamp((g-b+2)/7)*clamp((r-150)/55);
   if(!neutral)continue;
   const sideX=left?625+Math.min(dx,75):1184-Math.min(dx,75);
   const sideMix=(1-smooth(dx/90))*smooth(d/30),mirror=right?smooth((x-1400)/65):0;
   const s1=idx(x,ys),s2=idx(W-1-x,ys),s3=idx(sideX,y),a=ay*ax*neutral;
   for(let k=0;k<3;k++){
    const top=src[s1+k]*(1-mirror)+src[s2+k]*mirror;
    const sample=top*(1-sideMix)+src[s3+k]*sideMix;
    p[i+k]=src[i+k]+(sample-base[k])*a;
   }
  }
 }
 return p;
}
function restoreCertificateArtwork(img){
 const canvas=img.ownerDocument.createElement('canvas');
 canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
 canvas.className='artwork';canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Certificate canvas unavailable');
 ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
 pixels.data.set(repairCertificatePixels(pixels.data,canvas.width,canvas.height));
 ctx.putImageData(pixels,0,0);
 img.replaceWith(canvas);
}
function printEngagementCertificate(i){
 const c=engagementCertificates[i];if(!c)return;
 const w=window.open('','_blank');if(!w){alert('Please allow pop-ups to print your certificate.');return}
 const e=escapeStop,art=new URL('/assets/certificate-navy-gold-v1.png',location.origin).href;
 const description=c.name==='Practice Champion'?'For answering '+c.detail.replace(/ answers$/,'')+' questions in this week’s writing practice.':c.name==='Precision Writer'?'For achieving '+c.detail+' in this week’s writing practice.':c.name==='Most Improved'?'For outstanding improvement: '+c.detail+'.':c.name==='Paragraph Master'?'For completing '+c.detail.replace(/ completed$/,'')+' in this week’s writing practice.':c.detail;
 const css='@page{size:A4 landscape;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#e8edf5;color:#091b46;font-family:Georgia,"Times New Roman",serif;text-align:center}.certificate{position:relative;isolation:isolate;overflow:hidden;container-type:inline-size;width:min(1122px,96vw);aspect-ratio:297/210;margin:24px auto;background:#fdf8ee;box-shadow:0 5px 25px #10275b30;print-color-adjust:exact;-webkit-print-color-adjust:exact}.artwork{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;z-index:-1;display:block}.slot{position:absolute;display:flex;align-items:center;justify-content:center;left:50%;transform:translateX(-50%);margin:0;line-height:1.08;text-align:center;white-space:nowrap}.slot span{display:block;flex:none;white-space:nowrap}.brand{top:24%;width:56%;height:5%;font-size:3.7cqw;font-weight:bold}.kicker{top:29.5%;width:62%;height:3%;font:600 1.35cqw Arial,sans-serif;letter-spacing:.22em}.heading{top:32.8%;width:68%;height:5.2%;font-size:3.65cqw;font-weight:normal}.presented{top:38%;width:62%;height:3.2%;font-size:1.8cqw}.recipient{top:41.1%;width:76%;height:7.2%;font-size:5.8cqw;font-weight:bold;font-style:italic;color:#0a225b}.award{top:50.5%;width:51%;height:11.2%;font-size:3.35cqw;text-transform:uppercase;color:#fff9ed;font-weight:bold;text-shadow:0 .12cqw .16cqw #0008}.detail{top:65.4%;width:77%;height:3.6%;font-size:1.9cqw;font-weight:normal}.signature{left:22%;top:78%;width:25%;height:5%;font-size:3.3cqw;font-style:italic}.siglabel{left:22%;top:83%;width:25%;height:3.5%;font-size:1.5cqw;border-top:1px solid #132957}.dates{left:73%;top:77%;width:23%;height:4%;font-size:1.7cqw;font-weight:bold}.datelabel{left:73%;top:81%;width:23%;height:3%;font-size:1.35cqw;border-top:1px solid #132957}.print{margin:0 0 20px;background:#104ed2;color:white;border:0;border-radius:8px;padding:12px 24px;font:bold 16px Arial;cursor:pointer}.print:disabled{opacity:.55;cursor:wait}.status{font:14px Arial,sans-serif;margin:0 0 10px;color:#4c566c}@media print{html,body{width:297mm;height:210mm;background:white;overflow:hidden}.certificate{width:297mm;height:210mm;margin:0;box-shadow:none;break-inside:avoid;page-break-inside:avoid}.print,.status{display:none!important}}';
 const slot=(tag,cls,value,base)=>'<'+tag+' class="slot '+cls+'" data-size="'+base+'"><span>'+e(value)+'</span></'+tag+'>';
 w.document.write('<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>bobblab certificate</title><style>'+css+'</style></head><body><main class="certificate"><img class="artwork" alt="" src="'+art+'">'+slot('div','brand','bobblab',3.7)+slot('div','kicker','WRITING ACHIEVEMENT',1.35)+slot('h1','heading','Certificate of Achievement',3.65)+slot('p','presented','Proudly presented to',1.8)+slot('h2','recipient',c.student,5.8)+slot('div','award',c.name+' Award',3.35)+slot('p','detail',description,1.9)+slot('div','signature','Mr C',3.3)+slot('div','siglabel','bobblab Coach',1.5)+slot('div','dates',c.dates,1.7)+slot('div','datelabel','Reporting period',1.35)+'</main><p class="status" role="status">Loading certificate artwork…</p><button class="print" type="button" disabled>Print / Save as PDF</button></body></html>');w.document.close();
 const fit=()=>{
  if(w.closed)return;
  w.document.querySelectorAll('.slot').forEach(box=>{
   const span=box.firstElementChild,base=Number(box.dataset.size);
   box.style.fontSize=base+'cqw';
   const sw=span.getBoundingClientRect().width,sh=span.getBoundingClientRect().height;
   if(sw&&sh){const ratio=Math.min(1,box.clientWidth*.97/sw,box.clientHeight*.96/sh);box.style.fontSize=(base*ratio)+'cqw'}
  })
 };
 const img=w.document.querySelector('.artwork'),button=w.document.querySelector('.print'),status=w.document.querySelector('.status');
 let artworkReady=false;
 const ready=()=>{
  if(artworkReady)return;artworkReady=true;
  try{restoreCertificateArtwork(img);fit();button.disabled=false;status.textContent='';}
  catch(err){console.error('Certificate artwork restoration failed',err);failed();}
 };
 const failed=()=>{button.disabled=true;status.textContent='Certificate artwork could not be loaded. Close this tab and try again.';};
 button.addEventListener('click',()=>{fit();w.focus();w.print()});
 img.addEventListener('load',ready);img.addEventListener('error',failed);
 if(img.complete){if(img.naturalWidth)ready();else failed()}
 w.addEventListener('resize',fit);w.addEventListener('beforeprint',fit);
 fit();
}


