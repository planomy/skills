function studioChapter(){return studioState.work?.chapters?.find(c=>c.id===studioState.chapter)||null}
const chapterLabel=(position,title)=>'Chapter '+position+(title?' — '+title:'');
function studioChapterStrip(w){
 const chapters=w.chapters||[],active=studioState.chapter,c=studioChapter(),editable=(c||w).status==='draft',ready=!c||w.status==='published'&&chapters.filter(x=>x.position<c.position).every(x=>x.status==='published');
 return '<div class=st-chapters>'+ (chapters.length?'<div class=st-chapter-list><button type=button aria-pressed="'+(!active)+'" onclick="studioSelectChapter(0)">'+cwE(chapterLabel(1,w.chapterTitle))+'<small>'+studioLabel(w.status)+'</small></button>'+chapters.map(c=>'<button type=button draggable="'+(c.status==='draft')+'" ondragstart="studioChapterDrag(event,'+c.id+')" ondragover="event.preventDefault()" ondrop="studioChapterDrop(event,'+c.id+')" aria-pressed="'+(active===c.id)+'" onclick="studioSelectChapter('+c.id+')">'+cwE(chapterLabel(c.position,c.title))+'<small>'+studioLabel(c.status)+'</small></button>').join('')+'</div>':'')+'<div class=st-primary-actions><button type=button class=st-add-chapter onclick="studioAddChapter()" '+(chapters.length>=29?'disabled':'')+'>+ Add chapter</button>'+(editable?'<button type=button onclick="studioSaveManual()">Save draft</button><button type=button class=blue onclick="'+(c?'studioSubmitChapter()':'studioSubmit()')+'" '+(ready?'':'disabled')+'>Submit for review</button>':'')+'</div></div>'
}
function studioLock(){document.querySelectorAll('#studio-root input,#studio-root textarea,#studio-root select,#studio-root button,#desk-writing-tools input,#desk-writing-tools select,#desk-writing-tools button').forEach(el=>el.disabled=true)}
async function studioFlush(){
 if(studioState.inflight)await studioState.inflight;
 if(studioState.conflict)return false;
 const previous=studioState.attempt;
 if(studioState.dirty)await studioSave();
 // If an earlier confirmed attempt succeeded but newer edits remain, this
 // explicit confirmation also covers the current writing.
 if(previous&&studioState.dirty&&!studioState.conflict&&!studioState.attempt)await studioSave();
 return !studioState.dirty&&!studioState.conflict
}
async function studioSelectChapter(id){
 const w=studioState.work;if(!w||studioState.acting||studioState.chapter===id||id&&!w.chapters?.some(c=>c.id===id))return;
 if(studioState.dirty&&!confirm('Switch chapters without saving? Your unsaved changes will be lost.'))return;
 studioState.acting=true;studioLock();
 try{if(studioState.dirty){const r=await studioApi('get',{id:w.id});studioResetEditor();studioState.work=r.work}studioState.chapter=id;studioState.status='';studioState.dirty=false;studioState.conflict=false}
 catch(e){studioStatus(e.message)}finally{studioState.acting=false;studioDraw()}
}
function studioAddChapter(){
 const w=studioState.work;if(!w||studioState.acting||studioState.conflict)return;
 if(!w.id||studioState.dirty){studioStatus('Save your draft before adding another chapter.');return}
 const count=(w.chapters||[]).length,first=count===0&&w.status!=='pending';
 cwModal('Add chapter','<form id=st-chapter-form class=st-chapter-form onsubmit="event.preventDefault();studioAddChapterConfirm()">'+(first?'<label for=st-first-title>Name the current chapter</label><input id=st-first-title maxlength=100 placeholder="Chapter 1" value="'+cwE(w.chapterTitle||'')+'"><small>Leave blank for Chapter 1.</small>':'')+'<label for=st-new-chapter-title>New chapter title</label><input id=st-new-chapter-title maxlength=100 placeholder="Chapter '+(count+2)+'"><small>Leave blank to use its number.</small><button type=submit class=blue>Add chapter</button></form>')
}
function studioAddChapterConfirm(){
 const first=document.getElementById('st-first-title'),next=document.getElementById('st-new-chapter-title'),w=studioState.work;
 if(!next||!w?.id||studioState.dirty||studioState.acting)return;
 if(first)studioState.firstTitle=first.value;
 w.chapters.push({id:-1,position:w.chapters.length+2,title:next.value,body:'',status:'draft',revision:0,note:''});
 studioState.chapter=-1;studioState.dirty=true;document.querySelector('dialog')?.close();studioStatus('Unsaved chapter — click Save draft.');studioDraw()
}
async function studioChapterAction(action,extra={}){
 const w=studioState.work,c=studioChapter();if(!w||studioState.acting||studioState.conflict)return;
 if(studioState.dirty&&action!=='chapter-delete'){studioStatus('Save your draft before making this change.');return}
 studioState.acting=true;studioLock();
 try{
  if(action==='chapter-delete'&&c?.id===-1){w.chapters=w.chapters.filter(x=>x.id!==-1);studioResetEditor();studioState.chapter=0;studioState.dirty=false;studioState.status='Unsaved chapter discarded.';return}
  const r=await studioApi(action,{id:w.id,revision:w.revision,...(c?{chapterId:c.id}:{}),...extra});
  studioResetEditor();studioState.work=r.work;studioState.dirty=false;studioState.status=action==='version-restore'?'Version restored and saved privately.':action==='chapter-delete'?'Chapter moved to recycle bin.':'Saved privately.';
  if(action==='chapter-delete')studioState.chapter=0;
 }catch(e){studioState.conflict=e.status===409;studioStatus(e.message)}
 finally{studioState.acting=false;studioDraw()}
}
async function studioSubmitChapter(){
 const c=studioChapter(),w=studioState.work;if(!c||c.status!=='draft'||studioState.acting||studioState.conflict)return;
 if(w.status!=='published'||w.chapters.some(x=>x.position<c.position&&x.status!=='published')){studioStatus('Publish the previous chapter first.');return}
 if(studioWords(c.body)<20){studioStatus('Add at least 20 words before submitting.');return}
 if(!studioConfirmPrivacy('Submit this chapter for review'))return;
 studioState.acting=true;studioLock();
 try{if(!await studioFlush())return;const r=await studioApi('chapter-submit',{...studioCurrentPayload(),acknowledged:true});studioState.work=r.work;studioState.dirty=false;studioStatus('Submitted for teacher review.')}
 catch(e){studioState.conflict=e.status===409;studioStatus(e.message)}finally{studioState.acting=false;studioDraw()}
}
function studioChapterDrag(e,id){const c=studioState.work?.chapters?.find(x=>x.id===id);if(c?.status!=='draft'){e.preventDefault();return}e.dataTransfer.setData('text/plain',String(id));e.dataTransfer.effectAllowed='move'}
function studioChapterDrop(e,target){e.preventDefault();studioReorderChapter(Number(e.dataTransfer.getData('text/plain')),target)}
function studioReorderChapter(id,target){
 const list=(studioState.work?.chapters||[]).filter(c=>c.status==='draft').map(c=>c.id),a=list.indexOf(id),b=list.indexOf(target);
 if(a<0||b<0||a===b)return;list.splice(a,1);list.splice(b,0,id);studioChapterAction('chapter-reorder',{order:list})
}
function studioChapterMove(step){const c=studioChapter(),list=(studioState.work?.chapters||[]).filter(x=>x.status==='draft'),i=list.findIndex(x=>x.id===c?.id);if(i>=0&&list[i+step])studioReorderChapter(c.id,list[i+step].id)}
