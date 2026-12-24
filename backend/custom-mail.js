let mailMode='weekly'
const customMail={data:null,busy:false,loading:false,error:'',notice:'',selected:new Set(),subject:'',message:'',scheduled:'',search:'',id:null}
const customMailActive=()=>typeof page!=='undefined'&&page===6&&mailMode==='custom'
function mailModeTabs(){
 return '<div class="mail-tabs" role="group" aria-label="Mailout type">'+['weekly','custom'].map((v,i)=>'<button type="button" aria-pressed="'+(mailMode===v)+'" class="'+(mailMode===v?'selected':'')+'" onclick="setMailMode(\''+v+'\')" '+(customMail.busy||weeklyLive.sending||weeklyLive.changing?'disabled':'')+'>'+['Weekly reports','Custom mailouts'][i]+'</button>').join('')+'</div>'
}
function setMailMode(v){
 if(customMail.busy||weeklyLive.sending||weeklyLive.changing||mailMode===v)return
 mailMode=v;teacherView();if(v==='custom')loadCustomMail();else loadWeeklyPreview()
}
function customMailUpdate(data){
 customMail.data=data;const allowed=new Set(data.students.map(s=>s.uid))
 for(const uid of customMail.selected)if(!allowed.has(uid))customMail.selected.delete(uid)
 if(data.groups)live.groups=data.groups
}
async function loadCustomMail(){
 const w=customMail;if(w.busy||w.loading)return
 w.loading=true;w.error='';if(customMailActive())teacherView()
 try{customMailUpdate(await request('custom-mailouts',{action:'view'}))}
 catch(e){w.error=e.message}
 finally{w.loading=false;if(customMailActive())teacherView()}
}
function customMailGroups(){
 const map=new Map()
 for(const g of [{id:0,name:'Unassigned'},...(live.groups||[])])map.set(g.id,{...g,students:[]})
 for(const s of customMail.data?.students||[]){if(!map.has(s.classId))map.set(s.classId,{id:s.classId,name:'Class '+s.classId,students:[]});map.get(s.classId).students.push(s)}
 return [...map.values()].filter(g=>g.students.length).sort((a,b)=>a.id===0?1:b.id===0?-1:a.name.localeCompare(b.name))
}
function customMailSelection(){
 const w=customMail,e=escapeStop,q=w.search.trim().toLowerCase()
 return customMailGroups().filter(g=>!q||g.name.toLowerCase().includes(q)||g.students.some(s=>s.name.toLowerCase().includes(q))).map(g=>{
  const all=g.students.every(s=>w.selected.has(s.uid))
  const visible=g.students.filter(s=>!q||g.name.toLowerCase().includes(q)||s.name.toLowerCase().includes(q))
  return '<section class="custom-mail-group"><label class="custom-mail-group-head"><input type="checkbox" data-mail-group="'+g.id+'" '+(all?'checked ':'')+'aria-label="Select class '+e(g.name)+'" onchange="customMailSelectGroup('+g.id+',this.checked)"><strong>'+e(g.name)+'</strong><small>'+g.students.filter(s=>w.selected.has(s.uid)).length+'/'+g.students.length+'</small></label>'+visible.map(s=>'<label class="custom-mail-student"><input type="checkbox" data-mail-student="'+s.uid+'" '+(w.selected.has(s.uid)?'checked ':'')+'onchange="customMailSelectStudent('+s.uid+',this.checked)" aria-label="'+e(s.name)+'"><span>'+e(s.name)+'</span></label>').join('')+'</section>'
 }).join('')||'<p class="cw-muted">No matching eligible students.</p>'
}
function customMailSync(){
 const el=document.getElementById('custom-mail-count')
 if(el)el.textContent=customMail.selected.size+' student'+(customMail.selected.size===1?'':'s')+' selected'
 for(const g of customMailGroups()){
  const c=document.querySelector('[data-mail-group="'+g.id+'"]')
  if(c){const n=g.students.filter(s=>customMail.selected.has(s.uid)).length;c.checked=n===g.students.length;c.indeterminate=n>0&&n<g.students.length;c.closest('label').querySelector('small').textContent=n+'/'+g.students.length}
 }
 for(const c of document.querySelectorAll('[data-mail-student]'))c.checked=customMail.selected.has(Number(c.dataset.mailStudent))
}
function customMailSelectStudent(uid,checked){if(checked)customMail.selected.add(uid);else customMail.selected.delete(uid);customMail.id=null;customMailSync()}
function customMailSelectGroup(id,checked){for(const s of customMailGroups().find(g=>g.id===id)?.students||[]){if(checked)customMail.selected.add(s.uid);else customMail.selected.delete(s.uid)}customMail.id=null;customMailSync()}
function customMailSelectAll(checked){customMail.selected=new Set(checked?(customMail.data?.students||[]).map(s=>s.uid):[]);customMail.id=null;customMailSync()}
function customMailSearch(value){customMail.search=value;document.getElementById('custom-mail-recipient-list').innerHTML=customMailSelection();customMailSync()}
function customMailInput(key,value){customMail[key]=value;customMail.id=null}
const customMailDate=t=>new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Australia/Brisbane'}).format(new Date(t))
const customMailStatus=s=>({accepted:'Accepted',queued:'Pending',sending:'Sending',failed:'Failed',skipped:'Skipped',cancelled:'Cancelled',review:'Needs review'})[s]||s
function customMailHistory(){
 const w=customMail,e=escapeStop
 const rows=(w.data?.campaigns||[]).map(c=>{
  const x=c.counts,p=x.queued+x.sending,issues=x.failed+x.review,desc=p?(c.scheduled>Date.now()?'Scheduled':'Pending / sending'):issues?'Needs review':x.cancelled===c.total?'Cancelled':'Finished'
  return '<tr><td><button type="button" class="custom-mail-subject" onclick="customMailDetails(\''+c.id+'\')">'+e(c.subject)+'</button><small>'+e(c.creator)+'</small></td><td>'+e(customMailDate(c.scheduled))+'</td><td>'+c.total+'</td><td><strong>'+desc+'</strong><small>'+x.accepted+' accepted · '+p+' pending'+(issues?' · '+issues+' issue(s)':'')+(x.skipped?' · '+x.skipped+' skipped':'')+(x.cancelled?' · '+x.cancelled+' cancelled':'')+'</small></td><td>'+(x.queued?'<button type="button" onclick="cancelCustomMail(\''+c.id+'\')">Cancel pending</button>':'')+'</td></tr>'
 }).join('')
 return '<section class="box custom-mail-history"><div class="bar"><h3>Scheduled &amp; sent mailouts</h3>'+btn('Refresh','loadCustomMail()')+'</div>'+(rows?'<div class="custom-mail-history-scroll"><table><thead><tr><th>Subject</th><th>Scheduled (Brisbane)</th><th>Emails</th><th>Status</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div><small>Accepted means the email provider accepted the message, not confirmed inbox delivery. Shared email addresses receive one copy.</small>':'<p>No custom mailouts yet.</p>')+'</section>'
}
function customMailView(){
 const w=customMail,e=escapeStop
 if(!w.data)return '<section class="box"><p role="status">'+e(w.error||'Loading recipients…')+'</p>'+(!w.loading?btn('Retry','loadCustomMail()'):'')+'</section>'
 return '<section class="custom-mail-workspace"><div class="custom-mail-compose"><section class="box custom-mail-recipients"><h3>Recipients</h3><div class="bar"><button onclick="customMailSelectAll(true)" type="button">Select all</button><button onclick="customMailSelectAll(false)" type="button">Clear</button></div><input type="search" aria-label="Find recipients" placeholder="Find a student or class" value="'+e(w.search)+'" oninput="customMailSearch(this.value)"><div id="custom-mail-recipient-list" class="custom-mail-recipient-list">'+customMailSelection()+'</div><strong id="custom-mail-count">'+w.selected.size+' students selected</strong><small>Active, verified students who receive emails. Select a class or individual students.</small></section><form class="box custom-mail-editor" onsubmit="customMailSubmit(event)"><h3>Compose email</h3><label>Subject<input name="subject" required maxlength="200" value="'+e(w.subject)+'" oninput="customMailInput(\'subject\',this.value)"></label><label>Message<textarea name="message" rows="10" required maxlength="20000" oninput="customMailInput(\'message\',this.value)">'+e(w.message)+'</textarea></label><label>Schedule for later (Brisbane time)<input type="datetime-local" name="scheduled" value="'+e(w.scheduled)+'" onchange="customMailInput(\'scheduled\',this.value)"></label><div class="bar"><button class="blue" type="submit" value="now" '+(w.busy||!w.data.ready?'disabled':'')+'>Send now</button><button type="submit" value="schedule" '+(w.busy||!w.data.ready?'disabled':'')+'>Schedule send</button></div><p role="status">'+e(w.error||w.notice||(!w.data.ready?'Email delivery is not configured.':'')||(w.busy?'Saving mailout…':''))+'</p></form></div>'+customMailHistory()+'</section>'
}
async function customMailSubmit(event){
 event.preventDefault();const w=customMail;if(w.busy)return
 const schedule=event.submitter?.value==='schedule',scheduled=schedule?Date.parse(w.scheduled+'+10:00'):null
 if(!w.selected.size){w.error='Select at least one student.';teacherView();return}
 if(schedule&&(!Number.isFinite(scheduled)||scheduled<=Date.now())){w.error='Choose a future date and time in Brisbane.';teacherView();return}
 if(!confirm((schedule?'Schedule this email for '+customMailDate(scheduled):'Send this email now')+' to '+w.selected.size+' selected student(s)? Shared addresses receive one copy.'))return
 w.busy=true;w.error='';w.notice='';w.id??=crypto.randomUUID();teacherView()
 try{const data=await request('custom-mailouts',{action:'create',id:w.id,subject:w.subject,message:w.message,students:[...w.selected],scheduled,confirmed:true});customMailUpdate(data);w.notice=schedule?'Mailout scheduled.':'Mailout queued for delivery.';w.selected.clear();w.subject='';w.message='';w.scheduled='';w.id=null}
 catch(e){w.error=e.message}
 finally{w.busy=false;if(customMailActive())teacherView()}
}
async function cancelCustomMail(id){
 if(customMail.busy||!confirm('Cancel all unsent emails for this mailout? Emails already sent or sending cannot be recalled.'))return
 customMail.busy=true
 try{customMailUpdate(await request('custom-mailouts',{action:'cancel',id}));customMail.notice='Pending emails cancelled.'}
 catch(e){customMail.error=e.message}
 finally{customMail.busy=false;if(customMailActive())teacherView()}
}
async function customMailDetails(id){
 try{
  const d=await request('custom-mailouts',{action:'detail',id}),e=escapeStop
  if(!customMailActive())return
  cwModal('Mailout details','<h3>'+e(d.campaign.subject)+'</h3><p>'+e(customMailDate(d.campaign.scheduled))+' · Brisbane time</p><div class="custom-mail-message">'+e(d.campaign.message)+'</div><h3>Recipients</h3>'+d.recipients.map(r=>'<p><b>'+e(r.names.join(', '))+'</b> · '+e(customMailStatus(r.status))+(r.error?' · '+e(r.error):'')+'</p>').join(''))
 }catch(e){alert(e.message)}
}
