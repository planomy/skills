const authorQuestions=[
 ['genre','My favourite genre',['Adventure','Fantasy','Mystery','Humour','Poetry','Persuasive','Science fiction','Other']],
 ['favourite','My favourite author or book'],
 ['superpower','My writing superpower',['Creating characters','Plot twists','Making people laugh','Building suspense','Describing worlds','Writing dialogue','Imagining new worlds','Other']],
 ['inspiration','My biggest inspiration'],
 ['world','If I could live in any fictional world…'],
 ['project','My dream writing project'],
 ['threeWords','Three words that describe me as a writer'],
 ['bio','About me']
];
function authorPortrait(config,author,size=128){return config&&typeof avatarCanvas==='function'?avatarCanvas(config,'author-avatar',size):'<span class=author-fallback aria-hidden=true>'+cwE((author||'A').charAt(0))+'</span>'}
function authorAnswers(answers){return '<dl class=author-answers>'+authorQuestions.filter(([k])=>answers?.[k]).map(([k,label])=>'<div'+(k==='bio'?' class=author-bio':'')+'><dt>'+cwE(label)+'</dt><dd>'+cwE(answers[k])+'</dd></div>').join('')+'</dl>'}
function authorDialog(title,html){const d=cwModal(title,'<div class=author-dialog>'+html+'</div>');if(typeof avatarPaintAll==='function')avatarPaintAll(d);return d}
let authorEditState=null,authorBusy=false,penNameState=null,penNameBusy=false;
function penNamePanel(){
 const p=penNameState;if(!p)return '';
 const pending=p.status==='pending',returned=p.status==='returned',legacy=/-[0-9A-F]{6}$/.test(p.alias);
 return '<section class=pen-name-panel id=pen-name-panel><details '+(pending||returned||legacy?'open':'')+'><summary>'+(pending?'Pen name awaiting approval':returned?'Pen name needs a change':'Choose your own pen name')+'</summary>'+
 '<p>Your current pen name is <b>'+cwE(p.alias)+'</b>. Only an admin-approved name will appear on your books and profile.</p>'+
 (pending?'<p class=author-note>Requested: <b>'+cwE(p.requested)+'</b> · Awaiting approval</p><button type=button onclick="penNameAction(true)">Withdraw request</button>':
 '<form id=pen-name-form onsubmit="event.preventDefault();penNameAction(false)"><label for=pen-name-input>New pen name</label><input id=pen-name-input maxlength=32 minlength=3 required placeholder="e.g. MoonQuill" value="'+cwE(p.status==='approved'?'':p.requested)+'"><small>Make it creative! No real names, school names, birth years or contact details.</small>'+
 (returned&&p.note?'<p class=author-note>'+cwE(p.note)+'</p>':'')+
 '<label class=author-check><input type=checkbox id=pen-name-confirm required> I have not included personal information.</label><button type=submit class=blue>Request pen name</button></form>')+
 '<p id=pen-name-message role=status></p></details></section>';
}
async function penNameAction(withdraw){
 if(penNameBusy||!penNameState)return;
 const panel=document.getElementById('pen-name-panel');if(!panel)return;
 const msg=panel.querySelector('#pen-name-message'),name=panel.querySelector('#pen-name-input')?.value||'',acknowledged=!!panel.querySelector('#pen-name-confirm')?.checked;
 penNameBusy=true;panel.querySelectorAll('button,input').forEach(el=>el.disabled=true);
 try{
  const r=await studioApi(withdraw?'pen-name-withdraw':'pen-name-submit',{name,acknowledged,revision:penNameState.revision});penNameState=r.penName;
  if(panel.isConnected){panel.outerHTML=penNamePanel();const next=document.getElementById('pen-name-panel');next.querySelector('details').open=true;next.querySelector('#pen-name-message').textContent=withdraw?'Request withdrawn.':'Sent to admin for approval.'}
 }catch(e){if(panel.isConnected)msg.textContent=e.message}
 finally{penNameBusy=false;if(panel.isConnected)panel.querySelectorAll('button,input').forEach(el=>el.disabled=false)}
}
async function authorEditOpen(){
 if(authorBusy)return;authorDialog('My author profile','<p>Loading…</p>');authorBusy=true;
 try{const r=await studioApi('profile-get');authorEditState=r.profile;penNameState=r.penName;if(penNameState){studioState.alias=penNameState.alias;const aliasLabel=document.querySelector('.st-alias b');if(aliasLabel)aliasLabel.textContent=studioState.alias}if(document.querySelector('dialog')?.open&&document.querySelector('.author-dialog'))authorEditRender()}
 catch(e){if(document.querySelector('dialog')?.open)authorDialog('My author profile','<p role=alert>'+cwE(e.message)+'</p>')}
 finally{authorBusy=false}
}
function authorEditRender(message=''){
 const p=authorEditState,a=p.answers||{},locked=p.status==='pending',disabled=locked?' disabled':'';
 const label=p.status==='published'?'Published':locked?'Awaiting review':'Private draft';
 authorDialog('My author profile','<div class=author-heading>'+authorPortrait(live.avatar,studioState.alias)+'<div><h3>'+cwE(studioState.alias)+'</h3><span class=author-status>'+label+'</span></div></div>'+penNamePanel()+
 (p.note?'<p class=author-note>'+cwE(p.note)+'</p>':'')+(p.hasApproved&&p.status!=='published'?'<p>Your last approved profile is still visible.</p>':'')+
 '<form id=author-form onsubmit="event.preventDefault();authorEditSave(true)"><div class=author-fields>'+authorQuestions.map(([k,q,options])=>'<label'+(k==='bio'?' class=author-bio':'')+'>'+cwE(q)+(k==='bio'?'<span id=author-count>'+studioWords(a.bio||'')+' / 100 words</span><textarea name=bio rows=5 maxlength=1500 oninput="authorWordCount()"'+disabled+'>'+cwE(a.bio||'')+'</textarea>':options?'<select name="'+k+'"'+disabled+'><option value="">Choose one…</option>'+options.map(v=>'<option'+(a[k]===v?' selected':'')+'>'+cwE(v)+'</option>').join('')+'</select>':'<input name="'+k+'" maxlength=120 value="'+cwE(a[k]||'')+'"'+disabled+'>')+'</label>').join('')+'</div>'+
 '<p id=author-message role=status>'+cwE(message)+'</p><div class=author-actions>'+(locked?'<button type=button onclick="authorEditAction(\'profile-withdraw\')">Withdraw submission</button>':'<button type=button onclick="authorEditSave(false)">Save draft</button><button type=submit class=blue>Submit for review</button>')+(p.hasApproved?'<button type=button onclick="authorEditAction(\'profile-hide\')">Hide public profile</button>':'')+'</div></form>')
}
function authorWordCount(){const bio=document.querySelector('#author-form [name=bio]'),count=document.getElementById('author-count');if(!bio||!count)return;const n=studioWords(bio.value);count.textContent=n+' / 100 words';count.classList.toggle('over',n>100)}
async function authorEditSave(submit){
 if(authorBusy||!authorEditState)return;
 const form=document.getElementById('author-form'),answers=Object.fromEntries(new FormData(form)),msg=document.getElementById('author-message');
 if(studioWords(answers.bio||'')>100){msg.textContent='About me must be 100 words or fewer.';return}
 if(submit&&!confirm('Submit your profile? Make sure it contains no real names, school names or contact details.'))return;
 await authorEditAction(submit?'profile-submit':'profile-save',{answers,acknowledged:submit});
}
async function authorEditAction(action,extra={}){
 if(authorBusy||!authorEditState)return;
 if(action==='profile-hide'&&!confirm('Hide your public author profile?'))return;
 authorBusy=true;const form=document.getElementById('author-form');form?.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=true);
 try{authorEditState=(await studioApi(action,{revision:authorEditState.revision,...extra})).profile;if(form?.isConnected)authorEditRender(action==='profile-submit'?'Submitted for review.':'Saved.')}
 catch(e){if(form?.isConnected){document.getElementById('author-message').textContent=e.message;form.querySelectorAll('input,select,textarea,button').forEach(el=>el.disabled=authorEditState.status==='pending'&&!['BUTTON'].includes(el.tagName))}}
 finally{authorBusy=false}
}
async function discoverAuthor(i){
 const b=discoverBooks[i];if(!b?.real)return;
 const d=authorDialog('Meet the author','<p>Loading…</p>');
 try{const p=await studioApi('author-profile',{id:b.id});if(!d.open||!d.querySelector('.author-dialog'))return;authorDialog('Meet the author','<div class=author-heading>'+authorPortrait(p.avatar,p.author,192)+'<h3>'+cwE(p.author)+'</h3>'+(p.canFollow?'<button type=button id=author-follow-toggle data-work="'+b.id+'" aria-pressed="'+!!p.following+'" onclick="authorToggleFollow('+i+','+(!p.following)+')">'+(p.following?'✓ Following':'+ Follow')+'</button>':'')+'</div><p id=author-follow-status role=status></p>'+(p.answers?authorAnswers(p.answers):'<p>No author profile published yet.</p>')+'<h3>Published works</h3><div class=author-works>'+p.works.map(w=>'<button onclick="authorOpenWork('+Number(w.id)+')">'+discoverCover({...w,symbol:studioThemes.find(t=>t[0]===w.theme)?.[2]||'✦'})+'<span>'+cwE(w.title)+'</span></button>').join('')+'</div>')}
 catch(e){if(d.open&&d.querySelector('.author-dialog'))authorDialog('Meet the author','<p role=alert>'+cwE(e.message)+'</p>')}
}
async function authorToggleFollow(i,enabled){
 const b=discoverBooks[i],button=document.getElementById('author-follow-toggle');if(!b?.real||!button||Number(button.dataset.work)!==b.id||button.disabled)return;
 button.disabled=true;const status=document.getElementById('author-follow-status');
 try{const data=await followApi('set',{id:b.id,enabled});followApply(data);if(button.isConnected){button.textContent=data.isFollowing?'✓ Following':'+ Follow';button.setAttribute('aria-pressed',String(data.isFollowing));button.onclick=()=>authorToggleFollow(i,!data.isFollowing);if(status)status.textContent=''}}
 catch(e){if(status?.isConnected)status.textContent=e.message}
 finally{if(button.isConnected)button.disabled=false}
}
function authorOpenWork(id){document.querySelector('dialog')?.close();openDiscover(id)}
let authorReview={rows:[],selected:null,busy:false};
async function authorReviewOpen(){
 if(!live?.admin||authorReview.busy)return;
 authorReview.busy=true;authorReview.selected=null;authorDialog('Author profiles','<p>Loading…</p>');
 try{authorReview.rows=(await studioApi('profile-queue')).profiles;authorReviewRender()}
 catch(e){authorDialog('Author profiles','<p role=alert>'+cwE(e.message)+'</p>')}
 finally{authorReview.busy=false}
}
function authorReviewRender(message=''){
 if(!document.querySelector('dialog')?.open)return;
 const p=authorReview.rows.find(x=>x.id===authorReview.selected);
 authorDialog('Author profiles',(message?'<p role=alert>'+cwE(message)+'</p>':'')+(p?'<button onclick="authorReviewSelect(null)">← Profile queue</button><h3>'+cwE(p.studentName)+' · '+cwE(p.author)+'</h3>'+(p.status==='pending'?'<h3>Awaiting review</h3>'+authorAnswers(p.answers)+'<label class=author-check><input type=checkbox id=author-reviewed> I checked for suitability and personal information.</label><button class=blue onclick="authorReviewDecision(\'profile-approve\')">Approve profile</button><label>Private feedback<textarea id=author-note maxlength=1000 rows=3></textarea></label><button onclick="authorReviewDecision(\'profile-return\')">Return to draft</button>':'')+(p.approved?'<h3>Published profile</h3>'+authorAnswers(p.approved)+'<button onclick="authorReviewDecision(\'profile-remove\')">Remove public profile</button>':''):authorReview.rows.length?'<div class=author-review-list>'+authorReview.rows.map(x=>'<button onclick="authorReviewSelect('+x.id+')"><b>'+cwE(x.studentName)+'</b><small>'+cwE(x.author)+' · '+(x.status==='pending'?'Awaiting review':'Published')+'</small></button>').join('')+'</div>':'<p>No author profiles awaiting review or published yet.</p>'))
}
function authorReviewSelect(id){if(authorReview.busy)return;authorReview.selected=id;authorReviewRender()}
async function authorReviewDecision(action){
 const p=authorReview.rows.find(x=>x.id===authorReview.selected);if(!p||authorReview.busy)return;
 const reviewed=!!document.getElementById('author-reviewed')?.checked,note=document.getElementById('author-note')?.value||'';
 if(action==='profile-approve'&&!reviewed){alert('Tick the review confirmation first.');return}
 if(!confirm(action==='profile-approve'?'Publish this author profile?':action==='profile-return'?'Return this profile for editing?':'Remove this public profile?'))return;
 authorReview.busy=true;
 try{await studioApi(action,{id:p.id,revision:p.revision,reviewed,note});authorReview.rows=(await studioApi('profile-queue')).profiles;authorReview.selected=null;authorReviewRender()}
 catch(e){authorReviewRender(e.message)}
 finally{authorReview.busy=false}
}

