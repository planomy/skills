const studioRecoveryPrefix=()=>live?.uid&&!live.admin?'scribblab-studio-v1:'+live.uid+':':'';
const studioUnique=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function studioResetRecovery(){studioState.key=null;studioState.attempt=null;studioState.local=false;studioState.started=0;studioState.retries=0;clearTimeout(studioState.timer)}
function studioResetEditor(){studioResetRecovery();studioState.coverChange=undefined;studioState.firstTitle=undefined}
function studioCurrentPayload(){const w=studioState.work,c=studioChapter();return c?{id:w.id,revision:w.revision,chapterId:c.id,chapterTitle:c.title,body:c.body,...(c.id===-1&&studioState.firstTitle!==undefined?{firstTitle:studioState.firstTitle}:{})}:{...studioPayload(w),...(studioState.coverChange!==undefined?{image:studioState.coverChange}:{})}}
const studioSaveAction=p=>p.id===0?'create':p.chapterId===-1?'chapter-create':p.chapterId?'chapter-save':'save';
function studioJournal(){
 const w=studioState.work,prefix=studioRecoveryPrefix(),snapshot=studioState.attempt;if(!w||!prefix||!snapshot)return false;
 try{if(!studioState.key)studioState.key=prefix+studioUnique();
 localStorage.setItem(studioState.key,JSON.stringify({payload:snapshot,attempt:snapshot,title:w.title||'Untitled',savedAt:Date.now(),genre:w.genre,theme:w.theme}));return studioState.local=true}catch{return studioState.local=false}
}
function studioClearJournal(){try{if(studioState.key)localStorage.removeItem(studioState.key)}catch{}studioResetRecovery()}
function studioRecoveryItems(){
 const prefix=studioRecoveryPrefix(),items=[];if(!prefix)return items;
 try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key?.startsWith(prefix))continue;try{const data=JSON.parse(localStorage.getItem(key));if(data?.payload&&typeof data.payload.body==='string'&&Number.isSafeInteger(data.payload.id))items.push({...data,key})}catch{}}}catch{}
 return items.sort((a,b)=>b.savedAt-a.savedAt)
}
let studioRecoveryShown=[];
function studioRecoveryPanel(){
 const items=studioRecoveryShown=studioRecoveryItems();
 return items.length?'<section class=st-recovery><h2>Writing to recover</h2><p>These copies are saved on this device, not necessarily on the server.</p>'+items.map((r,i)=>'<div class=st-recovery-row><div><b>'+cwE(r.title)+(r.payload.chapterId?' — '+cwE(r.payload.chapterTitle||'Chapter'):'')+'</b><small>'+new Date(r.savedAt).toLocaleString()+' · '+studioWords(r.payload.body)+' words</small></div><button onclick="studioRecover('+i+')">Recover</button><button onclick="studioDownloadRecovery('+i+')">Download</button><button onclick="studioDiscardRecovery('+i+')">Discard</button></div>').join('')+'</section>':''
}
function studioShownItem(i){const old=studioRecoveryShown[i],item=studioRecoveryItems().find(r=>r.key===old?.key);if(item&&item.savedAt!==old.savedAt){alert('This recovery copy has changed in another tab. Refresh My Studio before continuing.');studioDraw();return null}return item}
function studioDiscardRecovery(i){const item=studioShownItem(i);if(!item||!confirm('Discard this device recovery copy? Only the server-saved version, if any, will remain.'))return;try{localStorage.removeItem(item.key);studioDraw()}catch{alert('Could not remove the copy.')}}
function studioDownloadRecovery(i){const item=studioShownItem(i);if(item)studioDownloadText(item.title,[{title:item.payload.chapterTitle||'',body:item.payload.body}])}
async function studioRecover(i){
 const item=studioShownItem(i);if(!item||studioState.acting||!studioConfirmPrivacy('Recover and save'))return;const p=item.payload;studioState.acting=true;
 try{
  let result;
  // Replay confirmed attempts exactly; a lost response must not create a second book.
  if(item.attempt){try{result=await studioApi(studioSaveAction(item.attempt),item.attempt)}catch(e){if(e.status!==404&&e.status!==409)throw e}}
  // Older device journals may contain newer writing than their recorded attempt.
  // Keep that writing instead of discarding it after the earlier attempt replays.
  if(result&&Object.keys(p).some(k=>!['saveId','acknowledged'].includes(k)&&p[k]!==item.attempt[k])){
   const newer={...p,id:result.work.id,revision:result.work.revision,...(p.chapterId?{chapterId:result.chapterId||p.chapterId}:{}),saveId:studioUnique(),acknowledged:true};
   result=await studioApi(studioSaveAction(newer),newer);
  }
  if(!result&&p.id>0&&p.chapterId!==-1){
   try{const w=(await studioApi('get',{id:p.id})).work,c=p.chapterId?w.chapters.find(x=>x.id===p.chapterId):null;
    if(w.revision===p.revision&&(!p.chapterId||c)&&(c||w).status==='draft')result=await studioApi(studioSaveAction(p),{...p,saveId:studioUnique(),acknowledged:true});
   }catch(e){if(e.status!==404&&e.status!==409)throw e}
  }
  if(!result){
   if(!confirm('The original may have changed or been deleted. Recover this writing as a separate private draft?'))return;
   result=await studioApi('create',{id:0,revision:0,title:((p.chapterId?item.title+' — '+(p.chapterTitle||'Chapter'):p.title||item.title)+' (recovered)').slice(0,100),body:p.body,genre:p.genre||item.genre||'Adventure',theme:p.theme||item.theme||'midnight',chapterTitle:p.chapterTitle||'',...(p.image!=null?{image:p.image}:{}),...(p.coverTemplate?{coverTemplate:p.coverTemplate}:{}),saveId:studioUnique(),acknowledged:true});
  }
  localStorage.removeItem(item.key);studioResetEditor();studioState.work=result.work;studioState.chapter=result.chapterId||((p.chapterId>0&&result.work.id===p.id)?p.chapterId:0);studioState.dirty=false;studioState.conflict=false;studioStatus('Recovered and saved privately.');
 }catch(e){alert(e.message+' Your device copy has not been discarded.')}finally{studioState.acting=false;studioDraw()}
}
function studioConfirmPrivacy(action){return confirm(action+'?\n\nI confirm that my writing and cover contain no real names, school names, addresses, contact details, personal photos or other identifying information. I have permission to use my cover.')}
async function studioCanLeave(){
 if(studioState.acting||studioState.inflight)return false;
 if(studioState.dirty&&!confirm('Leave without saving? Your changes will be lost. Only the last saved version will remain.'))return false;
 studioResetEditor();studioState.work=null;studioState.chapter=0;studioState.dirty=false;studioState.conflict=false;studioState.status='';studioDraw();return true
}
