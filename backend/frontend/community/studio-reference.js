// A narrative reference from the existing 35-skill bank. Keep it beside the
// manuscript; no scoring, requirements or save fields are added.
const studioAuthorGroups=[
 ['words','Word choice',[[0,'Choose precise, powerful verbs.'],[1,'Choose adjectives that add meaningful detail.'],[2,'Use exact colour shades where they help the reader picture a scene.'],[3,'Replace very + a word with a stronger choice.'],[4,'Choose precise vocabulary, not just longer words.'],[5,'Use sight, sound, smell, touch and taste.'],[6,'Replace weak verb–adverb combinations when a precise verb works better.']]],
 ['sentences','Professional sentences',[[7,'Combine four related actions by the same character.'],[8,'Use three distinct descriptive groups.'],[9,'Add useful background or detail with a clause or phrase.'],[10,'Add purpose, motivation, consequence or accompanying action.'],[11,'Pair what a character holds in each hand when it adds meaning.'],[12,'Introduce a character with two distinct roles or qualities.'],[13,'Use paired em dashes to insert relevant detail.']]],
 ['starts','Sentence starts',[[14,'Set the circumstances, contrast or context for the action.'],[15,'Begin with a location or spatial detail.'],[16,'Begin with a time or moment.'],[17,'Begin with a reason, purpose or cause.'],[18,'Begin with an action using an -ing verb; keep the subject clear.'],[19,'Begin with an emotion that adds context.'],[20,'Vary openings with comparisons, probability or other purposeful structures.']]],
 ['craft','Writing craft',[[21,'Replace weak verb phrases when a stronger verb preserves the meaning.'],[22,'Remove unnecessary stop words.'],[23,'Keep sentences concise without losing meaning.'],[24,'Use simile, metaphor and personification deliberately.'],[26,'Reveal feelings or qualities through actions and details.'],[27,'Build suspense with uncertainty, atmosphere, pacing or complications.'],[29,'Connect ideas and events clearly.']]],
 ['accuracy','Accuracy',[[33,'Check punctuation, including dialogue and sentence boundaries.'],[34,'Check grammar, tense, agreement and sentence clarity.']]]
];
const studioSentenceHints={action:'Move the story forward with actions and events.',thinking:'Reveal thoughts, questions and decisions.',feeling:'Reveal emotions and reactions.',description:'Help readers picture or sense the details.',atmosphere:'Create the mood of the scene.',story:'Reveal a character’s background, hopes, fears, memories or secrets.',dialogue:'Let characters speak and reveal their personalities.'};
const studioPanelState={cover:false,skills:false,groups:new Set(['author'])};
function studioResetPanels(){studioPanelState.cover=false;studioPanelState.skills=false;studioPanelState.groups=new Set(['author'])}
function studioTogglePanel(key,node){if(node.isConnected)studioPanelState[key]=node.open}
function studioToggleGuideGroup(key,node){if(!node.isConnected)return;if(node.open)studioPanelState.groups.add(key);else studioPanelState.groups.delete(key)}
function studioGuideGroup(key,title,items){
 return '<details class=st-guide-group'+(studioPanelState.groups.has(key)?' open':'')+' ontoggle="studioToggleGuideGroup(\''+key+'\',this)"><summary>'+cwE(title)+'</summary><dl class=st-guide-list>'+items.map(([name,hint])=>'<div><dt>'+cwE(name)+'</dt><dd>'+cwE(hint)+'</dd></div>').join('')+'</dl></details>'
}
function studioAuthorReference(){
 const types=Object.keys(authorDefinitions).map(type=>[type.charAt(0).toUpperCase()+type.slice(1),studioSentenceHints[type]||authorDefinitions[type][0]]);
 return '<details id=st-author-skills class="st-fold st-skills-panel"'+(studioPanelState.skills?' open':'')+' ontoggle="studioTogglePanel(\'skills\',this)"><summary class=st-skills-toggle><svg aria-hidden=true viewBox="0 0 24 24" fill=none stroke=currentColor stroke-width="1.7" stroke-linecap=round stroke-linejoin=round><path d="M12 6v15M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Z"/></svg>Author skills</summary><div class=st-guide-content><p class=st-guide-intro>Choose skills that strengthen your narrative. You don’t need to use every technique.</p>'+studioGuideGroup('author',cwSkill(25),types)+studioAuthorGroups.map(([key,title,items])=>studioGuideGroup(key,title,items.map(([id,hint])=>[cwSkill(id),hint]))).join('')+'</div></details>'
}
function studioCoverPreview(w){return typeof studioState.coverChange==='string'?'<div class="dc-cover dc-upload"><img src="data:image/png;base64,'+cwE(studioState.coverChange)+'" alt=""></div>':discoverCover(studioBook(w))}
function studioCoverPanel(w,editable){
 return '<details id=st-book-cover class="st-fold st-cover-panel"'+(studioPanelState.cover?' open':'')+' ontoggle="studioTogglePanel(\'cover\',this)"><summary>Book cover</summary><div class=st-cover-body><div id=st-cover-preview>'+studioCoverPreview(w)+'</div>'+(editable?'<div class=st-cover-actions><button type=button onclick="document.getElementById(\'st-cover-file\').click()">'+(w.hasCover?'Replace cover':'Upload cover')+'</button><input id=st-cover-file type=file accept="image/png,image/jpeg,image/webp" aria-label="Upload cover" hidden onchange="studioUploadCover(this)">'+(w.hasCover?'<button type=button onclick="studioChangeCover(null)">Remove cover</button>':'')+'</div>'+(!w.hasCover?'<div class=st-palette aria-label="Cover designs">'+studioThemes.map(([theme,label,symbol])=>'<button type=button class="dc-'+theme+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(w.theme===theme)+'" onclick="studioEdit(\'theme\',\''+theme+'\')">'+symbol+'</button>').join('')+'</div>':''):'')+'</div></details>'
}
function studioSidebar(w,editable){return '<aside class=st-sidebar aria-label="Writing tools">'+studioAuthorReference()+studioCoverPanel(w,editable)+'</aside>'}
function studioChapterEditor(w,c){
 const editable=c.status==='draft',locked=editable?'':' disabled',ready=w.status==='published'&&(w.chapters||[]).filter(x=>x.position<c.position).every(x=>x.status==='published');
 const drafts=(w.chapters||[]).filter(x=>x.status==='draft'),idx=drafts.findIndex(x=>x.id===c.id);
 return '<div id=studio-root><div class=st-editor-bar><button onclick="studioBack()">← My Studio</button><span class="st-pill st-'+c.status+'">'+studioLabel(c.status)+'</span><span id=studio-status role=status>'+cwE(studioState.status||(editable?'Saved privately.':''))+'</span></div>'+studioTools(editable)+'<h2>'+cwE(w.title||'Untitled')+'</h2>'+studioChapterStrip(w)+(c.note?'<section class=st-note><b>Teacher feedback</b><p>'+cwE(c.note)+'</p></section>':'')+'<div class=st-layout><section class=st-paper><label for=st-chapter-title>Chapter '+c.position+' title (optional)</label><input id=st-chapter-title maxlength=100 value="'+cwE(c.title)+'" placeholder="Chapter '+c.position+'" oninput="studioEdit(\'chapterTitle\',this.value)"'+locked+'><label for=st-body><span class=st-writing-label>Your writing</span> <span id=st-count>'+studioWords(c.body)+' words</span></label><textarea id=st-body maxlength=20000 rows=16 placeholder="Start writing here…" oninput="studioEdit(\'body\',this.value)"'+locked+'>'+cwE(c.body)+'</textarea><div class=st-actions>'+(editable?'<button onclick="studioChapterMove(-1)" aria-label="Move chapter earlier" '+(idx<=0?'disabled':'')+'>↑</button><button onclick="studioChapterMove(1)" aria-label="Move chapter later" '+(idx>=drafts.length-1?'disabled':'')+'>↓</button><button class=st-danger onclick="if(confirm(\'Move this chapter to the recycle bin for 30 days?\'))studioChapterAction(\'chapter-delete\')">Delete chapter</button>':'<button onclick="if(confirm(\'Withdraw this chapter? Any later published chapters will also return to draft.\'))studioChapterAction(\'chapter-withdraw\')">'+(c.status==='published'?'Unpublish and edit':'Withdraw submission')+'</button>')+'</div>'+(!ready&&editable?'<small>Publish the previous chapter first.</small>':'')+'</section>'+studioSidebar(w,false)+'</div></div>'
}

