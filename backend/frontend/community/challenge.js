function cwKey(id){return 'skillsChallenge:'+live.uid+':'+id}
function cwPersist(draft){
 try{
  const saved=JSON.stringify({revision:draft.revision,body:draft.body,marks:draft.marks}),key=cwKey(draft.id)
  localStorage.setItem(key,saved);draft.localSaved=localStorage.getItem(key)===saved
 }catch{draft.localSaved=false}
 return draft.localSaved
}
function cwRecoveryStatus(draft){return cwPersist(draft)?'Local copy retained':'NOT SAVED — keep this page open and download a copy of your writing.'}
function cwDownloadDraft(){
 const d=cwCurrentDraft();if(!d)return
 const url=URL.createObjectURL(new Blob([d.body],{type:'text/plain;charset=utf-8'})),a=document.createElement('a')
 a.href=url;a.download='bobblab-challenge-draft.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
async function cwCanLeave(){
 for(const d of cw.drafts.values()){
  if(d.submitting){alert('Please wait for your submission to finish.');return false}
  if(d.dirty&&!(await cwSave(d))){
   if(!confirm(d.localSaved?'Your draft has not reached the server. Leave this screen with a local copy saved on this device?':'Your draft is NOT saved. Stay here to download a copy or retry saving. Leave anyway?'))return false
  }
 }
 return true
}
function cwForget(draft){try{localStorage.removeItem(cwKey(draft.id))}catch{}}
function cwGetDraft(task){
 if(cw.drafts.has(task.id))return cw.drafts.get(task.id)
 const w=task.work||{revision:0,body:'',marks:[]},draft={id:task.id,revision:w.revision,body:w.body,marks:w.marks,dirty:false,busy:null,timer:null,status:'Saved',selection:[0,0],submitted:w.submitted}
 if(!w.submitted){try{const backup=JSON.parse(localStorage.getItem(cwKey(task.id))||'null');if(backup&&typeof backup.body==='string'&&Array.isArray(backup.marks)){if(backup.revision===draft.revision){draft.body=backup.body;draft.marks=backup.marks;draft.dirty=true;draft.localSaved=true;draft.status='Local draft recovered';}else{draft.recovery=backup;draft.status='Another device saved a newer version. Local copy retained.'}}}catch{}}
 cw.drafts.set(task.id,draft);if(draft.dirty&&task.current)cwSchedule(draft)
 return draft
}
function cwTask(){return cw.data?.tasks.find(t=>t.id===cw.selected)}
function cwCurrentDraft(){const t=cwTask();return t?cwGetDraft(t):null}
async function cwChooseTask(id){if(!await cwCanLeave()){const select=document.querySelector('.cw-challenge-head select');if(select)select.value=String(cw.selected);return}cw.selected=Number(id);cw.original=null;cwDrawChallenge();cwAcknowledgeFeedback()}
function cwSelect(){const el=document.getElementById('cw-writing'),d=cwCurrentDraft();if(el&&d)d.selection=[el.selectionStart,el.selectionEnd]}
function cwWordMeter(body,spec){
 const count=cwWords(body),below=count<spec.min,over=count>spec.max
 return {count,tone:below||over?'red':'green',label:below?(spec.min-count)+' '+(spec.min-count===1?'word':'words')+' to go':over?(count-spec.max)+' '+(count-spec.max===1?'word':'words')+' over maximum':count===spec.max?'Maximum reached ✓':'Minimum reached ✓',detail:count+' / '+spec.max+' words'}
}
function cwWordMeterHTML(body,spec){
 const m=cwWordMeter(body,spec)
 return '<div class=cw-word-meter><strong id=cw-word-go class="cw-word-go '+m.tone+'" role=status aria-live=polite>'+m.label+'</strong><span id=cw-word-total>'+m.detail+'</span></div>'
}
function cwWordMeterRefresh(body,spec){
 const m=cwWordMeter(body,spec),go=document.getElementById('cw-word-go'),total=document.getElementById('cw-word-total')
 if(go){go.className='cw-word-go '+m.tone;if(go.textContent!==m.label)go.textContent=m.label}
 if(total&&total.textContent!==m.detail)total.textContent=m.detail
}
function cwInput(el,event){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitted||d.submitting||!t.current)return
 const old=d.body,next=el.value
 // Do not accept incomplete IME composition as a saved editing operation.
 if(event?.isComposing){cwEditorRefresh('cw-writing',next,cwShiftRanges(d.marks,old,next),t.spec.skills);return}
 const count=cwWords(next),previous=cwWords(old)
 if(count>t.spec.max&&count>previous){
  // Reject the attempted insertion/paste without losing the existing text or marks.
  let start=0,end=0
  while(start<old.length&&start<next.length&&old[start]===next[start])start++
  while(end<old.length-start&&end<next.length-start&&old[old.length-1-end]===next[next.length-1-end])end++
  el.value=old;el.setSelectionRange(start,old.length-end);cwSelect()
  d.limitMessage='Maximum '+t.spec.max+' words — extra words were not added.'
  cwRefreshEditor();return
 }
 d.limitMessage=''
 if(next===old){cwSelect();cwRefreshEditor();return}
 d.marks=cwShiftRanges(d.marks,old,next)
 d.body=next;cwSelect();cwSchedule(d);cwRefreshEditor()
}
function cwAnnotate(k){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitted)return
 cwSelect();const [start,end]=d.selection
 if(end<=start||!d.body.slice(start,end).trim()){d.status='Highlight some writing first, then choose a skill number.';cwRefreshEditor();return}
 if(!d.marks.some(m=>m.skill===k&&m.start===start&&m.end===end)){if(d.marks.length>=100){d.status='Up to 100 annotations allowed.';cwRefreshEditor();return}d.marks.push({skill:k,start,end})}
 cwSchedule(d);cwRefreshEditor()
}
function cwRemoveMark(i){const d=cwCurrentDraft();if(!d||d.submitted)return;d.marks.splice(i,1);cwSchedule(d);cwRefreshEditor()}
function cwRefreshEditor(){
 const t=cwTask(),d=cwCurrentDraft();if(!t||!d||!cwChallengeActive())return
 const set=(id,html)=>{const el=document.getElementById(id);if(el)el.innerHTML=html}
 cwEditorRefresh('cw-writing',d.body,d.marks,t.spec.skills)
 cwWordMeterRefresh(d.body,t.spec)
 set('cw-count',cwWords(d.body)+' words · target '+t.spec.min+'–'+t.spec.max)
 set('cw-status',cwE(d.limitMessage||d.status))
 set('cw-skill-list',cwSkills(t,d))
 set('cw-mark-list',cwMarkList(t,d))
 const submit=document.getElementById('cw-submit');if(submit)submit.disabled=d.submitting||!t.current||!t.spec.skills.every(k=>d.marks.some(m=>m.skill===k))||cwWords(d.body)<t.spec.min||cwWords(d.body)>t.spec.max
}
function cwSchedule(d){d.dirty=true;d.status=cwPersist(d)?'Saving draft…':'Saving draft… (no device backup)';clearTimeout(d.timer);d.timer=setTimeout(()=>cwSave(d),700)}
async function cwSave(d){
 clearTimeout(d.timer)
 if(d.busy){await d.busy;if(d.dirty&&!d.conflict)return cwSave(d);return !d.dirty}
 if(!d.dirty||d.submitted)return true
 if(d.conflict)return false
 const body=d.body,marks=JSON.parse(JSON.stringify(d.marks)),revision=d.revision
 d.busy=(async()=>{try{const out=await cwApi('draft',{id:d.id,revision,body,marks});d.revision=out.work.revision;d.dirty=d.body!==body||JSON.stringify(d.marks)!==JSON.stringify(marks);d.status=d.dirty?'Saving draft…':'Draft saved';if(d.dirty)cwPersist(d);else{cwForget(d);d.localSaved=false}}catch(e){d.status=e.message+' · '+cwRecoveryStatus(d);d.conflict=e.status===409}})()
 await d.busy;d.busy=null;if(d.dirty&&!d.conflict&&d.status==='Saving draft…')return cwSave(d)
 if(cw.selected===d.id)cwRefreshEditor()
 return !d.dirty
}
async function cwSaveNow(){const d=cwCurrentDraft();if(d)await cwSave(d)}
async function cwSubmit(){
 const d=cwCurrentDraft(),t=cwTask();if(!d||!t||d.submitting)return
 if(!confirm('Submit this paragraph and its annotations? Confirm that it contains no real names, addresses, school names, contact details or other identifying information. You cannot edit it after submission.'))return
 d.submitting=true;cwRefreshEditor();const el=document.getElementById('cw-writing');if(el)el.readOnly=true
 try{
  if(!(await cwSave(d)))throw Error('Your draft could not be saved. '+cwRecoveryStatus(d))
  const out=await cwApi('submit',{id:t.id,revision:d.revision,body:d.body,marks:d.marks});t.work=out.work;d.submitted=out.work.submitted;d.revision=out.work.revision;cwForget(d);cw.data.progress=out.progress;cw.total=out.progress.total;cwDrawChallenge()
 }catch(e){d.status=e.message+' · '+cwRecoveryStatus(d);if(el)el.readOnly=false}
 finally{d.submitting=false;cwRefreshEditor()}
}
function cwSkills(t,d){return t.spec.skills.map((k,i)=>'<button type=button class=cw-skill onpointerdown="if(event.pointerType===\'mouse\')event.preventDefault()" onclick="cwAnnotate('+k+')" '+(d.submitted||!t.current?'disabled':'')+'><i style="background:'+cwColours[i]+'">'+(i+1)+'</i><span>'+cwE(cwSkill(k))+'</span><span class=cw-tick>'+(d.marks.some(x=>x.skill===k)?'✓':'○')+'</span></button>').join('')}
function cwMarkList(t,d){return d.marks.map((x,i)=>'<span class=cw-chip><i style="background:'+cwColours[t.spec.skills.indexOf(x.skill)]+'">'+(t.spec.skills.indexOf(x.skill)+1)+'</i>'+cwE(d.body.slice(x.start,x.end).slice(0,80))+(d.submitted||!t.current?'':' <button type=button onclick="cwRemoveMark('+i+')" aria-label="Remove annotation">×</button>')+'</span>').join('')}
function cwChallenge(){
 const data=cw.data,t=cwTask(),top=studentTabs('challenge')+'<div class=bar style="justify-content:flex-end">'+btn('Refresh','openWeeklyChallenge()')+'</div>'+cwStatus()
 if(!t)return top+'<section class=cw-card><h3>No challenge available</h3><p>The next challenge will appear when it is ready.</p></section>'
 const d=cwGetDraft(t),w=t.work,locked=!!d.submitted||!!w?.submitted||!t.current,returned=w?.returned,showReturned=!!returned&&cw.original!==t.id
 return top+'<div class=cw-challenge-head><label>Challenge <select onchange="cwChooseTask(this.value)">'+data.tasks.map(x=>'<option value="'+x.id+'" '+(x.id===t.id?'selected':'')+'>'+cwE(x.term+' · Week '+(x.slot+1)+' · '+x.title)+(x.archived?' (archived)':x.work?.returned?' (feedback available)':x.current?' (current)':'')+'</option>').join('')+'</select></label><small>'+(t.archived?'Archived':'Closes '+cwDate(t.close))+'</small></div>'+
 '<section class=cw-card><small>'+cwE(t.genre)+' · '+t.spec.min+'–'+t.spec.max+' words</small><h2>'+cwE(t.title)+'</h2><p class=cw-pre>'+cwE(t.spec.instructions)+'</p>'+((t.spec.imageUrl||t.spec.image)?'<img class=cw-stimulus decoding="async" src="'+cwE(t.spec.imageUrl||t.spec.image)+'" alt="Writing stimulus">':'')+'</section>'+
 '<div class=cw-writing-grid><section class=cw-card><h3>Required skills</h3><p class=cw-muted>Highlight text in your paragraph, then click its numbered skill. A passage can carry more than one skill.</p><div id=cw-skill-list>'+cwSkills(t,d)+'</div></section><section class=cw-card><h3>Your paragraph</h3>'+(d.recovery?'<details><summary>Recover local copy</summary><textarea readonly rows=5>'+cwE(d.recovery.body)+'</textarea><small>Copy any missing text into the current version.</small></details>':'')+
  (locked?'<div class=cw-return-toolbar>'+(returned?'<b>Feedback returned '+cwDate(returned.at)+'</b>'+btn(showReturned?'View original':'View marked work','cw.original='+(showReturned?t.id:'null')+';cwDrawChallenge()'):'')+'</div><div class=cw-paper>'+ (showReturned?cwVisual(returned.body,returned.marks,t.spec.skills,returned.bold,returned.comments):cwMarked(d.body,d.marks,t.spec.skills))+'</div>'+(showReturned?cwNotes(returned.body,returned.comments):''):cwWordMeterHTML(d.body,t.spec)+cwEditor('cw-writing',d.body,d.marks,t.spec.skills,[],[],'oninput="cwInput(this,event)" oncompositionend="cwInput(this)" onselect="cwSelect()" onkeyup="cwSelect()" onclick="cwSelect()"'))+'<div class=cw-writing-meta>'+(locked?'<small id=cw-count>'+cwWords(d.body)+' words · target '+t.spec.min+'–'+t.spec.max+'</small>':'<small id=cw-status role=status>'+cwE(d.limitMessage||d.status)+'</small>')+'</div>'+
 (locked?'':'<div class=cw-mobile-skills><small>Highlight text, then select a skill number:</small><div>'+t.spec.skills.map((k,i)=>'<button type=button onpointerdown="if(event.pointerType===\'mouse\')event.preventDefault()" onclick="cwAnnotate('+k+')" title="'+cwE(cwSkill(k))+'" '+(locked?'disabled':'')+' style="background:'+cwColours[i]+'">'+(i+1)+'</button>').join('')+'</div></div>')+(locked?cwLegend(t.spec.skills):'<div id=cw-mark-list class=cw-mark-list>'+cwMarkList(t,d)+'</div>')+
 (locked?'<div class=cw-submitted>'+(d.submitted?(returned?'✓ Feedback available · 200 points':'✓ Submitted · 200 points')+(w?.approved?' · 100 approval bonus':''):'Challenge closed')+'</div>'+(w?.feedback?'<p class=cw-pre><b>Feedback:</b> '+cwE(w.feedback)+'</p>':''):'<div class=cw-actions>'+btn('Save draft','cwSaveNow()')+btn('Download draft','cwDownloadDraft()')+'<button id=cw-submit class=blue onclick="cwSubmit()" '+(!t.spec.skills.every(k=>d.marks.some(m=>m.skill===k))||cwWords(d.body)<t.spec.min||cwWords(d.body)>t.spec.max?'disabled':'')+'>Submit writing · +200 points</button></div>')+'</section></div>'
}
