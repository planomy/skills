// Admin Hub and planner.
async function cwAdminLoad(){if(!live?.admin)return;cw.adminBusy=true;try{cw.admin=await cwApi('admin');if(!cw.admin.terms.some(t=>t.id===cw.term))cw.term=cw.admin.terms[0]?.id??null}catch(e){cw.error=e.message}finally{cw.adminBusy=false;if(page===7)teacherView()}}
async function cwAdminAction(action,b={}){try{cw.adminBusy=true;const data=await cwApi(action,b);if(data.terms){cw.admin=data;if(!cw.admin.terms.some(t=>t.id===cw.term))cw.term=data.terms[0]?.id??null}if(page===7)teacherView();return data}catch(e){alert(e.message);return null}finally{cw.adminBusy=false}}
function cwModal(title,html,modal=true){const d=document.querySelector('dialog');if(d.open&&d.matches(':modal')!==modal)d.close();d.classList.remove('cw-task-dialog');d.innerHTML='<form method=dialog class=cw-close><button type=submit>Close</button></form><h2>'+cwE(title)+'</h2>'+html;if(!d.open){if(modal)d.showModal();else d.show()}return d}
function cwField(label,name,value='',type='text',required=false){return '<label>'+cwE(label)+'<input type="'+type+'" name="'+name+'" value="'+cwE(value)+'" '+(required?'required':'')+'></label>'}
function cwArea(label,name,value='',rows=4){return '<label>'+cwE(label)+'<textarea name="'+name+'" rows="'+rows+'">'+cwE(value)+'</textarea></label>'}
function cwHubReviewTarget(data){
 const released=(data?.tasks||[]).filter(t=>t.data.published&&t.release<=data.at).sort((a,b)=>b.release-a.release)
 return released.find(t=>data.at<t.close)||released.find(t=>t.submissions>0)||released[0]||null
}
function cwSubmissionTasks(data){
 return [...(data?.tasks||[]),...(cw.includeArchived?(data?.archivedTasks||[]):[])].filter(t=>t.submissions>0||(t.data.published&&t.release<=data.at)).sort((a,b)=>b.release-a.release||a.id-b.id)
}
async function cwLoadSubmissions(id=null,includeArchived=cw.includeArchived){
 if(!cwReviewCanLeave()){teacherView();return}
 cw.includeArchived=!!includeArchived
 const seq=cw.submissionSeq=(cw.submissionSeq||0)+1
 cw.submissionLoading=true;cw.submissionError='';teacherView()
 const active=()=>page===8&&seq===cw.submissionSeq
 try{
  const data=await cwApi('admin');if(!active())return
  cw.admin=data
  const choices=cwSubmissionTasks(data),target=choices.find(t=>t.id===id)||cwHubReviewTarget(data)||choices[0]
  if(!target){cw.review=null;return}
  const review=await cwApi('submissions',{id:target.id});if(!active())return
  if(review.groups&&typeof live!=='undefined')live.groups=review.groups
  cwPrepareReview(review,cw.review?.challenge.id===target.id)
 }catch(e){if(active())cw.submissionError=e.message}
 finally{if(active()){cw.submissionLoading=false;teacherView()}}
}
function cwArchivedFilter(){
 return cw.admin?.archivedTasks?.length?'<label class=cw-inline><input type=checkbox onchange="cwLoadSubmissions(null,this.checked)" '+(cw.includeArchived?'checked':'')+'> Include archived challenges</label>':''
}
function cwSubmissionsView(){
 const publications=studioReviewEntry()
 if(cw.submissionLoading)return publications+'<section class=cw-card><p role=status>Loading submissions…</p></section>'
 if(cw.submissionError)return publications+'<section class=cw-card><p role=alert>'+cwE(cw.submissionError)+'</p>'+btn('Retry','cwLoadSubmissions()')+'</section>'
 if(cw.review)return publications+cwReviewView()
 return publications+'<div class=cw-actions>'+btn('Refresh','cwLoadSubmissions()')+cwArchivedFilter()+'</div><section class=cw-card><h3>No weekly challenge submissions yet</h3></section>'
}
function cwAdminHub(){
 const posts=cw.admin?.posts||[]
 return '<div class=cw-actions>'+btn('Add announcement',"cwPostEdit('announcement')",'blue')+btn('Add event',"cwPostEdit('event')",'blue')+btn('Refresh','cwAdminLoad()')+'</div>'+(cw.adminBusy&&!cw.admin?'<p>Loading…</p>':'')+'<div class="cw-grid cw-admin-hub-grid">'+['announcement','event'].map(kind=>'<section class=cw-card><h3>'+(kind==='event'?'Upcoming events':'Announcements')+'</h3>'+posts.filter(p=>p.kind===kind).map(p=>'<article class=cw-admin-post><h4>'+cwE(p.title)+(p.pinned?' · Pinned':'')+'</h4>'+(p.date?'<small>'+cwE(p.date+' · '+p.time)+'</small>':'')+'<p class=cw-pre>'+cwE(p.body)+'</p>'+(p.link?'<small>'+cwE(p.link)+'</small>':'')+'<div class=cw-actions>'+btn('Edit',"cwPostEdit('"+kind+"',"+p.id+")")+btn('Delete','cwDeletePost('+p.id+')')+'</div></article>').join('')+(!posts.some(p=>p.kind===kind)?'<p class=cw-muted>No posts yet.</p>':'')+'</section>').join('')+'</div><section class=cw-hub-planner aria-label="Weekly Challenges"><h2>Weekly Challenges</h2>'+cwAdminChallenge()+cwArchivedChallenges()+'</section>'
}
function cwPostEdit(kind,id=null){
 const p=cw.admin?.posts.find(x=>x.id===id)||{}
 cwModal(kind==='event'?'Upcoming event':'Announcement','<form class=cw-form onsubmit="cwSavePost(event,\''+kind+'\','+(id||'null')+')">'+cwField('Title','title',p.title,'text',true)+cwArea('Description','body',p.body)+(kind==='event'?cwField('Date','date',p.date,'date',true)+cwField('Time','time',p.time)+cwField('Ticket Tailor / booking link (optional)','link',p.link,'url')+'<label>Flyer (optional)<input type=file name=flyerFile accept="image/png,image/jpeg,image/webp"></label><small>PNG, JPG or WebP. Larger images are compressed to 350 KB or less.</small>'+(p.hasFlyer?'<label class=cw-inline><input type=checkbox name=removeFlyer> Remove existing flyer</label><small>A flyer is currently attached. Choose a new image to replace it.</small>':''):'')+'<label class=cw-inline><input type=checkbox name=pinned '+(p.pinned?'checked':'')+'> Pin to top</label><button class=blue>Save</button><small role=status class=cw-post-status></small></form>')
}
async function cwSavePost(event,kind,id){
 event.preventDefault();const f=event.currentTarget,fd=new FormData(f),data=Object.fromEntries(fd),save=f.querySelector('button[type=submit],button.blue'),status=f.querySelector('.cw-post-status')
 if(save.disabled)return
 save.disabled=true;data.pinned=fd.has('pinned');delete data.flyerFile;delete data.removeFlyer
 try{
  const file=fd.get('flyerFile')
  if(kind==='event'&&file?.size){status.textContent='Preparing flyer…';data.flyer=(await cwImagePrepare(file)).data}
  else if(kind==='event'&&fd.has('removeFlyer'))data.flyer=null
  if(!f.isConnected||!f.closest('dialog')?.open)return
  status.textContent='Saving…';const r=await cwAdminAction('post',{kind,id,data})
  if(r&&f.isConnected)f.closest('dialog').close()
 }catch(e){status.textContent=e.message}
 finally{save.disabled=false;if(status.textContent==='Saving…')status.textContent=''}
}
async function cwDeletePost(id){if(confirm('Remove this post from Home?'))await cwAdminAction('delete-post',{id})}
function cwTermNew(){cwModal('New term planner','<form class=cw-form onsubmit="cwCreateTerm(event)">'+cwField('Term name','label','Term 1 · '+new Date().getFullYear(),'text',true)+cwField('First release date (Sunday)','start','','date',true)+'<small>Ten weekly slots, released Sunday 5 pm Brisbane time. Leave a slot unpublished for a break.</small><button class=blue>Create term</button></form>')}
async function cwCreateTerm(event){event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));const r=await cwAdminAction('term',data);if(r){cw.term=r.terms.find(t=>t.label===data.label&&cwDay(t.start)===data.start)?.id??r.terms[0].id;document.querySelector('dialog').close();teacherView()}}
function cwAddChallenge(){
 const data=cw.admin,term=data?.terms.find(t=>t.id===cw.term)
 if(!data)return
 const slots=term?Array.from({length:term.weeks},(_,i)=>i).filter(i=>!data.tasks.some(t=>t.term===term.id&&t.slot===i)&&term.start+i*604800000>data.at):[]
 cwModal('Add challenge','<form class=cw-form onsubmit="cwAddChoice(event)"><label>Release week <select name=slot><option value=current>Current week — publish now</option>'+slots.map(i=>'<option value="'+i+'">Week '+(i+1)+' · '+cwDay(term.start+i*604800000)+'</option>').join('')+'</select></label><small>Challenges close at 5 pm Brisbane time on Sunday.</small><button class=blue>Continue</button></form>')
}
async function cwAddChoice(event){
 event.preventDefault()
 const slot=new FormData(event.currentTarget).get('slot')
 if(slot!=='current'){cwTaskEdit(Number(slot));return}
 const r=await cwAdminAction('current-term')
 if(!r)return
 cw.term=r.currentTerm
 const term=r.terms.find(t=>t.id===cw.term),i=Math.floor((r.at-term.start)/604800000)
 const task=r.tasks.find(t=>t.term===term.id&&t.slot===i)
 teacherView()
 if(task?.locked){document.querySelector('dialog').close();alert('This week already has a challenge with student work or rewards.');return}
 cwTaskEdit(i)
}
function cwSelectedTasks(){return [...document.querySelectorAll('.cw-task-select:checked')].map(el=>Number(el.value))}
function cwUpdateSelection(){
 const boxes=[...document.querySelectorAll('.cw-task-select:not(:disabled)')],n=cwSelectedTasks().length,all=document.querySelector('#cw-select-all'),del=document.querySelector('#cw-delete-selected')
 if(all){all.checked=boxes.length>0&&n===boxes.length;all.indeterminate=n>0&&n<boxes.length}
 if(del){del.disabled=n===0;del.textContent='Delete selected ('+n+')'}
}
function cwSelectAll(el){document.querySelectorAll('.cw-task-select:not(:disabled)').forEach(box=>box.checked=el.checked);cwUpdateSelection()}
async function cwDeleteSelected(empty=false){
 const term=cw.admin?.terms.find(t=>t.id===cw.term);if(!term)return
 const ids=empty?[]:cwSelectedTasks()
 if(!empty&&!ids.length)return
 cwRemoveSelection(term,ids)
}
const cwCanPurge=()=>typeof live==='undefined'||!live||live.owner===true
function cwRemoveSelection(term,ids){
 const tasks=cw.admin.tasks.filter(t=>t.term===term.id),protectedCount=tasks.filter(t=>ids.includes(t.id)&&t.locked).length,removingTerm=tasks.length===ids.length
 const args=term.id+','+term.revision+','+JSON.stringify(ids)
 if(!protectedCount){
  if(confirm(removingTerm?'Delete this term and its unused challenges?':'Delete '+ids.length+' selected challenge(s)?'))cwRemoveConfirmed(term.id,term.revision,ids,'unused')
  return
 }
 cwModal('Remove '+ids.length+' challenge'+(ids.length===1?'':'s'),'<p>'+protectedCount+' selected challenge'+(protectedCount===1?' has':'s have')+' student work or rewards.</p><div class=cw-card><h3>Archive (recommended)</h3><p>Remove from the planner and public Hub. Student writing, feedback and points remain available. Unused challenges are deleted.</p><button type=button class=blue onclick="cwRemoveConfirmed('+args+',\'archive\')">Archive and remove</button></div>' +(cwCanPurge()?'<div class=cw-card><h3>Permanently delete</h3><p>Erase selected challenges, student writing, approvals, awards and associated points. This cannot be undone from bobblab.</p><button type=button class=cw-delete onclick="cwRemoveConfirmed('+args+',\'purge\')">Permanently delete</button></div>':''))
}
async function cwRemoveConfirmed(term,revision,ids,mode){
 if(cw.adminBusy||mode==='purge'&&!cwCanPurge())return
 const confirmation=mode==='purge'?prompt('This permanently deletes the selected challenges, their student work and points. Type DELETE to confirm.'):''
 if(mode==='purge'&&confirmation!=='DELETE')return
 const r=await cwAdminAction('delete-tasks',{term,revision,ids,mode,confirmation})
 if(r)document.querySelector('dialog')?.close()
}
function cwArchivedChallenges(){
 const tasks=cw.admin?.archivedTasks||[]
 if(!tasks.length)return ''
 return '<details class=cw-card><summary>Archived challenges ('+tasks.length+')</summary>'+tasks.map(t=>'<div class=cw-admin-post><b>'+cwE(t.data.title)+'</b><small> · '+cwDay(t.release)+' · '+t.submissions+' submissions</small><div class=cw-actions>'+(cwCanPurge()?btn('Permanently delete','cwPurgeArchived('+t.id+','+t.revision+')'):'')+'</div></div>').join('')+'</details>'
}
async function cwPurgeArchived(id,revision){
 if(!cwCanPurge()||cw.adminBusy||prompt('Permanently delete archived challenge, student writing, feedback and points? Type DELETE to confirm.')!=='DELETE')return
 await cwAdminAction('purge-archived',{id,revision,confirmation:'DELETE'})
}
function cwAdminChallenge(){
 const data=cw.admin,term=data?.terms.find(t=>t.id===cw.term)
 if(cw.adminBusy&&!data)return '<p role=status>Loading challenges…</p>'
 const tasks=data?.tasks.filter(x=>x.term===cw.term)||[]
 const top='<div class=cw-actions>'+btn('New term','cwTermNew()')+btn('Add challenge','cwAddChallenge()','blue')+(data?.terms.length?'<label>Term <select onchange="cw.term=Number(this.value);teacherView()">'+data.terms.map(t=>'<option value="'+t.id+'" '+(t.id===cw.term?'selected':'')+'>'+cwE(t.label)+'</option>').join('')+'</select></label>':'')+'</div>'
 if(!term)return top+'<div class=cw-card><h3>Plan your term</h3><p>Create a term to schedule challenges in advance, or add a challenge for this week.</p></div>'
 return top+'<section class=cw-card><div class=cw-planner-head><div><h3>'+cwE(term.label)+'</h3><small>'+tasks.length+' / '+term.weeks+' prepared · '+tasks.filter(c=>c.data.published).length+' scheduled</small></div><small>Drag future rows to reorder · arrows work on touchscreens</small></div><div class=cw-actions cw-bulk-actions>'+(tasks.length?'<label class=cw-inline><input id=cw-select-all type=checkbox onchange="cwSelectAll(this)" > Select all</label><button class=cw-delete id=cw-delete-selected disabled onclick="cwDeleteSelected()">Delete selected (0)</button>':'<button class=cw-delete onclick="cwDeleteSelected(true)">Delete term</button>')+'</div><div class=cw-planner>'+Array.from({length:term.weeks},(_,i)=>{
  const t=tasks.find(x=>x.slot===i),release=term.start+i*604800000,closed=release+604800000<=data.at,future=release>data.at,locked=t?.locked||closed
  return '<div class=cw-plan-row '+(future?'draggable=true ondragstart="cw.drag='+i+';event.dataTransfer.setData(\'text/plain\',\''+i+'\')" ondragover="event.preventDefault()" ondrop="cwDrop(event,'+i+')"':'')+'>'+(t?'<input class=cw-task-select type=checkbox value="'+t.id+'" aria-label="Select week '+(i+1)+' for deletion" onchange="cwUpdateSelection()" >':'<span></span>')+'<span class=cw-grip>'+ (future?'⠿':'·')+'</span><div class=cw-week><b>W'+(i+1)+'</b><small>'+cwDay(release)+'</small></div><div class=cw-plan-title><b>'+cwE(t?.data.title||'Empty slot')+'</b><small>'+(t?cwE(t.data.genre)+' · '+t.data.skills.length+' skills · '+(t.data.published?(future?'Scheduled':closed?'Closed':'Live'):'Draft'):'Not prepared')+'</small></div><div class=cw-plan-actions>'+(!locked?btn(t?'Edit':'Create','cwTaskEdit('+i+')',t?'':'blue'):'')+(future?btn('↑','cwMove('+i+',-1)')+btn('↓','cwMove('+i+',1)'):'')+'</div></div>'
 }).join('')+'</div></section>'
}
async function cwReorder(from,to){
 const term=cw.admin?.terms.find(t=>t.id===cw.term);if(!term||from===to||to<0||to>=term.weeks)return
 const list=Array.from({length:term.weeks},(_,i)=>cw.admin.tasks.find(t=>t.term===cw.term&&t.slot===i)?.id??null)
 const [x]=list.splice(from,1);list.splice(to,0,x);await cwAdminAction('reorder',{term:term.id,revision:term.revision,order:list})
}
function cwDrop(event,to){event.preventDefault();const from=cw.drag;cw.drag=null;if(Number.isInteger(from))cwReorder(from,to)}
function cwMove(from,delta){cwReorder(from,from+delta)}
// One matrix edits the effective requirements for every year band, including inherited values.
function cwMatrixDefaults(v){
 return bands.map((_,i)=>{const o=v.bands?.[i],enabled=o?.enabled!==false,s=enabled&&o?o:v;return {enabled,min:s.min??80,max:s.max??120,skills:[...(s.skills||[])]}})
}
function cwMatrixMarkup(v){
 const rows=cwMatrixDefaults(v),names=bands.map(b=>'Years '+b)
 const check=(attrs,label,checked)=>'<input type=checkbox '+attrs+' aria-label="'+cwE(label)+'" '+(checked?'checked':'')+'>'
 const num=(attrs,label,value)=>'<input type=number min=10 max=1500 step=1 '+attrs+' aria-label="'+cwE(label)+'" value="'+value+'">'
 const row=(label,all,cells)=>'<tr><th scope=row>'+label+'</th><td>'+all+'</td>'+cells.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>'
 const word=(label,key)=>row(label,num('data-all-word="'+key+'" onchange="cwMatrixAllWords(this)" placeholder="Mixed"',label+' for all years',rows.every(r=>r[key]===rows[0][key])?rows[0][key]:''),rows.map((r,i)=>num('data-word="'+key+'" data-band="'+i+'" onchange="cwMatrixUpdate(this.form)" required',label+' · '+names[i],r[key])))
 return '<div class=cw-matrix-scroll role=region aria-label="Skill and word requirements" tabindex=0><table class=cw-matrix><colgroup><col class=cw-matrix-skill><col class=cw-matrix-all>'+rows.map(()=>'<col class=cw-matrix-band>').join('')+'</colgroup><thead><tr><th scope=col>Skill / requirement</th><th scope=col>ALL</th>'+bands.map(b=>'<th scope=col>'+cwE(b.replace('–','/'))+'</th>').join('')+'</tr>'+
 row('Include year band',check('data-all-include onchange="cwMatrixAllInclude(this)"','Include all year bands',rows.every(r=>r.enabled)),rows.map((r,i)=>check('data-include="'+i+'" onchange="cwMatrixUpdate(this.form)"','Include '+names[i],r.enabled)))+
 word('Minimum words','min')+word('Maximum words','max')+row('Skills selected','<span class=cw-matrix-total title="Skills common to all included years">—</span>',rows.map((_,i)=>'<span class=cw-matrix-count data-count="'+i+'">0</span>'))+'</thead><tbody>'+
 bank.slice(0,35).map((s,k)=>row(cwE(s.name),check('data-all-skill="'+k+'" onchange="cwMatrixAllSkill(this)"',s.name+' · All years',rows.every(r=>r.skills.includes(k))),rows.map((r,i)=>check('data-skill="'+k+'" data-band="'+i+'" onchange="cwMatrixUpdate(this.form)"',s.name+' · '+names[i],r.skills.includes(k))))).join('')+'</tbody></table></div>'
}
function cwMatrixRows(form){
 return bands.map((_,i)=>({enabled:form.querySelector('[data-include="'+i+'"]').checked,min:Number(form.querySelector('[data-word=min][data-band="'+i+'"]').value),max:Number(form.querySelector('[data-word=max][data-band="'+i+'"]').value),skills:[...form.querySelectorAll('[data-skill][data-band="'+i+'"]:checked')].map(x=>Number(x.dataset.skill))}))
}
function cwMatrixUpdate(form){
 const rows=cwMatrixRows(form),included=rows.filter(r=>r.enabled)
 const allInclude=form.querySelector('[data-all-include]');allInclude.checked=included.length===rows.length;allInclude.indeterminate=included.length>0&&included.length<rows.length
 for(const el of form.querySelectorAll('[data-all-skill]')){const k=Number(el.dataset.allSkill),n=rows.filter(r=>r.skills.includes(k)).length;el.checked=n===rows.length;el.indeterminate=n>0&&n<rows.length}
 rows.forEach((r,i)=>{
  for(const el of form.querySelectorAll('[data-band="'+i+'"]'))el.disabled=!r.enabled
  const count=form.querySelector('[data-count="'+i+'"]');count.textContent=r.enabled?r.skills.length+' / 12':'—';count.classList.toggle('invalid',r.enabled&&(r.skills.length<1||r.skills.length>12))
 })
 for(const el of form.querySelectorAll('[data-all-word]')){const key=el.dataset.allWord;el.value=rows.every(r=>r[key]===rows[0][key])&&rows[0][key]>0?rows[0][key]:''}
 form.querySelector('.cw-matrix-total').textContent=included.length?included[0].skills.filter(k=>included.every(r=>r.skills.includes(k))).length:'—'
}
function cwMatrixAllSkill(el){for(const box of el.form.querySelectorAll('[data-skill="'+el.dataset.allSkill+'"]'))box.checked=el.checked;cwMatrixUpdate(el.form)}
function cwMatrixAllInclude(el){for(const box of el.form.querySelectorAll('[data-include]'))box.checked=el.checked;cwMatrixUpdate(el.form)}
function cwMatrixAllWords(el){if(!el.value)return;for(const box of el.form.querySelectorAll('[data-word="'+el.dataset.allWord+'"]'))box.value=el.value;cwMatrixUpdate(el.form)}
function cwMatrixPayload(rows){
 const included=rows.filter(r=>r.enabled)
 if(!included.length)throw Error('Include at least one year band.')
 for(let i=0;i<rows.length;i++){
  const r=rows[i];if(!r.enabled)continue
  if(!Number.isInteger(r.min)||!Number.isInteger(r.max)||r.min<10||r.max>1500||r.max<r.min)throw Error('Years '+bands[i]+': set a valid word range (10–1,500).')
  if(r.skills.length<1||r.skills.length>12)throw Error('Years '+bands[i]+': choose 1–12 distinct skills.')
 }
 const base=included[0],out={min:base.min,max:base.max,skills:[...base.skills],bands:{}}
 rows.forEach((r,i)=>{if(!r.enabled)out.bands[i]={enabled:false};else if(r.min!==base.min||r.max!==base.max||r.skills.length!==base.skills.length||r.skills.some(k=>!base.skills.includes(k)))out.bands[i]={min:r.min,max:r.max,skills:[...r.skills],enabled:true}})
 return out
}
const cwImageLimit=350000
function cwImageRead(file){
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read the image.'));r.readAsDataURL(file)})
}
async function cwImagePrepare(file){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Copy or choose a PNG, JPEG or WebP image.')
 if(file.size>40*1024*1024)throw Error('This image is too large to process. Choose a smaller image.')
 const original=await cwImageRead(file),img=new Image()
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Could not open this image.'));img.src=original})
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 if(!ctx)throw Error('Image compression is unavailable in this browser.')
 let scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
 for(let attempt=0;attempt<12;attempt++){
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale))
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height)
  // Even a small source may contain EXIF, GPS or textual metadata. Always
  // draw the pixels into a new image instead of sending the original file.
  if(attempt===0&&file.size<=cwImageLimit){
   const fresh=await new Promise(resolve=>canvas.toBlob(resolve,file.type,.9))
   if(fresh&&fresh.size<=cwImageLimit)return {data:await cwImageRead(fresh),size:fresh.size,compressed:false}
  }
  ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over'
  for(const quality of [.86,.72,.56]){
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality))
   const result=blob?.type==='image/webp'?blob:await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
   if(result&&result.size<=cwImageLimit)return {data:await cwImageRead(result),size:result.size,compressed:true}
  }
  scale*=.78
 }
 throw Error('Could not reduce this image to 350 KB. Try a smaller image.')
}
function cwImageMarkup(){
 return '<div class=cw-image-field><label for=cw-image-file>Optional image (PNG, JPEG or WebP, under 350 KB)</label><div class=cw-image-paste tabindex=0 role=group aria-label="Paste challenge image"><input id=cw-image-file type=file name=image accept="image/png,image/jpeg,image/webp" onchange="cwImagePick(this.form,this.files[0]);this.value=null"><small>Click here and paste an image (⌘V / Ctrl+V), or choose a file. Large images are automatically compressed.</small></div><div class=cw-image-result><img class=cw-image-preview alt="Challenge image preview" hidden><div><small class=cw-image-status role=status aria-live=polite></small><button class=cw-image-remove type=button onclick="cwImageRemove(this.form)" hidden>Remove image</button></div></div></div>'
}
function cwImageRender(form,message=''){
 const image=form.dataset.image||'',preview=form.querySelector('.cw-image-preview'),remove=form.querySelector('.cw-image-remove')
 if(image)preview.src=image;else preview.removeAttribute('src')
 preview.hidden=!image;remove.hidden=!image&&!form._cwImageBusy
 form.querySelector('.cw-image-status').textContent=message
 form.querySelector('#cw-task-save').disabled=!!form._cwImageBusy
}
function cwImageRemove(form){
 form._cwImageSeq=(form._cwImageSeq||0)+1;form._cwImageBusy=false;form.dataset.image=''
 cwImageRender(form,'Image removed.')
}
async function cwImagePick(form,file){
 if(!file)return
 const seq=form._cwImageSeq=(form._cwImageSeq||0)+1
 form._cwImageBusy=true;cwImageRender(form,'Preparing image…')
 try{
  const result=await cwImagePrepare(file)
  if(!form.isConnected||seq!==form._cwImageSeq)return
  form.dataset.image=result.data;form._cwImageBusy=false
  cwImageRender(form,(result.compressed?'Compressed to ':'Image ready · ')+Math.ceil(result.size/1000)+' KB')
 }catch(e){
  if(!form.isConnected||seq!==form._cwImageSeq)return
  form._cwImageBusy=false;cwImageRender(form,e.message)
 }
}
function cwPasteImage(event){
 const items=Array.from(event.clipboardData?.items||[])
 const file=items.find(x=>x.kind==='file'&&x.type.startsWith('image/'))?.getAsFile()||Array.from(event.clipboardData?.files||[]).find(x=>x.type.startsWith('image/'))
 if(!file)return
 event.preventDefault();cwImagePick(event.currentTarget,file)
}
function cwTaskEdit(slot,copyId=null){
 const term=cw.admin.terms.find(t=>t.id===cw.term),current=term.start+slot*604800000<=cw.admin.at
 const old=cw.admin.tasks.find(t=>t.term===cw.term&&t.slot===slot),copy=cw.admin.tasks.find(t=>t.id===copyId),v=copy?.data||old?.data||{genre:'Narrative',min:80,max:120,skills:[],bands:{}}
 cwModal('Week '+(slot+1)+' · '+(old?'Edit challenge':'Create challenge'),'<form class=cw-form id=cw-task-form onpaste="cwPasteImage(event)" onsubmit="cwSaveTask(event,'+slot+','+(old?.revision??'null')+')">'+(!old&&cw.admin.tasks.length?'<label>Duplicate an existing challenge <select onchange="if(this.value)cwTaskEdit('+slot+',Number(this.value))"><option value="">Start from scratch</option>'+cw.admin.tasks.map(t=>'<option value="'+t.id+'" '+(t.id===copyId?'selected':'')+'>'+cwE(t.label+' · '+t.data.title)+'</option>').join('')+'</select></label>':'')+
 cwField('Title','title',v.title,'text',true)+'<label>Genre <select name=genre>'+['Narrative','Persuasive','Informative','Analytical'].map(x=>'<option '+(x===v.genre?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+cwArea('Writing instructions / stimulus','instructions',v.instructions,5)+
 cwImageMarkup()+
 '<h3>Requirements by year band</h3>'+cwMatrixMarkup(v)+'<label class=cw-inline><input type=checkbox name=published '+((old?v.published:current||v.published)?'checked':'')+'> '+(current?'Publish immediately':'Schedule this challenge for automatic release')+'</label><div class=cw-actions><button id=cw-task-save class=blue>Save challenge</button>'+(old?'<button type=button onclick="cwDeleteTask('+old.id+')">Delete challenge</button>':'')+'</div></form>')
 const form=document.querySelector('#cw-task-form');form.dataset.image=v.image||'';form.closest('dialog').classList.add('cw-task-dialog');form.closest('dialog').scrollTop=0;cwMatrixUpdate(form);cwImageRender(form,v.image?'Current image':'')
}
async function cwSaveTask(event,slot,revision){
 event.preventDefault();const form=event.currentTarget;if(form._cwImageBusy)return;const fd=new FormData(form)
 let requirements;try{requirements=cwMatrixPayload(cwMatrixRows(form))}catch(e){alert(e.message);return}
 const data={title:fd.get('title'),genre:fd.get('genre'),instructions:fd.get('instructions'),published:fd.has('published'),...requirements,image:form.dataset.image||''}

 const result=await cwAdminAction('task',{term:cw.term,slot,revision,data});if(result)document.querySelector('dialog').close()
}
function cwDeleteTask(id){const term=cw.admin.terms.find(t=>t.id===cw.term);if(term)cwRemoveSelection(term,[id])}