function studioEditor(){
 const w=studioState.work,c=studioChapter();if(c)return studioChapterEditor(w,c);
 const editable=w.status==='draft',locked=editable?'':' disabled',n=studioWords(w.body);
 return '<div id=studio-root><div class=st-editor-bar><button onclick="studioBack()">← My Studio</button><span class="st-pill st-'+w.status+'">'+studioLabel(w.status)+'</span><span id=studio-status role=status>'+cwE(studioState.status||(editable?'Saved privately.':''))+'</span></div>'+studioTools(editable)+
 studioChapterStrip(w)+(w.note?'<section class=st-note><b>Teacher feedback</b><p>'+cwE(w.note)+'</p></section>':'')+
 '<div class=st-layout><section class=st-paper><label for=st-title>Title</label><input id=st-title maxlength=100 placeholder="Give your writing a title" value="'+cwE(w.title)+'" oninput="studioEdit(\'title\',this.value)"'+locked+'><label for=st-genre>Genre</label><select id=st-genre onchange="studioEdit(\'genre\',this.value)"'+locked+'>'+studioGenres.map(g=>'<option'+(w.genre===g?' selected':'')+'>'+cwE(g)+'</option>').join('')+'</select>'+((w.chapters||[]).length?'<label for=st-chapter-title>Chapter 1 title (optional)</label><input id=st-chapter-title maxlength=100 value="'+cwE(w.chapterTitle||'')+'" placeholder="Chapter 1" oninput="studioEdit(\'chapterTitle\',this.value)"'+locked+'>':'')+'<label for=st-body><span class=st-writing-label>Your writing</span> <span id=st-count>'+n+' words</span></label><textarea id=st-body maxlength=20000 rows=16 placeholder="Start writing here…" oninput="studioEdit(\'body\',this.value)"'+locked+'>'+cwE(w.body)+'</textarea>'+
 '<div class=st-actions>'+(editable?'<button class=st-danger type=button onclick="studioDelete()">Delete draft</button>':'<button type=button onclick="studioWithdraw()">'+(w.status==='published'?'Unpublish and edit':'Withdraw submission')+'</button>')+'</div>'+(editable?'<small>Only you can see a draft. Before saving or submitting, remove real names, contact details, school names and other personal information.</small>':w.status==='pending'?'<small>Your teacher must approve this before it appears in Discover.</small>':'<small>This piece is visible to signed-in students under your pen name.</small>')+'</section>'+
 studioSidebar(w,editable)+'</div></div>'
}
function studioUploadCover(input){
 const file=input.files?.[0];input.value='';if(!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){studioStatus('Choose a PNG, JPG or WebP image under 10 MB.');return}
 studioChangeCover(file)
}
async function studioPrepareCover(file){
 const source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read this image.'));reader.readAsDataURL(file)});
 const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not open this image.'));img.src=source});
 if(!image.width||!image.height||image.width*image.height>40000000)throw Error('Choose a smaller image.');
 const canvas=document.createElement('canvas');let scale=Math.min(320/image.width,400/image.height,1);
 for(let attempt=0;attempt<6;attempt++){
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL('image/png').split(',')[1];if(data&&data.length<=460000)return data;scale*=.8
 }
 throw Error('Could not compress this cover.')
}
async function studioChangeCover(file){
 const w=studioState.work;if(!w||w.status!=='draft'||studioState.acting||studioState.conflict)return;
 studioState.acting=true;studioStatus(file?'Preparing cover…':'Removing cover…');studioLock();
 try{studioState.coverChange=file?await studioPrepareCover(file):null;w.coverTemplate=null;w.hasCover=!!studioState.coverChange;studioState.dirty=true;studioStatus('Unsaved cover — click Save draft.')}
 catch(e){studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
function studioEdit(field,value){
 const w=studioState.work,c=studioChapter();if(!w||(c||w).status!=='draft'||studioState.acting)return;
 if(c){if(field==='chapterTitle')c.title=value;else if(field==='body')c.body=value;else return}
 else{if(field==='theme'&&!studioThemes.some(x=>x[0]===value)||field==='genre'&&!studioGenres.includes(value))return;w[field]=value}
 studioState.dirty=true;studioStatus(studioState.conflict?'This draft changed elsewhere. Download your current writing before leaving.':'Unsaved changes — click Save draft.');
 const count=document.getElementById('st-count');if(count)count.textContent=studioWords((c||w).body)+' words';
 if(!c&&(field==='title'||field==='theme')){const cover=document.getElementById('st-cover-preview');if(cover)cover.innerHTML=studioCoverPreview(w);document.querySelectorAll('#studio-root .st-palette button,#desk-writing-tools .st-palette button').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('dc-'+w.theme))))}
}
function studioPayload(w){return {id:w.id,revision:w.revision,title:w.title,body:w.body,genre:w.genre,theme:w.theme,chapterTitle:w.chapterTitle||'',...(w.coverTemplate!==undefined?{coverTemplate:w.coverTemplate}:{})}}
async function studioSave(){
 if(studioState.inflight)return studioState.inflight;
 const w=studioState.work,c=studioChapter();if(!w||(c||w).status!=='draft'||!studioState.dirty)return true;
 if(studioState.conflict)return false;
 const snapshot=studioState.attempt||(studioState.attempt={...studioCurrentPayload(),saveId:studioUnique(),acknowledged:true});studioJournal();studioStatus('Saving…');
 const task=(async()=>{
  try{
   const result=await studioApi(studioSaveAction(snapshot),snapshot);
   if(studioState.work!==w)return false;
   const payload=studioCurrentPayload();
   const changed=Object.keys(payload).some(k=>payload[k]!==snapshot[k])||Object.keys(snapshot).some(k=>!['saveId','acknowledged'].includes(k)&&snapshot[k]!==payload[k]);
   const selected=result.chapterId||c?.id||0;
   if(changed){
    w.id=result.work.id;w.revision=result.work.revision;w.updatedAt=result.work.updatedAt;
    if(c){const saved=result.work.chapters?.find(x=>x.id===selected);if(saved){c.id=saved.id;c.revision=saved.revision;studioState.chapter=c.id}studioState.firstTitle=undefined}
    else if(studioState.coverChange===snapshot.image){studioState.coverChange=undefined;w.hasCover=result.work.hasCover;w.coverTemplate=result.work.coverTemplate}
   }else{studioState.work=result.work;studioState.chapter=selected;studioState.coverChange=undefined;studioState.firstTitle=undefined}
   studioClearJournal();studioState.dirty=changed;studioStatus(changed?'Unsaved changes — click Save draft.':'Saved privately.');
   return !changed
  }catch(e){
   studioState.conflict=e.status===409;const local=studioJournal();
   if(e.status===400){studioClearJournal();studioStatus(e.message);return false}
   studioStatus((studioState.conflict?'This draft changed elsewhere.':e.status===401||e.status===403?'Sign in again to save.':(e.status===400?e.message:'Not yet saved to server.'))+(local?' Device copy saved.':' Device backup unavailable — download your writing.'));
   return false
  }finally{studioState.inflight=null}
 })();
 studioState.inflight=task;return task
}
async function studioSaveManual(){
 const w=studioState.work,c=studioChapter();if(!w||(c||w).status!=='draft'||studioState.acting||studioState.conflict)return;
 if(!w.id&&!w.title.trim()&&!w.body.trim()&&!w.hasCover){studioStatus('Add a title, writing or a cover before saving.');return}
 if(!studioConfirmPrivacy('Save draft'))return;
 studioState.acting=true;studioLock();if(!w.id)studioState.dirty=true;
 try{if(await studioFlush())studioStatus('Saved privately.')}finally{studioState.acting=false;studioDraw();if(!studioState.dirty)studioMaybePromptDownload()}
}
async function studioBack(){if(await studioCanLeave())await openStudio()}
async function studioSubmit(){
 const w=studioState.work;if(!w||w.status!=='draft'||studioState.acting||studioState.conflict)return;
 if(!w.title.trim()||studioWords(w.body)<20){studioStatus('Add a title and at least 20 words first.');return}
 if(!studioConfirmPrivacy('Submit to your teacher for review'))return;
 studioState.acting=true;studioLock();if(!w.id)studioState.dirty=true;
 try{
  if(!await studioFlush())return;
  const r=await studioApi('submit',{...studioPayload(studioState.work),acknowledged:true});studioState.work=r.work;studioState.dirty=false;studioStatus('Submitted for teacher review.');
 }catch(e){studioState.conflict=studioState.conflict||e.status===409;studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
async function studioWithdraw(){
 const w=studioState.work;if(!w||w.status==='draft'||studioState.acting)return;
 if(!confirm(w.status==='published'?'Remove this entire publication from Discover and edit Chapter 1?':'Withdraw this submission and make it a private draft?'))return;
 studioState.acting=true;
 try{const r=await studioApi('withdraw',{id:w.id,revision:w.revision});studioState.work=r.work;studioState.status='Returned to private draft.';studioState.dirty=false;studioState.conflict=false}
 catch(e){studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
async function studioDelete(){
 const w=studioState.work;if(!w||w.status!=='draft'||studioState.acting)return;
 if(!confirm(w.id?'Move this draft and all its chapters to the recycle bin for 30 days? Unsaved changes will be discarded.':'Discard this unsaved writing?'))return;
 studioState.acting=true;
 try{if(w.id)await studioApi('delete',{id:w.id,revision:w.revision});studioClearJournal();studioResetEditor();studioState.work=null;studioState.dirty=false;studioState.conflict=false}
 catch(e){studioStatus(e.message)}
 finally{studioState.acting=false;if(studioState.work)studioDraw();else openStudio()}
}
if(typeof window!=='undefined'&&typeof window.addEventListener==='function'){
 window.addEventListener('online',()=>{for(const d of cw.drafts.values())if(d.dirty&&!d.conflict&&!d.submitted)cwSave(d)})
 window.addEventListener('beforeunload',e=>{if(studioState.dirty||studioState.inflight||[...cw.drafts.values()].some(d=>d.submitting||d.dirty&&!d.localSaved)){e.preventDefault();e.returnValue=''}});
}
