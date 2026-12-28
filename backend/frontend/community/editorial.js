const editorialUI={works:[],work:null,dirty:false,busy:false,error:'',image:undefined,part:0}
function editorialCanLeave(){return !editorialUI.busy&&(!editorialUI.dirty||confirm('Discard unsaved publication changes?'))}
function editorialClose(){
 if(!editorialCanLeave())return false;
 editorialUI.work=null;editorialUI.dirty=false;editorialUI.image=undefined;document.querySelector('dialog')?.close();return true
}
async function editorialOpen(){
 if(!live?.admin||editorialUI.busy)return;
 studioInstallStyle();Object.assign(editorialUI,{work:null,dirty:false,busy:true,error:'',image:undefined,works:[]});editorialRender();
 try{editorialUI.works=(await studioApi('editor-list')).works}catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialChoose(id){
 if(!editorialCanLeave())return;
 Object.assign(editorialUI,{busy:true,error:'',dirty:false,image:undefined,part:0});
 try{editorialUI.work=id?(await studioApi('editor-get',{id})).work:{id:0,revision:0,title:'',author:'',genre:'Adventure',theme:'midnight',status:'draft',parts:[{title:'',body:''}]}}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialBack(){
 if(editorialCanLeave())await editorialOpen()
}
function editorialEdit(key,value){
 if(editorialUI.busy||!editorialUI.work)return;
 editorialUI.work[key]=value;editorialUI.dirty=true;editorialStatus('Unsaved changes')
}
function editorialPartEdit(key,value){
 if(editorialUI.busy||!editorialUI.work)return;
 editorialUI.work.parts[editorialUI.part][key]=value;editorialUI.dirty=true;editorialStatus('Unsaved changes')
}
function editorialPart(index){
 if(editorialUI.busy||!editorialUI.work?.parts[index])return;
 editorialUI.part=index;editorialRender()
}
function editorialAddPart(){
 const w=editorialUI.work;if(editorialUI.busy||!w||w.parts.length>=30)return;
 w.parts.push({title:'',body:''});editorialUI.part=w.parts.length-1;editorialUI.dirty=true;editorialRender()
}
function editorialRemovePart(){
 const w=editorialUI.work;if(editorialUI.busy||!w||w.parts.length<=1||editorialUI.part!==w.parts.length-1)return;
 if(!confirm('Remove the last chapter from this manuscript?'))return;
 w.parts.pop();editorialUI.part=w.parts.length-1;editorialUI.dirty=true;editorialRender()
}
function editorialStatus(message){const el=document.getElementById('editorial-status');if(el)el.textContent=message}
async function editorialCover(file){
 if(editorialUI.busy||!editorialUI.work)return;
 editorialUI.busy=true;editorialRender();
 try{editorialUI.image=file?await studioPrepareCover(file):null;editorialUI.dirty=true;editorialUI.error=''}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialSave(publish){
 const w=editorialUI.work;if(!live?.admin||!w||editorialUI.busy)return;
 if(!w.title.trim()||!w.author.trim())return editorialStatus('Enter a title and author name.')
 if(publish&&w.parts.some(c=>!c.body.trim()))return editorialStatus('Complete all chapters before publishing.')
 if(publish&&!confirm(w.status==='published'?'Publish these edits to all students?':'Publish this writing and cover to signed-in students?'))return;
 editorialUI.busy=true;editorialUI.error='';editorialRender();
 try{
  const result=await studioApi('editor-save',{id:w.id,revision:w.revision,title:w.title,author:w.author,genre:w.genre,theme:w.theme,parts:w.parts,publish,...(editorialUI.image===undefined?{}:{image:editorialUI.image})});
  Object.assign(editorialUI,{work:result.work,dirty:false,image:undefined});
 }catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender();if(!editorialUI.error)editorialStatus(publish?'Published in Discover.':'Private draft saved.')}
}
async function editorialFeature(){
 const w=editorialUI.work;if(!live?.admin||!w||editorialUI.busy||w.status!=='published')return;
 editorialUI.busy=true;editorialUI.error='';
 try{w.featured=(await studioApi('feature',{id:w.id,enabled:!w.featured})).featured}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
async function editorialUnpublish(){
 const w=editorialUI.work;if(!live?.admin||!w||editorialUI.busy||w.status!=='published')return;
 if(editorialUI.dirty)return editorialStatus('Save or discard your edits before unpublishing.');
 if(!confirm('Remove this writing from Discover and Fresh off the press? Your manuscript stays as a private draft.'))return;
 editorialUI.busy=true;editorialUI.error='';editorialRender();
 try{editorialUI.work=(await studioApi('editor-unpublish',{id:w.id,revision:w.revision})).work}
 catch(e){editorialUI.error=e.message}
 finally{editorialUI.busy=false;editorialRender()}
}
function editorialRender(){
 const {work:w,works,busy,error,part,dirty,image}=editorialUI;
 let content='';
 if(!w){
  content='<div class=cw-actions><button type=button class=blue onclick="editorialChoose(0)" '+(busy?'disabled':'')+'>+ New publication</button></div><p>Publish your own stories and chapter books directly. Featured publications share the four places in Discover.</p>'+(!busy?(works.length?'<div class=st-review-list>'+works.map(x=>'<button type=button onclick="editorialChoose('+x.id+')"><b>'+cwE(x.title)+'</b><small>'+cwE(x.author)+' · '+cwE(x.genre)+' · '+(x.status==='published'?'Published':'Draft')+(x.featured?' · ★ Featured':'')+'</small></button>').join('')+'</div>':'<p>No staff publications yet.</p>'):'')
 }else{
  const c=w.parts[part],off=busy?' disabled':'',img=image?('data:image/png;base64,'+image):image===undefined&&w.hasCover?studioCoverUrl(w):'';
  const field=(label,key,val,max)=>'<label>'+label+'<input style="width:100%" maxlength='+max+' value="'+cwE(val)+'" oninput="editorialEdit(\''+key+'\',this.value)"'+off+'></label>';
  content='<div class=cw-actions><button type=button onclick="editorialBack()"'+off+'>← My publications</button><strong>'+(w.status==='published'?'Published':'Private draft')+'</strong></div>'+
   '<div style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">'+field('Title','title',w.title,100)+field('Author / pen name','author',w.author,100)+
   '<label>Genre<select style="width:100%" onchange="editorialEdit(\'genre\',this.value)"'+off+'>'+studioGenres.map(g=>'<option'+(g===w.genre?' selected':'')+'>'+cwE(g)+'</option>').join('')+'</select></label>'+
   '<label>Cover theme<select style="width:100%" onchange="editorialEdit(\'theme\',this.value)"'+off+'>'+studioThemes.map(t=>'<option value="'+t[0]+'"'+(t[0]===w.theme?' selected':'')+'>'+cwE(t[0])+'</option>').join('')+'</select></label></div>'+
   '<div class=cw-actions>'+(img?'<img src="'+cwE(img)+'" alt="Publication cover" style="width:72px;max-height:100px;object-fit:contain">':'')+'<label>Cover image<input type=file accept="image/*" onchange="if(this.files[0])editorialCover(this.files[0])"'+off+'></label>'+(img?'<button type=button onclick="editorialCover(null)"'+off+'>Remove cover</button>':'')+'</div>'+
   '<div class=cw-actions><label>Chapter<select onchange="editorialPart(Number(this.value))"'+off+'>'+w.parts.map((p,i)=>'<option value='+i+(part===i?' selected':'')+'>Chapter '+(i+1)+(p.title?' — '+cwE(p.title):'')+'</option>').join('')+'</select></label><button type=button onclick="editorialAddPart()"'+(busy||w.parts.length>=30?' disabled':'')+'>+ Add chapter</button>'+(w.parts.length>1&&part===w.parts.length-1?'<button type=button onclick="editorialRemovePart()"'+off+'>Remove last chapter</button>':'')+'</div>'+
   '<label>Chapter title (optional)<input style="width:100%" maxlength=100 value="'+cwE(c.title)+'" oninput="editorialPartEdit(\'title\',this.value)"'+off+'></label><label>Writing<textarea rows=12 maxlength=20000 style="font:17px/1.6 Georgia,serif" oninput="editorialPartEdit(\'body\',this.value)"'+off+'>'+cwE(c.body)+'</textarea></label>'+
   '<div class=cw-actions>'+(w.status==='draft'?'<button type=button onclick="editorialSave(false)"'+off+'>Save draft</button>':'')+'<button type=button class=blue onclick="editorialSave(true)"'+off+'>'+(w.status==='published'?'Publish changes':'Publish')+'</button>'+(w.status==='published'?'<button type=button onclick="editorialFeature()"'+off+'>'+(w.featured?'★ Unfeature':'☆ Feature in Discover')+'</button><button type=button onclick="editorialUnpublish()"'+(busy||dirty?' disabled':'')+'>Unpublish</button>':'')+'</div>'
 }
 const d=cwModal('My publications','<div class="studio-admin editorial-admin">'+(error?'<p role=alert>'+cwE(error)+'</p>':'')+'<p id=editorial-status role=status>'+ (busy?'Working…':dirty?'Unsaved changes':'')+'</p>'+content+'</div>');
 d.querySelector('.cw-close').onsubmit=e=>{e.preventDefault();editorialClose()};
 d.oncancel=e=>{if(d.querySelector('.editorial-admin')){e.preventDefault();editorialClose()}};
}

function studioReviewEntry(){return '<section class=cw-card><div class=cw-actions><h3>Publications</h3>'+btn('My publications','editorialOpen()','')+btn('Review publications'+adminWaitingBadge('publications'),'studioReviewOpen()','blue')+btn('Review author profiles'+adminWaitingBadge('profiles'),'authorReviewOpen()','')+btn('Review pen names'+adminWaitingBadge('penNames'),'penNameReviewOpen()','')+'</div></section>'}
async function studioReviewOpen(){
 if(!live?.admin||studioReview.busy)return;
 studioInstallStyle();studioReview.error='';studioReview.selected=null;studioReview.busy=true;studioReviewRender(true);
 try{studioReview.works=(await studioApi('queue')).works}
 catch(e){studioReview.error=e.message}
 finally{studioReview.busy=false;if(document.querySelector('dialog')?.open&&document.querySelector('.studio-admin'))studioReviewRender()}
}
function studioFeatureControl(w){
 return w.status==='published'&&!w.chapterId?'<button type=button class=st-feature-toggle data-feature-key="'+cwE(w.reviewKey)+'" aria-pressed="'+!!w.featured+'" onclick="studioToggleFeatured(this.dataset.featureKey)">'+(w.featured?'★ Featured':'☆ Feature')+'</button>':''
}
async function studioToggleFeatured(key){
 const w=studioReview.works.find(x=>x.reviewKey===key);
 if(!live?.admin||studioReview.busy||!w||w.status!=='published'||w.chapterId)return;
 const status=document.getElementById('st-feature-status');
 const buttons=[...document.querySelectorAll('.st-feature-toggle')];buttons.forEach(b=>b.disabled=true);
 studioReview.busy=true;
 try{
  const result=await studioApi('feature',{id:w.id,enabled:!w.featured});w.featured=!!result.featured;
  for(const b of buttons)if(b.dataset.featureKey===key){b.setAttribute('aria-pressed',String(w.featured));b.textContent=w.featured?'★ Featured':'☆ Feature'}
  if(status)status.textContent=w.featured?'Featured in Discover.':'Removed from Featured.'
 }catch(e){if(status)status.textContent=e.message}
 finally{studioReview.busy=false;buttons.forEach(b=>b.disabled=false)}
}
function studioReviewRender(first=false){
 const w=studioReview.works.find(x=>x.reviewKey===studioReview.selected);
 const featureStatus='<p id=st-feature-status role=status></p>';
 const detail=w?'<button onclick="studioReviewSelect(null)">← Publication queue</button><h2>'+cwE(w.title)+(w.chapterNumber?' · '+cwE(chapterLabel(w.chapterNumber,w.chapterTitle)):w.chapterTitle?' · '+cwE(chapterLabel(1,w.chapterTitle)):'')+'</h2>'+(w.firstTitle!==null&&w.firstTitle!==undefined?'<p>Proposed Chapter 1 title: '+cwE(w.firstTitle||'Chapter 1')+'</p>':'')+'<p><b>'+cwE(w.studentName)+'</b> · '+cwE(w.author)+' · '+cwE(w.genre)+' · '+studioLabel(w.status)+'</p>'+studioFeatureControl(w)+(w.status==='published'&&!w.chapterId?featureStatus:'')+(w.coverTemplate?studioTemplateCover(w.coverTemplate,w.title,w.author,true):w.hasCover?'<img id=st-review-cover class=st-review-cover src="'+studioCoverUrl(w)+'" alt="Submitted cover">':'')+'<div class=st-review-body>'+cwE(w.body)+'</div>'+(w.status==='pending'?'<label class=st-check><input id=st-reviewed type=checkbox> I have reviewed the writing and cover for suitability, personal details and photos.</label><button class=blue onclick="studioReviewDecision(\'approve\')">Approve &amp; publish</button>':'')+'<label for=st-review-note>Private feedback (optional)</label><textarea id=st-review-note maxlength=1000 rows=4 placeholder="Feedback for the student"></textarea><button onclick="studioReviewDecision(\'return\')">'+(w.status==='published'?'Remove from Discover':'Return to draft')+'</button>':'';
 const queue=studioReview.works.length?'<p class=st-feature-hint>Feature up to four published books at the top of Discover.</p>'+featureStatus+['pending','published'].map(status=>{const rows=studioReview.works.filter(x=>x.status===status);return rows.length?'<h3>'+(status==='pending'?'Awaiting review':'Published')+'</h3><div class=st-review-list>'+rows.map(x=>'<div class=st-review-row><button class=st-review-item onclick="studioReviewSelect(\''+x.reviewKey+'\')"><b>'+cwE(x.title)+(x.chapterNumber?' · '+cwE(chapterLabel(x.chapterNumber,x.chapterTitle)):x.chapterTitle?' · '+cwE(chapterLabel(1,x.chapterTitle)):'')+'</b><small>'+cwE(x.studentName)+' · '+cwE(x.genre)+' · '+cwE(x.author)+'</small></button>'+studioFeatureControl(x)+'</div>').join('')+'</div>':''}).join(''):'<p>No publications awaiting review or published yet.</p>';
 const inner='<div class=studio-admin>'+(studioReview.error?'<p role=alert>'+cwE(studioReview.error)+'</p>':'')+(studioReview.busy?'<p role=status>Loading…</p>':w?detail:queue)+'</div>';
 const d=document.querySelector('dialog');if(first||!d.open)cwModal('Publication review',inner);else d.innerHTML='<form method=dialog class=cw-close><button>Close</button></form><h2>Publication review</h2>'+inner;
}
function studioReviewSelect(id){if(studioReview.busy)return;studioReview.selected=id;studioReview.error='';studioReviewRender()}
async function studioReviewDecision(action){
 const w=studioReview.works.find(x=>x.reviewKey===studioReview.selected);if(!w||studioReview.busy)return;
 const reviewed=!!document.getElementById('st-reviewed')?.checked,note=document.getElementById('st-review-note')?.value||'';
 const cover=document.getElementById('st-review-cover'),reviewedCover=!w.hasCover||!!(cover?.complete&&cover.naturalWidth>0);
 if(action==='approve'&&(!reviewed||!reviewedCover)){alert('Review the writing and cover, then tick the confirmation.');return}
 if(!confirm(action==='approve'?'Publish this approved piece to signed-in bobblab students?':'Return this publication to draft? If this is a chapter, later chapters will also be hidden.'))return;
 studioReview.busy=true;studioReview.error='';
 try{await studioApi(action,{id:w.id,chapterId:w.chapterId,revision:w.revision,reviewed,reviewedCover,note});studioReview.selected=null;studioReview.works=(await studioApi('queue')).works}
 catch(e){studioReview.error=e.message}
 finally{studioReview.busy=false;if(document.querySelector('dialog')?.open&&document.querySelector('.studio-admin'))studioReviewRender()}
}

const STUDIO_CSS="#studio-root{display:grid;gap:22px;max-width:1250px;margin:auto;min-width:0;color:#102447}\n#studio-root .st-hero{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;border-radius:21px;min-height:150px;padding:28px 36px;color:#fff;background:radial-gradient(ellipse at 89% 0%,#19a6ed77,transparent 65%),linear-gradient(115deg,#102d68,#1268c9);box-shadow:0 5px 18px #173e7422}\n#studio-root .st-hero h1{margin:0;font-size:clamp(31px,4vw,48px);letter-spacing:-1.5px}\n#studio-root .st-hero p{color:#d7edff;font-size:19px;margin:7px 0 0}\n#studio-root .st-new{border:0;background:#fff;color:#124b9c;box-shadow:0 4px 12px #071c4733;padding:13px 18px}\n#studio-root .st-hero .st-alias{margin:12px 0 0;color:#d7edff;font-size:14px;overflow-wrap:anywhere}#studio-root .st-alias b{font-weight:600;color:white}\n#studio-root h2{font-size:21px;margin:0 0 13px}\n#studio-root .st-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,195px));gap:15px}\n#studio-root .st-card{padding:0;text-align:left;overflow:hidden;border-radius:13px;background:white;border:1px solid #dbe5f3;box-shadow:0 4px 12px #153e7512;display:flex;flex-direction:column}\n#studio-root .st-card-info{display:grid;gap:4px;padding:12px;line-height:1.25;overflow-wrap:anywhere}\n#studio-root .st-card-info b{color:#132c58}\n#studio-root .st-empty{background:white;border:1px solid #dce7f4;border-radius:18px;padding:34px 20px;display:grid;justify-items:center;text-align:center;gap:8px}#studio-root .st-empty svg{width:34px;height:34px;color:#7599c4}#studio-root .st-empty h2{margin:0;color:#294b76;font-size:18px;font-weight:600}#studio-root .st-empty p{margin:0;color:#53658a;font-size:14px}\n#studio-root .st-editor-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n#studio-root .st-pill{border-radius:18px;padding:7px 12px;font-size:12px;font-weight:700;background:#e1eaf7;color:#32518c}\n#studio-root .st-pending{background:#fff1d5;color:#785210}\n#studio-root .st-published{background:#d9f3e6;color:#166b43}\n#studio-status{font-size:13px;color:#52658a;flex:1;min-width:130px}\n#studio-root .st-layout{display:grid;grid-template-columns:minmax(0,1fr) 215px;gap:20px;align-items:start}\n#studio-root .st-paper,#studio-root .st-cover-panel,#studio-root .st-note{background:#fff;border:1px solid #dce7f4;border-radius:17px;padding:22px;min-width:0}\n#studio-root .st-paper{display:grid;gap:11px}\n#studio-root label,.studio-admin label{display:block;font-size:14px;font-weight:700}\n#studio-root label #st-count{float:right;color:#52658a;font-size:12px;font-weight:500}\n#studio-root input,#studio-root select,#studio-root textarea,.studio-admin textarea{width:100%;min-width:0;background:#fff;border:1px solid #becfe5;border-radius:10px;padding:11px;color:#11284c;font:inherit}\n#studio-root input,#studio-root textarea{cursor:text}\n#studio-root select{font-weight:600}\n#studio-root textarea{font:18px/1.7 Georgia,serif;resize:vertical;min-height:280px;white-space:pre-wrap}\n#studio-root textarea:disabled,#studio-root input:disabled,#studio-root select:disabled{opacity:1;background:#f7faff;color:#253b5f}\n#studio-root .st-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}\n#studio-root .st-danger{color:#a33d3d;border-color:#efcdcd;margin-left:auto}\n#studio-root .st-note{border-color:#eed9ae;background:#fff9ee}\n#studio-root .st-note p{white-space:pre-wrap;margin:6px 0 0}\n#studio-root .st-cover-panel h2{font-size:17px}\n#studio-root .st-cover-panel .dc-cover{border-radius:7px}\n #studio-root .st-cover-actions{display:flex;flex-direction:column;gap:6px;margin-top:10px}#studio-root .st-cover-actions input[hidden]{display:none}#studio-root .st-cover-actions button{font-size:13px;padding:8px}\n.studio-admin .st-review-cover{width:min(280px,100%);max-height:400px;object-fit:contain;justify-self:center;border:1px solid #dce7f4;border-radius:8px}\n#studio-root .st-palette{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:14px}\n#studio-root .st-palette button{background:linear-gradient(135deg,var(--dc-light),var(--dc-dark));color:white;padding:7px 0;border-radius:7px;border:2px solid transparent}\n#studio-root .st-palette button[aria-pressed=true]{outline:2px solid #1a87e0;outline-offset:1px}\ndialog:has(.studio-admin){width:min(820px,94vw);max-width:94vw;max-height:88vh;overflow:auto}\n.studio-admin{display:grid;gap:13px;text-align:left}\n.studio-admin .st-review-list{display:grid;gap:8px}\n.studio-admin .st-review-list button{display:grid;gap:5px;text-align:left}\n.studio-admin h2,.studio-admin h3,.studio-admin p{margin:0}\n.studio-admin .st-review-body{white-space:pre-wrap;overflow-wrap:anywhere;font:18px/1.6 Georgia,serif;border:1px solid #dce7f4;border-radius:12px;background:#f8faff;padding:18px;max-height:45vh;overflow:auto}\n.studio-admin .st-check{display:flex;align-items:flex-start;gap:10px;line-height:1.5}\n.studio-admin .st-check input{width:20px;height:20px;flex:none}\n#student-shell-nav .st-menu-icon{display:grid;place-items:center;font-size:25px;line-height:1}\n@media(max-width:740px){#studio-root .st-layout{grid-template-columns:1fr}#studio-root .st-cover-panel{max-width:320px;width:100%;grid-row:1}#studio-root .st-cover-panel{display:grid;grid-template-columns:100px 1fr;gap:12px;align-items:center}#studio-root .st-cover-panel h2{grid-column:1/-1;margin:0}#studio-root .st-cover-panel .st-cover-actions,#studio-root .st-cover-panel .st-palette{grid-column:1/-1}#studio-root .st-palette{margin:0}#studio-root .st-cover-panel .dc-cover-title{font-size:14px}#studio-root .st-cover-panel .dc-cover-symbol{font-size:34px}#studio-root .st-cover-panel .dc-cover-author{font-size:8px}#studio-root .st-paper{padding:15px}#studio-root .st-hero{padding:22px}#studio-root .st-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#studio-root .st-card .dc-cover-title{font-size:20px}}\n";
