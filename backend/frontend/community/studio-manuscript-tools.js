function studioDownloadText(title,parts){
 const esc=s=>String(s||'').replace(/[\s\S]/g,ch=>{const n=ch.charCodeAt(0);return ch==='\\'||ch==='{'||ch==='}'?'\\'+ch:ch==='\n'?'\\par\n':ch==='\r'?'':ch==='\t'?'\\tab ':n<32||n>126?'\\u'+(n>32767?n-65536:n)+'?':ch});
 const content='{\\rtf1\\ansi\\uc1\\deff0{\\fonttbl{\\f0 Calibri;}}\\fs24\\b\\fs36 '+esc(title)+'\\b0\\fs24\\par\\par '+parts.map(p=>(p.title?'\\b '+esc(p.title)+'\\b0\\par ':'')+esc(p.body)+'\\par\\par ').join('')+'}';
 const url=URL.createObjectURL(new Blob([content],{type:'application/rtf'})),a=document.createElement('a');
 a.href=url;a.download=(String(title||'My writing').replace(/[\\/:*?"<>|]/g,'_').slice(0,90)||'My writing')+'.rtf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function studioManuscriptParts(w){const multi=w.chapters?.length;return [{title:multi?chapterLabel(1,w.chapterTitle):w.chapterTitle||'',body:w.body},...(w.chapters||[]).map(c=>({title:chapterLabel(c.position,c.title),body:c.body}))]}
// A gentle personal-backup reminder, once per device/account per week.
const studioReminderSeen=new Map()
const studioReminderKey=()=>live?.uid&&!live.admin?'scribblab-manuscript-reminder:'+live.uid:''
function studioReminderDue(w,at=Date.now()){
 const key=studioReminderKey();if(!key||!w||studioManuscriptParts(w).reduce((n,p)=>n+studioWords(p.body||''),0)<250)return false
 let previous=studioReminderSeen.get(key)||0
 try{previous=Math.max(previous,Number(localStorage.getItem(key))||0)}catch{}
 return !previous||at-previous>=7*86400000
}
function studioDismissDownloadReminder(){
 const key=studioReminderKey();if(key){const at=Date.now();studioReminderSeen.set(key,at);try{localStorage.setItem(key,String(at))}catch{}}
 document.getElementById('st-download-reminder')?.remove()
}
function studioMaybePromptDownload(){
 try{
  const root=document.getElementById('studio-root'),w=studioState.work
  if(mode!=='studio'||!root||document.getElementById('st-download-reminder')||!studioReminderDue(w))return
  const toast=document.createElement('aside');toast.id='st-download-reminder';toast.className='st-download-reminder';toast.setAttribute('aria-label','Manuscript backup reminder')
  toast.innerHTML='<div role="status"><b>Keep a copy of your writing</b><p>Your work is saved on bobblab. Keep a copy on your own device, too.</p></div><div class="st-reminder-actions"><button type="button" onclick="studioDismissDownloadReminder()">Later</button><button type="button" class="blue" onclick="studioDownload()">Download manuscript</button></div>'
  root.append(toast)
  const key=studioReminderKey(),at=Date.now();studioReminderSeen.set(key,at);try{localStorage.setItem(key,String(at))}catch{}
 }catch{} // a reminder must never interfere with saving
}
function studioDownload(){const w=studioState.work;if(w){studioDownloadText(w.title||'Untitled',studioManuscriptParts(w));studioDismissDownloadReminder()}}
function studioPrint(){
 const w=studioState.work;if(!w)return;
 const page=window.open('','_blank');if(!page){alert('Allow pop-ups to print or save a PDF. You can still download the Word-compatible copy.');return}
 page.opener=null;page.document.write('<!doctype html><html><head><meta charset=utf-8><title>'+cwE(w.title||'Untitled')+'</title><style>body{font:12pt Georgia,serif;line-height:1.65;max-width:760px;margin:2cm auto;padding:0 1cm}h1,h2{line-height:1.25;break-after:avoid}p{white-space:pre-wrap;overflow-wrap:anywhere}section+section{break-before:page}@media print{body{margin:0;padding:0}button{display:none}} </style></head><body><button onclick="window.print()">Print / Save as PDF</button><h1>'+cwE(w.title||'Untitled')+'</h1>'+studioManuscriptParts(w).map(p=>'<section>'+(p.title?'<h2>'+cwE(p.title)+'</h2>':'')+'<p>'+cwE(p.body)+'</p></section>').join('')+'</body></html>');page.document.close();page.focus();
}
const studioTools=editable=>'<div class=st-recovery-tools>'+(editable&&studioState.work?.id&&studioState.chapter!==-1?'<button onclick="studioHistoryOpen()">Version history</button>':'')+'<button onclick="studioDownload()">Download for Word</button><button onclick="studioPrint()">Print / Save PDF</button></div>';
async function studioHistoryOpen(){
 if(studioState.acting)return;const w=studioState.work,c=studioChapter();if(!w?.id||c?.id===-1)return;if(studioState.dirty){studioStatus('Save your draft before viewing version history.');return}studioState.acting=true;
 try{
  studioLock();
  const d=cwModal('Version history','<p>Loading…</p>');
  const data=await studioApi('history',{id:w.id,chapterId:c?.id||0});
  if(!d.open)return;
  cwModal('Version history','<p>Up to 100 saved versions of this chapter. Restoring a version keeps your current writing in the history too.</p>'+(data.versions.length?data.versions.map((v,i)=>'<div class=st-recovery-row><div><b>'+new Date(v.savedAt).toLocaleString()+'</b><small>'+v.words+' words'+(i===0?' · Latest saved version':'')+'</small></div><button onclick="studioVersionPreview('+v.id+')">View</button></div>').join(''):'<p>No saved versions yet. Write something and save it first.</p>'));
 }catch(e){alert(e.message)}finally{studioState.acting=false;studioDraw()}
}
async function studioVersionPreview(id){
 const w=studioState.work;if(!w)return;try{
 const r=await studioApi('version-preview',{id:w.id,chapterId:studioState.chapter,versionId:id});
 cwModal('Saved version','<h3>'+cwE(r.content.chapterTitle||r.content.title||'Untitled')+'</h3><div class=st-version-text>'+cwE(r.content.body)+'</div><div class=st-recovery-tools><button onclick="studioHistoryOpen()">Back to versions</button><button class=blue onclick="studioVersionRestore('+id+')">Restore this version</button></div>');
 }catch(e){alert(e.message)}
}
async function studioVersionRestore(id){
 if(!confirm('Restore this version? Your current writing will remain in version history.')||studioState.acting)return;
 document.querySelector('dialog')?.close();await studioChapterAction('version-restore',{chapterId:studioState.chapter,versionId:id})
}
async function studioTrashOpen(){
 if(studioState.acting)return;const d=cwModal('Recycle bin','<p>Loading…</p>');try{
 const r=await studioApi('trash-list');if(!d.open)return;
 cwModal('Recycle bin','<p>Deleted writing can be recovered for 30 days. If a book was also deleted, restore the book before its individual chapters.</p>'+(r.items.length?r.items.map(t=>'<div class=st-recovery-row><div><b>'+cwE(t.title)+'</b><small>Recover until '+new Date(t.expiresAt).toLocaleDateString()+'</small></div><button onclick="studioTrashRestore('+t.id+')">Restore</button></div>').join(''):'<p>Your recycle bin is empty.</p>'))
 }catch(e){if(d.open)cwModal('Recycle bin','<p role=alert>'+cwE(e.message)+'</p>')}
}
async function studioTrashRestore(id){
 if(studioState.acting)return;studioState.acting=true;try{
 const r=await studioApi('trash-restore',{trashId:id});document.querySelector('dialog')?.close();studioResetEditor();studioState.work=r.work;studioState.chapter=r.chapterId||0;studioState.dirty=false;studioState.conflict=false;studioStatus('Restored as a private draft.');
 }catch(e){alert(e.message)}finally{studioState.acting=false;studioDraw()}
}
