// Hub, Weekly Challenge and teacher planner. Private writing is separate from practice logs.
const cw={data:null,error:'',loading:false,seq:0,selected:null,drafts:new Map(),total:0,admin:null,term:null,review:null,drag:null,adminBusy:false}
const cwE=v=>escapeStop(v??'')
const cwDate=t=>new Date(t).toLocaleString('en-AU',{timeZone:'Australia/Brisbane',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})
const cwDay=t=>new Date(t+36000000).toISOString().slice(0,10)
const cwWords=s=>(s.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length
const cwColours=['#dceaff','#ddf5e7','#fff0c6','#fbe0ed','#ebe3ff','#ffe5ce','#d9f3f7','#e2ebf1','#e7efca','#f6ddec','#d9e4fe','#f8e3b9']
const cwSkill=k=>bank[k]?.name||'Skill'
const cwApi=(action,b={})=>request('community',{action,...b})
function cwMarked(body,marks,skills){
 const valid=marks.filter(x=>x.start>=0&&x.end<=body.length&&x.end>x.start&&skills.includes(x.skill))
 const bounds=[...new Set([0,body.length,...valid.flatMap(x=>[x.start,x.end])])].sort((a,b)=>a-b)
 let html=''
 for(let i=0;i<bounds.length-1;i++){
  const a=bounds[i],b=bounds[i+1],part=cwE(body.slice(a,b)),cover=valid.filter(x=>x.start<=a&&x.end>=b),starts=valid.filter(x=>x.start===a)
  const labels=[...new Set(cover.map(x=>skills.indexOf(x.skill)+1))]
  const marker=[...new Set(starts.map(x=>skills.indexOf(x.skill)+1))].map(n=>'<sup class=cw-mark-number style="background:'+cwColours[n-1]+'">'+n+'</sup>').join('')
  html+=cover.length?'<span class=cw-highlight style="background:'+cwColours[labels[0]-1]+';'+(labels.length>1?'border-bottom:2px solid #4f46a5;':'')+'" title="'+cwE(labels.map(n=>n+' '+cwSkill(skills[n-1])).join(', '))+'">'+marker+part+'</span>':part
 }
 return html||'<span class=cw-muted>Your annotated paragraph will appear here.</span>'
}
function cwLegend(skills){return '<div class=cw-legend>'+skills.map((k,i)=>'<span><i style="background:'+cwColours[i]+'">'+(i+1)+'</i>'+cwE(cwSkill(k))+'</span>').join('')+'</div>'}
async function cwLoad(view){
 if(!live||live.admin)return
 const seq=++cw.seq;cw.loading=true;cw.error='';draw(view)
 try{if(saving)await saving;const data=await cwApi('view');if(seq!==cw.seq)return;cw.data=data;cw.total=data.progress.total||0;for(const t of data.tasks){const d=cw.drafts.get(t.id);if(t.work?.submitted||d&&!d.dirty&&!d.busy&&t.work?.revision!==d.revision)cw.drafts.delete(t.id)}if(!data.tasks.some(t=>t.id===cw.selected))cw.selected=(data.tasks.find(t=>t.current)||data.tasks.at(-1))?.id??null}
 catch(e){if(seq===cw.seq)cw.error=e.message}
 finally{if(seq===cw.seq){cw.loading=false;if(mode===view)draw(view)}}
}
function openHub(){cwLoad('hub')}
function openWeeklyChallenge(){cwLoad('challenge')}
function cwStatus(){return cw.loading&&!cw.data?'<p role=status>Loading…</p>':cw.error?'<p role=alert>'+cwE(cw.error)+'</p>':''}
function cwTrifecta(p){
 const w=p?.current
 const checks=[['Skills practice',Math.min(w?.rounds||0,3)+' / 3 rounds',(w?.rounds||0)>=3],['Paragraph practice',Math.min(w?.paragraphs||0,1)+' / 1 paragraph',(w?.paragraphs||0)>=1],['Weekly Challenge',w?.submitted?'Submitted':'Submit annotated writing',!!w?.submitted]]
 return '<section class=cw-card><h3>Weekly Trifecta <small>+150 points</small></h3>'+(w?checks.map(([title,desc,done])=>'<div class=cw-check><i class="'+(done?'done':'')+'">'+(done?'✓':'○')+'</i><div><b>'+title+'</b><small>'+desc+'</small></div></div>').join(''):'<p class=cw-muted>No challenge scheduled this week.</p>')+'<div class=cw-streak><div><small>Current streak</small><b>'+Number(p?.streak||0)+' weeks</b></div><div><small>Personal best</small><b>'+Number(p?.best||0)+' weeks</b></div></div><small>Streak bonuses at 2, 4, 8 and 10 successful challenge weeks. Scheduled breaks do not count against you.</small></section>'
}
function cwHub(){
 const data=cw.data,p=data?.progress,current=data?.tasks.find(t=>t.current),posts=data?.posts||[],show=data?.showcased||[],ann=posts.filter(x=>x.kind==='announcement'),events=posts.filter(x=>x.kind==='event'),writers=show.filter(x=>x.writer)
 return studentTabs('hub')+'<div class=cw-hub><div class=cw-welcome><div><small>MR C’S SKILLS LAB</small><h1>Welcome, '+cwE(live.name.split(' ')[0])+'!</h1><p>Practise. Construct. Create.</p></div><div class=cw-points><small>All-time points</small><b>'+ (stats(allLog())[2]+lifetimeParagraphPoints()+cw.total).toLocaleString('en-AU')+'</b></div></div>'+cwStatus()+
 (ann.length?'<section class=cw-announcements>'+ann.map(a=>'<article class=cw-card><small>MESSAGE FROM MR C'+(a.pinned?' · PINNED':'')+'</small><h3>'+cwE(a.title)+'</h3><p class=cw-pre>'+cwE(a.body)+'</p></article>').join('')+'</section>':'')+
 '<div class=cw-grid><section class=cw-card cw-challenge-card><small>THIS WEEK</small><h2>Weekly Challenge</h2>'+(current?'<h3>'+cwE(current.title)+'</h3><p>'+cwE(current.genre)+' · '+current.spec.min+'–'+current.spec.max+' words · '+current.spec.skills.length+' skills</p><small>Closes '+cwDate(current.close)+'</small>':'<p>No challenge is scheduled right now.</p><small>Keep practising your writing skills.</small>')+'<div class=cw-actions>'+btn(current?(current.work?.submitted?'View submission':'Open challenge'):'Explore skills',current?'openWeeklyChallenge()':'draw(0)','blue')+'</div><small>+200 points for submission · +100 for teacher approval</small></section>'+cwTrifecta(p)+
 '<section class=cw-card><h3>🏆 Writer of the Week</h3>'+(writers.length?writers.map(w=>'<div class=cw-winner><b>'+cwE(w.first)+' · Year '+w.year+'</b><small>'+cwE(w.title)+'</small><p>'+cwE(w.note||'Congratulations on your writing!')+'</p></div>').join(''):'<p class=cw-muted>Our next featured writer will appear here.</p>')+'</section>'+
 '<section class=cw-card><h3>Upcoming events</h3>'+(events.length?events.map(e=>'<article class=cw-event><div class=cw-date><small>'+new Date(e.date+'T00:00:00Z').toLocaleString('en-AU',{month:'short',timeZone:'UTC'})+'</small><b>'+Number(e.date.slice(-2))+'</b></div><div><h4>'+cwE(e.title)+'</h4><small>'+cwE(e.time)+'</small><p class=cw-pre>'+cwE(e.body)+'</p>'+(e.link?'<a class=cw-link href="'+cwE(e.link)+'" target="_blank" rel="noopener noreferrer">Book tickets ↗</a><small class=cw-muted>Ask a parent or carer to book.</small>':'')+'</div></article>').join(''):'<p class=cw-muted>No upcoming events.</p>')+'</section></div>'+
 '<section class=cw-showcase><h2>Writing Showcase</h2><p class=cw-muted>Learn from our featured writers.</p>'+(show.some(w=>w.showcase)?show.filter(w=>w.showcase).map(w=>'<article class=cw-card><h3>'+cwE(w.first)+' · Year '+w.year+'</h3><small>'+cwE(w.title)+'</small><div class=cw-paper>'+cwMarked(w.body,w.marks,w.skills)+'</div>'+cwLegend(w.skills)+(w.note?'<p><b>Mr C:</b> '+cwE(w.note)+'</p>':'')+'</article>').join(''):'<div class=cw-card><p class=cw-muted>Selected student writing will appear here when Mr C publishes it.</p></div>')+'</section></div>'
}
function cwKey(id){return 'skillsChallenge:'+live.uid+':'+id}
function cwPersist(draft){try{localStorage.setItem(cwKey(draft.id),JSON.stringify({revision:draft.revision,body:draft.body,marks:draft.marks}))}catch{}}
function cwForget(draft){try{localStorage.removeItem(cwKey(draft.id))}catch{}}
function cwGetDraft(task){
 if(cw.drafts.has(task.id))return cw.drafts.get(task.id)
 const w=task.work||{revision:0,body:'',marks:[]},draft={id:task.id,revision:w.revision,body:w.body,marks:w.marks,dirty:false,busy:null,timer:null,status:'Saved',selection:[0,0],submitted:w.submitted}
 if(!w.submitted){try{const backup=JSON.parse(localStorage.getItem(cwKey(task.id))||'null');if(backup&&typeof backup.body==='string'&&Array.isArray(backup.marks)){if(backup.revision===draft.revision){draft.body=backup.body;draft.marks=backup.marks;draft.dirty=true;draft.status='Local draft recovered';}else{draft.recovery=backup;draft.status='Another device saved a newer version. Local copy retained.'}}}catch{}}
 cw.drafts.set(task.id,draft);if(draft.dirty&&task.current)cwSchedule(draft)
 return draft
}
function cwTask(){return cw.data?.tasks.find(t=>t.id===cw.selected)}
function cwCurrentDraft(){const t=cwTask();return t?cwGetDraft(t):null}
function cwChooseTask(id){cw.selected=Number(id);draw('challenge')}
function cwSelect(){const el=document.getElementById('cw-writing'),d=cwCurrentDraft();if(el&&d)d.selection=[el.selectionStart,el.selectionEnd]}
function cwInput(el){
 const d=cwCurrentDraft();if(!d||d.submitted)return
 const old=d.body,next=el.value
 let prefix=0,suffix=0;while(prefix<old.length&&prefix<next.length&&old[prefix]===next[prefix])prefix++
 while(suffix<old.length-prefix&&suffix<next.length-prefix&&old[old.length-1-suffix]===next[next.length-1-suffix])suffix++
 const oldEnd=old.length-suffix,delta=next.length-old.length
 d.marks=d.marks.flatMap(x=>x.end<=prefix?[x]:x.start>=oldEnd?[{...x,start:x.start+delta,end:x.end+delta}]:[])
 d.body=next;cwSelect();cwSchedule(d);cwRefreshEditor()
}
function cwAnnotate(k){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitted)return
 cwSelect();const [start,end]=d.selection
 if(end<=start||!d.body.slice(start,end).trim()){d.status='Highlight some writing first, then choose a skill number.';cwRefreshEditor();return}
 if(!d.marks.some(m=>m.skill===k&&m.start===start&&m.end===end))d.marks.push({skill:k,start,end})
 cwSchedule(d);cwRefreshEditor()
}
function cwRemoveMark(i){const d=cwCurrentDraft();if(!d||d.submitted)return;d.marks.splice(i,1);cwSchedule(d);cwRefreshEditor()}
function cwRefreshEditor(){
 const t=cwTask(),d=cwCurrentDraft();if(!t||!d||mode!=='challenge')return
 const set=(id,html)=>{const el=document.getElementById(id);if(el)el.innerHTML=html}
 set('cw-annotated',cwMarked(d.body,d.marks,t.spec.skills))
 set('cw-count',cwWords(d.body)+' words · target '+t.spec.min+'–'+t.spec.max)
 set('cw-status',cwE(d.status))
 set('cw-skill-list',cwSkills(t,d))
 set('cw-mark-list',cwMarkList(t,d))
 const submit=document.getElementById('cw-submit');if(submit)submit.disabled=d.submitting||!t.current||!t.spec.skills.every(k=>d.marks.some(m=>m.skill===k))||cwWords(d.body)<t.spec.min||cwWords(d.body)>t.spec.max
}
function cwSchedule(d){d.dirty=true;d.status='Saving draft…';cwPersist(d);clearTimeout(d.timer);d.timer=setTimeout(()=>cwSave(d),700)}
async function cwSave(d){
 clearTimeout(d.timer)
 if(d.busy){await d.busy;if(d.dirty&&!d.conflict)return cwSave(d);return !d.dirty}
 if(!d.dirty||d.submitted)return true
 if(d.conflict)return false
 const body=d.body,marks=JSON.parse(JSON.stringify(d.marks)),revision=d.revision
 d.busy=(async()=>{try{const out=await cwApi('draft',{id:d.id,revision,body,marks});d.revision=out.work.revision;d.dirty=d.body!==body||JSON.stringify(d.marks)!==JSON.stringify(marks);d.status=d.dirty?'Saving draft…':'Draft saved';if(d.dirty)cwPersist(d);else cwForget(d)}catch(e){d.status=e.message+' · Local copy retained';d.conflict=e.status===409;cwPersist(d)}})()
 await d.busy;d.busy=null;if(d.dirty&&!d.conflict&&d.status==='Saving draft…')return cwSave(d)
 if(cw.selected===d.id)cwRefreshEditor()
 return !d.dirty
}
async function cwSaveNow(){const d=cwCurrentDraft();if(d)await cwSave(d)}
async function cwSubmit(){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitting)return
 if(!confirm('Submit this paragraph and its annotations? You cannot edit it after submission.'))return
 d.submitting=true;cwRefreshEditor();const el=document.getElementById('cw-writing');if(el)el.readOnly=true
 try{
  if(!(await cwSave(d)))throw Error('Your draft could not be saved. Your local copy is retained.')
  const out=await cwApi('submit',{id:t.id,revision:d.revision,body:d.body,marks:d.marks});t.work=out.work;d.submitted=out.work.submitted;d.revision=out.work.revision;cwForget(d);cw.data.progress=out.progress;cw.total=out.progress.total;draw('challenge')
 }catch(e){d.status=e.message;cwPersist(d);if(el)el.readOnly=false}
 finally{d.submitting=false;cwRefreshEditor()}
}
function cwSkills(t,d){return t.spec.skills.map((k,i)=>'<button type=button class=cw-skill onpointerdown="if(event.pointerType===\'mouse\')event.preventDefault()" onclick="cwAnnotate('+k+')" '+(d.submitted||!t.current?'disabled':'')+'><i style="background:'+cwColours[i]+'">'+(i+1)+'</i><span>'+cwE(cwSkill(k))+'</span><span class=cw-tick>'+(d.marks.some(x=>x.skill===k)?'✓':'○')+'</span></button>').join('')}
function cwMarkList(t,d){return d.marks.map((x,i)=>'<span class=cw-chip><i style="background:'+cwColours[t.spec.skills.indexOf(x.skill)]+'">'+(t.spec.skills.indexOf(x.skill)+1)+'</i>'+cwE(d.body.slice(x.start,x.end).slice(0,80))+(d.submitted||!t.current?'':' <button type=button onclick="cwRemoveMark('+i+')" aria-label="Remove annotation">×</button>')+'</span>').join('')}
function cwChallenge(){
 const data=cw.data,t=cwTask(),top=studentTabs('challenge')+'<div class=bar><h2>Weekly Challenge</h2>'+btn('Refresh','openWeeklyChallenge()')+'</div>'+cwStatus()
 if(!t)return top+'<section class=cw-card><h3>No challenge available</h3><p>Mr C will publish the next challenge when it is ready.</p></section>'
 const d=cwGetDraft(t),w=t.work,locked=!!d.submitted||!!w?.submitted||!t.current
 return top+'<div class=cw-challenge-head><label>Challenge <select onchange="cwChooseTask(this.value)">'+data.tasks.map(x=>'<option value="'+x.id+'" '+(x.id===t.id?'selected':'')+'>'+cwE(x.term+' · Week '+(x.slot+1)+' · '+x.title)+(x.current?' (current)':'')+'</option>').join('')+'</select></label><small>Closes '+cwDate(t.close)+'</small></div>'+
 '<section class=cw-card><small>'+cwE(t.genre)+' · '+t.spec.min+'–'+t.spec.max+' words</small><h2>'+cwE(t.title)+'</h2><p class=cw-pre>'+cwE(t.spec.instructions)+'</p>'+(t.spec.image?'<img class=cw-stimulus src="'+cwE(t.spec.image)+'" alt="Writing stimulus">':'')+'</section>'+
 '<div class=cw-writing-grid><section class=cw-card><h3>Required skills</h3><p class=cw-muted>Highlight text in your paragraph, then click its numbered skill. A passage can carry more than one skill.</p><div id=cw-skill-list>'+cwSkills(t,d)+'</div></section><section class=cw-card><h3>Your paragraph</h3>'+(d.recovery?'<details><summary>Recover local copy</summary><textarea readonly rows=5>'+cwE(d.recovery.body)+'</textarea><small>Copy any missing text into the current version.</small></details>':'')+
 '<textarea id=cw-writing rows=12 maxlength=15000 aria-label="Your challenge paragraph" '+(locked?'readonly':'oninput="cwInput(this)" onselect="cwSelect()" onkeyup="cwSelect()" onclick="cwSelect()"')+' placeholder="Write your paragraph here…">'+cwE(d.body)+'</textarea><div class=cw-writing-meta><small id=cw-count>'+cwWords(d.body)+' words · target '+t.spec.min+'–'+t.spec.max+'</small><small id=cw-status role=status>'+cwE(d.status)+'</small></div>'+
 '<div class=cw-mobile-skills><small>Highlight text, then select a skill number:</small><div>'+t.spec.skills.map((k,i)=>'<button type=button onpointerdown="if(event.pointerType===\'mouse\')event.preventDefault()" onclick="cwAnnotate('+k+')" title="'+cwE(cwSkill(k))+'" '+(locked?'disabled':'')+' style="background:'+cwColours[i]+'">'+(i+1)+'</button>').join('')+'</div></div><h4>Annotated preview</h4><div class=cw-paper id=cw-annotated>'+cwMarked(d.body,d.marks,t.spec.skills)+'</div><div id=cw-mark-list class=cw-mark-list>'+cwMarkList(t,d)+'</div>'+
 (locked?'<div class=cw-submitted>'+(d.submitted?'✓ Submitted · 200 points'+(w?.approved?' · 100 approval bonus':''):'Challenge closed')+'</div>'+(w?.feedback?'<p class=cw-pre><b>Mr C’s feedback:</b> '+cwE(w.feedback)+'</p>':''):'<div class=cw-actions>'+btn('Save draft','cwSaveNow()')+'<button id=cw-submit class=blue onclick="cwSubmit()" '+(!t.spec.skills.every(k=>d.marks.some(m=>m.skill===k))||cwWords(d.body)<t.spec.min||cwWords(d.body)>t.spec.max?'disabled':'')+'>Submit writing · +200 points</button></div>')+'</section></div>'
}
// Admin Hub and planner.
async function cwAdminLoad(){if(!live?.admin)return;cw.adminBusy=true;try{cw.admin=await cwApi('admin');if(!cw.admin.terms.some(t=>t.id===cw.term))cw.term=cw.admin.terms[0]?.id??null}catch(e){cw.error=e.message}finally{cw.adminBusy=false;if([7,8].includes(page))teacherView()}}
async function cwAdminAction(action,b={}){try{cw.adminBusy=true;const data=await cwApi(action,b);if(data.terms){cw.admin=data;if(!cw.admin.terms.some(t=>t.id===cw.term))cw.term=data.terms[0]?.id??null}if([7,8].includes(page))teacherView();return data}catch(e){alert(e.message);return null}finally{cw.adminBusy=false}}
function cwModal(title,html){const d=document.querySelector('dialog');d.innerHTML='<form method=dialog class=cw-close><button type=submit>Close</button></form><h2>'+cwE(title)+'</h2>'+html;if(!d.open)d.showModal();return d}
function cwField(label,name,value='',type='text',required=false){return '<label>'+cwE(label)+'<input type="'+type+'" name="'+name+'" value="'+cwE(value)+'" '+(required?'required':'')+'></label>'}
function cwArea(label,name,value='',rows=4){return '<label>'+cwE(label)+'<textarea name="'+name+'" rows="'+rows+'">'+cwE(value)+'</textarea></label>'}
function cwAdminHub(){
 const posts=cw.admin?.posts||[]
 return '<div class=cw-actions>'+btn('Add announcement',"cwPostEdit('announcement')",'blue')+btn('Add event',"cwPostEdit('event')",'blue')+btn('Refresh','cwAdminLoad()')+'</div>'+(cw.adminBusy&&!cw.admin?'<p>Loading…</p>':'')+'<div class=cw-grid>'+['announcement','event'].map(kind=>'<section class=cw-card><h3>'+(kind==='event'?'Upcoming events':'Announcements')+'</h3>'+posts.filter(p=>p.kind===kind).map(p=>'<article class=cw-admin-post><h4>'+cwE(p.title)+(p.pinned?' · Pinned':'')+'</h4>'+(p.date?'<small>'+cwE(p.date+' · '+p.time)+'</small>':'')+'<p class=cw-pre>'+cwE(p.body)+'</p>'+(p.link?'<small>'+cwE(p.link)+'</small>':'')+'<div class=cw-actions>'+btn('Edit',"cwPostEdit('"+kind+"',"+p.id+")")+btn('Delete','cwDeletePost('+p.id+')')+'</div></article>').join('')+(!posts.some(p=>p.kind===kind)?'<p class=cw-muted>No posts yet.</p>':'')+'</section>').join('')+'</div><section class=cw-card><h3>Writing Showcase and Writer of the Week</h3><p>Open a submitted Weekly Challenge and tick the showcase or writer checkbox. Multiple pieces can appear together. Private feedback is never published automatically.</p>'+btn('Review submissions','navigate(8)','blue')+'</section>'
}
function cwPostEdit(kind,id=null){
 const p=cw.admin?.posts.find(x=>x.id===id)||{}
 cwModal(kind==='event'?'Upcoming event':'Announcement','<form class=cw-form onsubmit="cwSavePost(event,\''+kind+'\','+(id||'null')+')">'+cwField('Title','title',p.title,'text',true)+cwArea('Description','body',p.body)+(kind==='event'?cwField('Date','date',p.date,'date',true)+cwField('Time','time',p.time)+cwField('Ticket Tailor / booking link (optional)','link',p.link,'url'):'')+'<label class=cw-inline><input type=checkbox name=pinned '+(p.pinned?'checked':'')+'> Pin to top</label><button class=blue>Save</button></form>')
}
async function cwSavePost(event,kind,id){event.preventDefault();const f=event.currentTarget,fd=new FormData(f),data=Object.fromEntries(fd);data.pinned=fd.has('pinned');const r=await cwAdminAction('post',{kind,id,data});if(r)document.querySelector('dialog').close()}
async function cwDeletePost(id){if(confirm('Remove this post from The Hub?'))await cwAdminAction('delete-post',{id})}
function cwTermNew(){cwModal('New term planner','<form class=cw-form onsubmit="cwCreateTerm(event)">'+cwField('Term name','label','Term 1 · '+new Date().getFullYear(),'text',true)+cwField('First release date (Sunday)','start','','date',true)+'<small>Ten weekly slots, released Sunday 5 pm Brisbane time. Leave a slot unpublished for a break.</small><button class=blue>Create term</button></form>')}
async function cwCreateTerm(event){event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));const r=await cwAdminAction('term',data);if(r){cw.term=r.terms.find(t=>t.label===data.label&&cwDay(t.start)===data.start)?.id??r.terms[0].id;document.querySelector('dialog').close();teacherView()}}
function cwAdminChallenge(){
 const data=cw.admin,term=data?.terms.find(t=>t.id===cw.term)
 if(cw.review)return cwReviewView()
 const tasks=data?.tasks.filter(x=>x.term===cw.term)||[]
 const top='<div class=cw-actions>'+btn('New term','cwTermNew()','blue')+btn('Refresh','cwAdminLoad()')+(data?.terms.length?'<label>Term <select onchange="cw.term=Number(this.value);teacherView()">'+data.terms.map(t=>'<option value="'+t.id+'" '+(t.id===cw.term?'selected':'')+'>'+cwE(t.label)+'</option>').join('')+'</select></label>':'')+'</div>'
 if(!term)return top+'<div class=cw-card><h3>Plan your term</h3><p>Create a ten-week term to prepare and schedule challenges in advance.</p></div>'
 return top+'<section class=cw-card><div class=cw-planner-head><div><h3>'+cwE(term.label)+'</h3><small>'+tasks.length+' / 10 prepared · '+tasks.filter(c=>c.data.published).length+' scheduled</small></div><small>Drag future rows to reorder · arrows work on touchscreens</small></div><div class=cw-planner>'+Array.from({length:10},(_,i)=>{
  const t=tasks.find(x=>x.slot===i),release=term.start+i*604800000,closed=release+604800000<=data.at,future=release>data.at,locked=t?.locked||closed
  return '<div class=cw-plan-row '+(future?'draggable=true ondragstart="cw.drag='+i+';event.dataTransfer.setData(\'text/plain\',\''+i+'\')" ondragover="event.preventDefault()" ondrop="cwDrop(event,'+i+')"':'')+'><span class=cw-grip>'+ (future?'⠿':'·')+'</span><div class=cw-week><b>W'+(i+1)+'</b><small>'+cwDay(release)+'</small></div><div class=cw-plan-title><b>'+cwE(t?.data.title||'Empty slot')+'</b><small>'+(t?cwE(t.data.genre)+' · '+t.data.skills.length+' skills · '+(t.data.published?(future?'Scheduled':closed?'Closed':'Live'):'Draft'):'Not prepared')+'</small></div><div class=cw-plan-actions>'+(t?btn('Submissions ('+t.submissions+')','cwOpenReview('+t.id+')'):'')+(!locked?btn(t?'Edit':'Create','cwTaskEdit('+i+')',t?'':'blue'):'')+(future?btn('↑','cwMove('+i+',-1)')+btn('↓','cwMove('+i+',1)'):'')+'</div></div>'
 }).join('')+'</div></section>'
}
async function cwReorder(from,to){
 const term=cw.admin?.terms.find(t=>t.id===cw.term);if(!term||from===to||to<0||to>9)return
 const list=Array.from({length:10},(_,i)=>cw.admin.tasks.find(t=>t.term===cw.term&&t.slot===i)?.id??null)
 const [x]=list.splice(from,1);list.splice(to,0,x);await cwAdminAction('reorder',{term:term.id,revision:term.revision,order:list})
}
function cwDrop(event,to){event.preventDefault();const from=cw.drag;cw.drag=null;if(Number.isInteger(from))cwReorder(from,to)}
function cwMove(from,delta){cwReorder(from,from+delta)}
function cwPicker(name,selected=[]){return '<div class=cw-picker>'+bank.slice(0,35).map((s,i)=>'<label><input type=checkbox name="'+name+'" value="'+i+'" '+(selected.includes(i)?'checked':'')+'>'+cwE(s.name)+'</label>').join('')+'</div>'}
function cwSpecInputs(prefix,v){return '<div class=cw-range>'+cwField('Minimum words',prefix+'min',v.min??80,'number',true)+cwField('Maximum words',prefix+'max',v.max??120,'number',true)+'</div>'+cwPicker(prefix+'skills',v.skills||[])}
function cwTaskEdit(slot,copyId=null){
 const old=cw.admin.tasks.find(t=>t.term===cw.term&&t.slot===slot),copy=cw.admin.tasks.find(t=>t.id===copyId),v=copy?.data||old?.data||{genre:'Narrative',min:80,max:120,skills:[],bands:{}}
 cwModal('Week '+(slot+1)+' · '+(old?'Edit challenge':'Create challenge'),'<form class=cw-form id=cw-task-form onsubmit="cwSaveTask(event,'+slot+','+(old?.revision??'null')+')">'+(!old&&cw.admin.tasks.length?'<label>Duplicate an existing challenge <select onchange="if(this.value)cwTaskEdit('+slot+',Number(this.value))"><option value="">Start from scratch</option>'+cw.admin.tasks.map(t=>'<option value="'+t.id+'" '+(t.id===copyId?'selected':'')+'>'+cwE(t.label+' · '+t.data.title)+'</option>').join('')+'</select></label>':'')+
 cwField('Title','title',v.title,'text',true)+'<label>Genre <select name=genre>'+['Narrative','Persuasive','Informative','Analytical'].map(x=>'<option '+(x===v.genre?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+cwArea('Writing instructions / stimulus','instructions',v.instructions,5)+
 '<label>Optional image (PNG, JPEG or WebP, under 350 KB)<input type=file name=image accept="image/png,image/jpeg,image/webp"></label>'+(v.image?'<label class=cw-inline><input type=checkbox name=removeImage> Remove existing image</label><img class=cw-stimulus src="'+cwE(v.image)+'" alt="Current stimulus">':'')+
 '<h3>Default requirements</h3>'+cwSpecInputs('',v)+'<details><summary>Different requirements by year band (optional)</summary>'+bands.map((b,i)=>{const o=v.bands?.[i],state=o?.enabled===false?'off':o?'custom':'inherit';return '<div class=cw-band-spec><label>Years '+b+' <select name="band'+i+'" onchange="this.closest(\'.cw-band-spec\').querySelector(\'.cw-override\').hidden=this.value!==\'custom\'"><option value=inherit '+(state==='inherit'?'selected':'')+'>Use default</option><option value=custom '+(state==='custom'?'selected':'')+'>Custom requirements</option><option value=off '+(state==='off'?'selected':'')+'>Not applicable</option></select></label><div class=cw-override '+(state==='custom'?'':'hidden')+'>'+cwSpecInputs('b'+i,o?.enabled===false?v:o||v)+'</div></div>'}).join('')+'</details><label class=cw-inline><input type=checkbox name=published '+(v.published?'checked':'')+'> Schedule this challenge for automatic release</label><div class=cw-actions><button class=blue>Save challenge</button>'+(old&&old.release>cw.admin.at?'<button type=button onclick="cwDeleteTask('+old.id+')">Delete future challenge</button>':'')+'</div></form>')
 document.querySelector('#cw-task-form').dataset.image=v.image||''
}
async function cwSaveTask(event,slot,revision){
 event.preventDefault();const form=event.currentTarget,fd=new FormData(form)
 const spec=p=>({min:Number(fd.get(p+'min')),max:Number(fd.get(p+'max')),skills:fd.getAll(p+'skills').map(Number)})
 const data={title:fd.get('title'),genre:fd.get('genre'),instructions:fd.get('instructions'),published:fd.has('published'),...spec(''),bands:{},image:fd.has('removeImage')?'':form.dataset.image}
 for(let i=0;i<5;i++){const state=fd.get('band'+i);if(state==='off')data.bands[i]={enabled:false};if(state==='custom')data.bands[i]=spec('b'+i)}
 const file=fd.get('image');if(file?.size){if(file.size>350000){alert('Choose an image under 350 KB.');return}data.image=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}
 const result=await cwAdminAction('task',{term:cw.term,slot,revision,data});if(result)document.querySelector('dialog').close()
}
async function cwDeleteTask(id){if(confirm('Delete this future challenge?')){const r=await cwAdminAction('delete-task',{id});if(r)document.querySelector('dialog').close()}}
async function cwOpenReview(id){try{cw.review=await cwApi('submissions',{id});teacherView()}catch(e){alert(e.message)}}
function cwCloseReview(){cw.review=null;teacherView()}
function cwReviewView(){
 const r=cw.review
 return '<div class=cw-actions>'+btn('← Term planner','cwCloseReview()')+btn('Refresh','cwOpenReview('+r.challenge.id+')')+'</div><h3>'+cwE(r.challenge.data.title)+' · '+r.rows.length+' submissions</h3>'+(!r.rows.length?'<p>No submissions yet.</p>':'')+r.rows.map(w=>{
  const key=w.student,skills=w.spec.skills
  return '<article class=cw-card cw-review" id="cw-review-'+key+'"><div class=cw-review-head><h3>'+cwE(w.name)+' · Year '+w.year+'</h3><small>'+cwDate(w.submitted)+' · '+cwWords(w.body)+' words</small></div><div class=cw-paper>'+cwMarked(w.body,w.marks,skills)+'</div>'+cwLegend(skills)+
  '<form class=cw-form onsubmit="cwReviewSave(event,'+key+')">'+cwArea('Private teacher feedback','feedback',w.feedback,3)+cwArea('Public showcase comment (optional)','publicNote',w.public_note,2)+
  '<div class=cw-review-flags><label class=cw-inline><input type=checkbox name=approved '+(w.approved?'checked disabled':'')+' onchange="cwReviewToggle(this,'+key+')"> Approve · +100 points</label><label class=cw-inline><input type=checkbox name=showcase '+(w.showcase?'checked':'')+' onchange="cwReviewToggle(this,'+key+')"> Showcase on The Hub</label><label class=cw-inline><input type=checkbox name=writer '+(w.writer?'checked':'')+' onchange="cwReviewToggle(this,'+key+')"> Writer of the Week</label></div><small>Only first name and year are shown publicly. Confirm permission before publishing; check writing for identifying details.</small><button class=blue>Save feedback</button><small class=cw-review-status role=status></small></form></article>'
 }).join('')
}
async function cwReviewSave(event,student){event.preventDefault();await cwReviewApply(event.currentTarget,student)}
async function cwReviewToggle(el,student){await cwReviewApply(el.form,student,el)}
async function cwReviewApply(form,student,changed){
 const row=cw.review.rows.find(x=>x.student===student),fd=new FormData(form),showcase=fd.has('showcase'),writer=fd.has('writer'),approved=!!row.approved||fd.has('approved')
 let permission=!!(row.showcase||row.writer)
 if((showcase||writer)&&!permission){permission=confirm('Confirm you have permission to publish this writing and it contains no identifying details.');if(!permission){if(changed)changed.checked=false;return}}
 if(approved&&!row.approved&&!confirm('Approve this submission and award 100 bonus points?')){if(changed)changed.checked=false;return}
 const status=form.querySelector('.cw-review-status');status.textContent='Saving…'
 try{await cwApi('review',{challenge:cw.review.challenge.id,student,feedback:fd.get('feedback'),publicNote:fd.get('publicNote'),approved,showcase,writer,permission});Object.assign(row,{feedback:fd.get('feedback'),public_note:fd.get('publicNote'),approved,showcase,writer});if(approved)form.elements.approved.disabled=true;status.textContent='Saved'}catch(e){status.textContent=e.message;if(changed)changed.checked=!changed.checked}
}
