function cwReviewCanLeave(){if(cw.reviewBusy||cw.review?.rows.some(w=>w.saving)){alert('Please wait for the current save to finish.');return false}return !cw.review?.rows.some(w=>w.dirty)||confirm('Leave this screen without saving all teacher feedback?')}
async function cwOpenReview(id){return cwLoadSubmissions(id)}
const cwReviewEmojis=['👊','💥','🧨','🔥','⚡','🎯','💯','👌','✅','👏','🙌','👍','🏆','⭐','😍','🤩','😎','😊','😁','😂','🤣','😱','😮','🤯','👀','🤔','🧐','💭','✏️','🔍','⚠️','❓','💡','🧠','🚀','✨','❤️','💙','💎']
const cwReviewEmojiNames=['Punch','Explosion','Dynamite','Fire','Lightning','Bullseye','Perfect','Excellent','Correct','Applause','Celebration','Thumbs up','Trophy','Star','Love it','Amazing','Cool','Smile','Grin','Laugh','Rolling laugh','Surprised','Wow','Mind blown','Look again','Thinking','Examine','Thought','Pencil','Inspect','Attention','Question','Idea','Brain','Rocket','Sparkles','Heart','Blue heart','Gem']
function cwReviewRow(student){return cw.review?.rows.find(x=>x.student===student)}
function cwReviewEdit(row){
 if(!row.edit){
  const saved=row.teacher_draft||row.teacher_returned
  row.edit=saved?JSON.parse(saved):{body:row.body,marks:row.marks.map(x=>({...x})),bold:[],comments:[],feedback:row.feedback||''}
 }
 return row.edit
}
function cwPrepareReview(review,preserve=false){
 const old=cw.reviewSelected
 cw.review=review;cw.reviewFilter=preserve?(cw.reviewFilter||'all'):'all';cw.reviewSort=preserve?(cw.reviewSort||'name'):'name';cw.reviewSelected=preserve?old:(review.rows.find(w=>!w.archived&&!w.returned_at)||review.rows.find(w=>!w.archived))?.student
 cwReviewNormalize()
}
function cwReviewVisibleRows(){
 const rows=(cw.review?.rows||[]).filter(w=>typeof classMatchesUid!=='function'||(w.classId!==undefined?classMatches(w):classMatchesUid(w.student))).filter(w=>cw.reviewFilter==='archived'?!!w.archived:!w.archived&&(cw.reviewFilter==='unmarked'?!w.returned_at:cw.reviewFilter==='returned'?!!w.returned_at:true))
 return rows.sort((a,b)=>cw.reviewSort==='year'?a.year-b.year||a.name.localeCompare(b.name):a.name.localeCompare(b.name))
}
function cwReviewNormalize(){const rows=cwReviewVisibleRows();if(!rows.some(w=>w.student===cw.reviewSelected))cw.reviewSelected=rows[0]?.student??null}
function cwReviewRender(){
 const list=document.querySelector('.cw-mark-list'),scroll=list?.scrollTop||0
 cwReviewNormalize();teacherView()
 const next=document.querySelector('.cw-mark-list');if(next)next.scrollTop=scroll
}
function cwReviewBlocked(){return cw.reviewBusy||cw.review?.rows.some(w=>w.saving)}
function cwReviewChoose(student){if(cwReviewBlocked())return;cw.reviewSelected=student;cwReviewRender()}
function cwReviewSetFilter(value){if(cwReviewBlocked())return;cw.reviewFilter=value;cwReviewRender()}
function cwReviewSetSort(value){if(cwReviewBlocked())return;cw.reviewSort=value;cwReviewRender()}
function cwReviewStep(delta){const rows=cwReviewVisibleRows(),i=rows.findIndex(w=>w.student===cw.reviewSelected);if(rows[i+delta])cwReviewChoose(rows[i+delta].student)}
function cwReviewFields(w){return w.fields??={feedback:cwReviewEdit(w).feedback||'',publicNote:w.public_note||'',approved:!!w.approved}}
function cwReviewFormInput(form,student){const w=cwReviewRow(student);if(!w||w.saving)return;const f=cwReviewFields(w);f.feedback=form.elements.feedback.value;f.publicNote=form.elements.publicNote.value;f.approved=!!w.approved||form.elements.approved.checked;cwReviewDirty(student)}
async function cwReviewFlag(el,student,flag){
 const row=cwReviewRow(student),value=el.checked
 if(!row||cwReviewBlocked()){el.checked=!!row?.[flag];return}
 let permission=false,replaceWriters=[]
 if(flag==='archived'&&value&&row.dirty){alert('Save the teacher feedback before archiving this submission.');el.checked=false;return}
 if(flag!=='archived'&&value){if(row.dirty){alert('Save your edited writing first, then approve the saved copy for publication.');el.checked=!!row[flag];return}permission=confirm('Publish the saved edited copy under the student’s pen name? Confirm it contains no identifying details and you have permission to publish it.');if(!permission){el.checked=!!row[flag];return}}
 if(flag==='writer'&&value){
  const others=cw.review.rows.filter(w=>w.writer&&w.student!==student).sort((a,b)=>a.student-b.student)
  if(others.length&&!confirm('Replace '+others.map(w=>w.name).join(', ')+' as Writer of the Week?')){el.checked=!!row[flag];return}
  replaceWriters=others.map(w=>w.student)
 }
 cw.reviewBusy=true;el.disabled=true
 try{
  const result=await cwApi('review-flags',{challenge:cw.review.challenge.id,student,flag,value,permission,replaceWriters,reviewRevision:row.review_revision})
  for(const f of result.flags){const w=cwReviewRow(f.student);if(!w)continue;Object.assign(w,{showcase:f.showcase,writer:f.writer,archived:f.archived,public_copy:f.published_copy?'approved':null});if(w.review_revision===f.priorRevision)w.review_revision=f.review_revision}
 }catch(e){alert(e.message)}
 finally{cw.reviewBusy=false;cwReviewRender()}
}
function cwReviewSkills(row){return [...new Set([...(row.spec?.skills||[]),...row.marks.map(x=>x.skill)])]}
function cwReviewDirty(student){const row=cwReviewRow(student);if(!row||row.saving)return;row.dirty=true;row.saveMessage='';const status=document.querySelector('#cw-review-'+student+' .cw-review-status');if(status)status.textContent='Unsaved changes'}
function cwReviewEditorUpdate(student){
 cwReviewDirty(student)
 const row=cwReviewRow(student),e=cwReviewEdit(row),id='cw-review-text-'+student
 cwEditorRefresh(id,e.body,e.marks,cwReviewSkills(row),e.bold,e.comments)
 const notes=document.getElementById('cw-review-notes-'+student);if(notes)notes.innerHTML=cwNotes(e.body,e.comments,student)
}
function cwReviewInput(el,student){
 const row=cwReviewRow(student),e=cwReviewEdit(row),old=e.body,next=el.value
 e.marks=cwShiftRanges(e.marks,old,next,true);e.bold=cwShiftRanges(e.bold,old,next,true);e.comments=cwShiftRanges(e.comments,old,next,true);e.body=next
 cwReviewEditorUpdate(student)
}
function cwInsertReviewEmoji(student,index){
 const el=document.getElementById('cw-review-text-'+student),row=cwReviewRow(student)
 if(!el||!row||row.saving)return
 const pos=el.selectionEnd,emoji=cwReviewEmojis[index],addition=(pos&&!/\s/u.test(el.value[pos-1])?' ':'')+emoji+(!el.value[pos]||/\s/u.test(el.value[pos])?'':' ')
 if(el.value.length+addition.length>30000)return
 el.setRangeText(addition,pos,pos,'end');cwReviewInput(el,student);el.focus()
}
function cwReviewBold(student){
 const el=document.getElementById('cw-review-text-'+student),row=cwReviewRow(student),e=cwReviewEdit(row),start=el.selectionStart,end=el.selectionEnd
 if(start===end||!e.body.slice(start,end).trim()){alert('Select the writing you want to mark in bold.');return}
 if(e.bold.some(x=>x.start<=start&&x.end>=end))e.bold=e.bold.flatMap(x=>x.end<=start||x.start>=end?[x]:[...(x.start<start?[{start:x.start,end:start}]:[]),...(x.end>end?[{start:end,end:x.end}]:[])])
 else if(e.bold.length<200)e.bold.push({start,end})
 e.bold=e.bold.filter(x=>e.body.slice(x.start,x.end).trim())
 cwReviewEditorUpdate(student);el.focus()
}
function cwReviewComment(student){
 const el=document.getElementById('cw-review-text-'+student),row=cwReviewRow(student),e=cwReviewEdit(row),start=el.selectionStart,end=el.selectionEnd
 if(start===end||!e.body.slice(start,end).trim()){alert('Select a word or passage to comment on.');return}
 const msg=prompt('Inline comment (visible only to the student after return):')
 if(msg?.trim()&&e.comments.length<100){e.comments.push({start,end,text:msg.trim().slice(0,500)});cwReviewEditorUpdate(student)}
 el.focus()
}
function cwRemoveReviewComment(student,i){const row=cwReviewRow(student),e=cwReviewEdit(row);e.comments.splice(i,1);cwReviewEditorUpdate(student)}
function cwReviewReset(student){
 const row=cwReviewRow(student),e=cwReviewEdit(row)
 if(!confirm('Reset the marked copy to the original student writing?'))return
 Object.assign(e,{body:row.body,marks:row.marks.map(x=>({...x})),bold:[],comments:[]});document.getElementById('cw-review-text-'+student).value=e.body;cwReviewEditorUpdate(student)
}
function cwReviewToolbar(student){
 return '<div class=cw-review-tools><button type=button class=cw-bold-tool onpointerdown="event.preventDefault()" onclick="cwReviewBold('+student+')"><b>B</b> Bold</button><button type=button onpointerdown="event.preventDefault()" onclick="cwReviewComment('+student+')">Comment</button><button type=button onclick="cwReviewReset('+student+')">Reset to original</button></div><div class=cw-emoji-toolbar aria-label="Feedback emojis">'+cwReviewEmojis.map((emoji,i)=>'<button type=button title="'+cwReviewEmojiNames[i]+'" aria-label="'+cwReviewEmojiNames[i]+'" onpointerdown="event.preventDefault()" onclick="cwInsertReviewEmoji('+student+','+i+')">'+emoji+'</button>').join('')+'</div>'
}
function cwReviewList(rows){
 const flag=(w,key,label)=>'<label class="cw-mark-flag" title="'+label+'"><input type=checkbox aria-label="'+label+' · '+cwE(w.name)+'" '+(w[key]?'checked ':'')+(cwReviewBlocked()?'disabled ':'')+'onchange="cwReviewFlag(this,'+w.student+',\''+key+'\')"></label>'
 return '<div class=cw-mark-list><div class=cw-mark-head><span>Student</span><span title="Showcase">📖</span><span title="Writer of the Week">🏆</span><span title="Archive / restore">📦</span></div>'+rows.map(w=>'<div class="cw-mark-row'+(w.student===cw.reviewSelected?' selected':'')+'"><button type=button class=cw-mark-name '+(w.student===cw.reviewSelected?'aria-current="true" ':'')+'onclick="cwReviewChoose('+w.student+')" title="'+cwE(w.name)+'"><b>'+cwE(w.name)+'</b><small>Y'+w.year+' · '+(w.dirty?'Unsaved':w.returned_at?'✓ Returned':w.teacher_draft?'Draft saved':'Unmarked')+'</small></button>'+flag(w,'showcase','Showcase')+flag(w,'writer','Writer of the Week')+flag(w,'archived',w.archived?'Restore submission':'Archive submission')+'</div>').join('')+(!rows.length?'<p class=cw-muted>No submissions in this filter.</p>':'')+'</div>'
}
function cwReviewView(){
 const r=cw.review,rows=cwReviewVisibleRows();cwReviewNormalize();const w=cwReviewRow(cw.reviewSelected),i=rows.findIndex(w=>w.student===cw.reviewSelected),scoped=r.rows.filter(w=>typeof classMatchesUid!=='function'||(w.classId!==undefined?classMatches(w):classMatchesUid(w.student))),active=scoped.filter(w=>!w.archived),returned=active.filter(w=>w.returned_at).length
 const filter='<select aria-label="Filter submissions" onchange="cwReviewSetFilter(this.value)">'+[['all','All active'],['unmarked','Unmarked'],['returned','Returned'],['archived','Archived']].map(([key,label])=>'<option value="'+key+'" '+((cw.reviewFilter||'all')===key?'selected':'')+'>'+label+'</option>').join('')+'</select><select aria-label="Sort submissions" onchange="cwReviewSetSort(this.value)"><option value=name '+(cw.reviewSort!=='year'?'selected':'')+'>Name</option><option value=year '+(cw.reviewSort==='year'?'selected':'')+'>Year</option></select>'
 const pager='<div class=cw-mark-pager><button type=button onclick="cwReviewStep(-1)" '+(i<=0?'disabled':'')+'>← Previous</button><small>'+(i+1)+' of '+rows.length+'</small><button type=button onclick="cwReviewStep(1)" '+(i>=rows.length-1?'disabled':'')+'>Next →</button></div>'
 const tasks=cwSubmissionTasks(cw.admin),options=tasks.some(t=>t.id===r.challenge.id)?tasks:[{id:r.challenge.id,data:r.challenge.data,submissions:r.rows.length},...tasks]
 const chooser='<label>Challenge <select aria-label="Select challenge" onchange="cwOpenReview(Number(this.value))">'+options.map(t=>'<option value="'+t.id+'" '+(t.id===r.challenge.id?'selected':'')+'>'+cwE(t.data.title||'Untitled challenge')+(t.release?' · '+cwDay(t.release):'')+(t.archived_at?' · Archived':'')+' · '+t.submissions+' submissions</option>').join('')+'</select></label>'
 return '<div class=cw-actions>'+chooser+btn('Refresh','cwOpenReview('+r.challenge.id+')')+cwArchivedFilter()+'</div><div class=cw-mark-title><h3>'+cwE(r.challenge.data.title)+' · '+r.rows.length+' submissions</h3><small>'+returned+' of '+active.length+' active returned</small></div>'+(r.rows.filter(w=>w.writer).length>1?'<p class=cw-mark-warning>Multiple legacy winners are selected. Uncheck the extras or select a new winner to keep only one.</p>':'')+(!r.rows.length?'<p>No weekly challenge submissions yet.</p>':'<div class=cw-mark-workspace><aside class=cw-mark-sidebar aria-label="Student submissions"><div class=cw-mark-filters>'+filter+'</div>'+cwReviewList(rows)+'</aside><div class=cw-mark-main>'+(w?pager+cwReviewArticle(w):'<section class=cw-card><p>No submissions in this filter.</p></section>')+'</div></div>')
}
function cwReviewArticle(w){
 const key=w.student,skills=cwReviewSkills(w),e=cwReviewEdit(w),fields=cwReviewFields(w)
 return '<article class=cw-card cw-review" id="cw-review-'+key+'"><div class=cw-review-head><h3>'+cwE(w.name)+' · Year '+w.year+'</h3><small>'+cwDate(w.submitted)+' · '+cwWords(w.body)+' words</small></div><div class=cw-review-returned id="cw-returned-'+key+'">'+(w.returned_at?'Returned '+cwDate(w.returned_at):'Awaiting feedback')+(w.archived?' · Archived':'')+'</div>'+
 '<form class=cw-form oninput="cwReviewFormInput(this,'+key+')" onsubmit="cwReviewSave(event,'+key+')">'+cwReviewToolbar(key)+cwEditor('cw-review-text-'+key,e.body,e.marks,skills,e.bold,e.comments,'oninput="cwReviewInput(this,'+key+')"',30000,'Marked copy of student writing')+'<div id="cw-review-notes-'+key+'">'+cwNotes(e.body,e.comments,key)+'</div>'+cwLegend(skills)+
 '<details class=cw-review-original><summary>Original student submission</summary><div class=cw-paper>'+cwMarked(w.body,w.marks,skills)+'</div></details>'+cwArea('Private teacher feedback','feedback',fields.feedback,3)+cwArea('Public showcase comment (optional)','publicNote',fields.publicNote,2)+
 '<div class=cw-review-flags><label class=cw-inline><input type=checkbox name=approved '+(fields.approved?'checked ':'')+(w.approved?'disabled':'')+'> Approve · +100 points</label>'+(w.showcase?'<span class=cw-mark-tag>📖 Showcase</span>':'')+(w.writer?'<span class=cw-mark-tag>🏆 Writer of the Week</span>':'')+'</div><small>Only the explicitly approved edited copy, pen name, avatar and public comment appear in the community. Private feedback stays private. Saving edits to published text hides it until approved again.</small>'+((w.showcase||w.writer)?'<div class=cw-actions><small>'+ (w.public_copy?'Published copy approved':'Not visible — approval required')+'</small><button type=button onclick="cwReviewRepublish('+key+')">Approve published copy</button></div>':'')+'<div class=cw-actions><button type=submit name=action value=draft>Save draft</button><button type=submit name=action value=return>Return to student</button><button class=blue type=submit name=action value=next>Return &amp; open next →</button></div><small class=cw-review-status role=status>'+cwE(w.saveMessage||(w.dirty?'Unsaved changes':''))+'</small></form></article>'
}
async function cwReviewRepublish(student){
 const w=cwReviewRow(student)
 if(!w||!(w.showcase||w.writer))return
 await cwReviewFlag({checked:true,disabled:false},student,w.showcase?'showcase':'writer')
}
async function cwReviewSave(event,student){
 event.preventDefault();const action=event.submitter?.value;await cwReviewApply(event.currentTarget,student,action==='return'||action==='next',action==='next')
}
async function cwReviewApply(form,student,send,advance=false){
 const row=cwReviewRow(student),e=cwReviewEdit(row);if(cwReviewBlocked())return
 const fd=new FormData(form),approved=!!row.approved||fd.has('approved'),before=cwReviewVisibleRows(),index=before.findIndex(w=>w.student===student)
 if(approved&&!row.approved&&!confirm('Approve this submission and award 100 bonus points?'))return
 const status=form.querySelector('.cw-review-status');status.textContent=send?'Returning…':'Saving…';row.saving=true
 const controls=[...form.querySelectorAll('button,textarea,input')],disabled=controls.map(b=>b.disabled);controls.forEach(b=>b.disabled=true)
 const feedback=fd.get('feedback'),publicNote=fd.get('publicNote'),annotation={body:e.body,marks:e.marks,bold:e.bold,comments:e.comments}
 try{
  const result=await cwApi('review',{challenge:cw.review.challenge.id,student,feedback,publicNote,approved,reviewRevision:row.review_revision,annotation,returnToStudent:send})
  e.feedback=feedback;Object.assign(row,{teacher_draft:JSON.stringify({...annotation,feedback}),review_revision:result.reviewRevision,returned_at:result.returnedAt,public_note:publicNote,public_copy:result.publishedCopy?'approved':null,approved,fields:{feedback,publicNote,approved}})
  if(send){row.feedback=feedback;row.teacher_returned=row.teacher_draft;document.getElementById('cw-returned-'+student).textContent='Returned '+cwDate(result.returnedAt)}
  row.dirty=false
  row.saveMessage=send?'Returned to student ✓':'Draft saved ✓'
  if(send&&advance){const next=[...before.slice(index+1),...before.slice(0,index)].find(w=>!w.returned_at&&!w.archived)||before[index+1];if(next)cw.reviewSelected=next.student}
 }catch(e){row.saveMessage=e.message;status.textContent=e.message}
 finally{row.saving=false;controls.forEach((b,i)=>b.disabled=disabled[i]);if(row.approved)form.elements.approved.disabled=true;cwReviewRender()}
}