let penNameReview={rows:[],selected:null,busy:false};
const penNameDialog=html=>authorDialog('Pen name requests','<div class=pen-name-review>'+html+'</div>');
const penNameDialogOpen=d=>d?.open&&!!d.querySelector('.pen-name-review');
async function penNameReviewOpen(){
 if(!live?.admin||penNameReview.busy)return;
 penNameReview.busy=true;penNameReview.selected=null;const d=penNameDialog('<p>Loading…</p>');
 try{penNameReview.rows=(await studioApi('pen-name-queue')).requests;if(penNameDialogOpen(d))penNameReviewRender()}
 catch(e){if(penNameDialogOpen(d))penNameDialog('<p role=alert>'+cwE(e.message)+'</p>')}
 finally{penNameReview.busy=false}
}
function penNameReviewSelect(id){if(penNameReview.busy)return;penNameReview.selected=id;penNameReviewRender()}
function penNameReviewRender(message=''){
 if(!penNameDialogOpen(document.querySelector('dialog')))return;
 const p=penNameReview.rows.find(r=>r.id===penNameReview.selected);
 penNameDialog((message?'<p role=status>'+cwE(message)+'</p>':'')+(p?
 '<button onclick="penNameReviewSelect(null)">← Pen name queue</button><h3>'+cwE(p.studentName)+'</h3><p>Current pen name: '+cwE(p.alias)+'</p><p>Requested pen name:</p><h2>'+cwE(p.requested)+'</h2><label class=author-check><input id=pen-name-reviewed type=checkbox> I checked this name for suitability, impersonation and personal information.</label><button class=blue onclick="penNameReviewDecision(true)">Approve pen name</button><label>Private feedback<textarea id=pen-name-note maxlength=1000 rows=3></textarea></label><button onclick="penNameReviewDecision(false)">Return for changes</button>':
 penNameReview.rows.length?'<div class=pen-name-queue>'+penNameReview.rows.map(r=>'<div class=pen-name-row><button type=button class=pen-name-detail onclick="penNameReviewSelect('+r.id+')" title="Review or return request"><b>'+cwE(r.studentName)+'</b><small>'+cwE(r.alias)+' → '+cwE(r.requested)+'</small></button><button type=button class="blue pen-name-approve" onclick="penNameReviewDecision(true,'+r.id+')">Approve</button></div>').join('')+'</div>':'<p>No pen names awaiting approval.</p>'));
}
async function penNameReviewDecision(approve,id=null){
 const direct=id!==null&&approve===true,p=penNameReview.rows.find(r=>r.id===(direct?id:penNameReview.selected)),d=document.querySelector('dialog');
 if(!live?.admin||!p||penNameReview.busy||!penNameDialogOpen(d))return;
 // The explicitly displayed name and Approve button are the administrator's review confirmation.
 const reviewed=direct||!!document.getElementById('pen-name-reviewed')?.checked,note=direct?'':document.getElementById('pen-name-note')?.value||'';
 if(approve&&!reviewed){alert('Tick the review confirmation first.');return}
 if(!direct&&!confirm(approve?'Approve this pen name for all public writing?':'Return this pen name for changes?'))return;
 penNameReview.busy=true;d.querySelectorAll('.pen-name-review button').forEach(b=>b.disabled=true);
 try{
  await studioApi(approve?'pen-name-approve':'pen-name-return',{id:p.id,revision:p.revision,reviewed,note});
  penNameReview.rows=penNameReview.rows.filter(r=>r.id!==p.id);penNameReview.selected=null;
  try{penNameReview.rows=(await studioApi('pen-name-queue')).requests}catch{}
  if(penNameDialogOpen(d))penNameReviewRender(approve?'Pen name approved.':'Request returned.')
 }
 catch(e){
  if(e.status===409){try{penNameReview.rows=(await studioApi('pen-name-queue')).requests;penNameReview.selected=null}catch{}}
  if(penNameDialogOpen(d))penNameReviewRender(e.message)
 }
 finally{penNameReview.busy=false}
}

const studioReview={works:[],busy:false,error:'',selected:null}
function adminWaitingNumber(key){
 const v=key.startsWith('menu:')?live?.waiting?.menu?.[key.slice(5)]:live?.waiting?.[key];
 return Number.isSafeInteger(v)&&v>0?v:0
}
function adminWaitingBadge(key){
 const n=adminWaitingNumber(key);
 return '<span class=admin-waiting-count data-admin-waiting="'+key+'" aria-hidden=true '+(n?'':'hidden')+'>'+(n||'')+'</span>'
}
function applyAdminWaiting(waiting){
 if(!live?.admin||!waiting||!Number.isFinite(waiting.at)||waiting.at<(live.waiting?.at||0))return;
 live.waiting=waiting;
 // Update just the counters; never replace an open teacher review editor.
 document.querySelectorAll('[data-admin-waiting]').forEach(el=>{
  const n=adminWaitingNumber(el.dataset.adminWaiting);el.textContent=String(n||'');el.hidden=!n;
  const button=el.closest('button');if(button){if(n)button.setAttribute('aria-description',n+' awaiting review');else button.removeAttribute('aria-description')}
 })
}
