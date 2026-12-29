function deskShowStreak(){
 if(deskDismissMatching('.desk-streak-panel'))return;
 const p=cw.data?.progress,streak=Number(p?.streak||0),wk=p?.current;
 const goals=Number((wk?.rounds||0)>=3)+Number((wk?.paragraphs||0)>=1)+Number(!!wk?.submitted);
 cwModal('Writing streak','<div class=desk-streak-panel><div class=desk-streak-large>'+rewardIcon('flame')+'<strong>'+streak+' '+(streak===1?'week':'weeks')+'</strong></div><p>Complete three skill rounds, a paragraph and the Weekly Challenge to keep your streak going.</p><p>'+goals+' of 3 goals completed this week.</p><button type=button onclick="deskDismissMatching(\'.desk-streak-panel\');ssNavigate(\'achievements\')">My achievements</button></div>')
}
function deskCabinetLock(){alert('No Bobblewick has ever been able to unlock this drawer! What could be hidden inside?')}
function deskAuthorButton(){
 const n=currentAuthorUnread();
 return '<details class=desk-author-activity name=desk-header-menu><summary class=desk-account-icon data-author-activity-nav aria-label="Author activity" aria-description="'+n+' unread author activity notifications" title="Author activity"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 19v-2a6 6 0 0 1 10-4M12 20l1-4 6-6 3 3-6 6-4 1z"/></svg>'+(n?'<span class=ss-notice-count aria-hidden=true>'+n+'</span>':'')+'</summary><div class=desk-author-popover aria-live=polite><p role=status>Loading author activity…</p></div></details>'
}
async function deskLoadAuthorActivity(menu){
 const pop=menu.querySelector('.desk-author-popover'),owner=live?.uid;
 if(!pop)return;
 pop.innerHTML='<p role=status>Loading author activity…</p>';
 try{
  const r=await studioApi('author-activity');
  if(!menu.isConnected||!menu.open||live?.uid!==owner)return;
  studioState.activity=r.activity||null;
  pop.innerHTML=(studioAuthorActivity()||'<p>No author activity yet.</p>')+'<button type=button onclick="this.closest(\'.desk-author-activity\').open=false;ssNavigate(\'notifications\')">View notifications'+(currentAuthorUnread()?' ('+currentAuthorUnread()+')':'')+' →</button>'
 }catch(e){if(menu.isConnected&&menu.open&&live?.uid===owner)pop.innerHTML='<p role=alert>Could not load author activity.</p><button type=button onclick="deskLoadAuthorActivity(this.closest(\'.desk-author-activity\'))">Retry</button>'}
}
let deskManagingProjects=false,deskCabinetTrash=null;
function deskProjectCardHTML(w){
 const title=cwE(w.title||'Untitled'),card='<button type=button class="desk-project-card'+(studioState.work?.id===w.id?' current':'')+'" title="'+cwE((w.title||'Untitled')+' · '+(w.genre||''))+'" aria-label="'+cwE((w.title||'Untitled')+' · '+studioLabel(w.status))+'" onclick="deskProjectOpen('+w.id+')">'+discoverCover(studioBook(w))+'<span class=desk-project-info><span class="desk-project-status desk-book-'+cwE(w.status)+'">'+cwE(studioLabel(w.status))+(w.chapterCount>1?' · '+w.chapterCount+' chapters':'')+'</span></span></button>';
 if(!deskManagingProjects)return card;
 return '<div class=desk-manage-slot>'+card+'<div class=desk-manage-actions><button type=button aria-label="'+(w.status==='draft'?'Edit ':'Open ')+title+'" onclick="deskProjectOpen('+w.id+')">'+(w.status==='draft'?'Edit':'Open')+'</button>'+(w.status==='draft'?'<button type=button class=desk-manage-delete aria-label="Delete '+title+'" onclick="deskManageDelete('+w.id+')">Delete</button>':'')+'</div></div>'
}
function deskCabinetTrashHTML(){
 const t=deskCabinetTrash;
 return '<section class=desk-cabinet-trash aria-label="Recycle bin"><h3>Recycle bin</h3>'+(t.loading?'<p role=status>Loading…</p>':t.error?'<p role=alert>'+cwE(t.error)+'</p><button type=button onclick="deskManageTrash()">Retry</button>':t.items.length?'<p>Recover deleted writing within 30 days. Restore a deleted book before its chapters.</p>'+t.items.map(item=>'<div class=desk-trash-row><div><strong>'+cwE(item.title)+'</strong><small>Recover until '+new Date(item.expiresAt).toLocaleDateString()+'</small></div><button type=button '+(t.restoring?'disabled ':'')+'onclick="deskCabinetRestore('+item.id+')">Restore</button></div>').join(''):'<p>Your recycle bin is empty.</p>')+'</section>'
}
function deskProjectsHTML(){
 const q=deskProjectQuery.trim().toLowerCase(),list=deskProjects.filter(w=>(deskProjectFilter==='all'||w.status===deskProjectFilter)&&(!q||[w.title,w.genre].some(v=>String(v||'').toLowerCase().includes(q))));
 const pages=Math.max(1,Math.ceil(list.length/3));deskProjectPage=Math.min(deskProjectPage,pages-1);
 const shown=list.slice(deskProjectPage*3,deskProjectPage*3+3);
 const controls='<div class=desk-project-controls aria-label="Filter my projects">'+[['all','All projects'],['draft','Drafts'],['pending','Awaiting review'],['published','Published']].map(([key,label])=>'<button type=button onclick="deskFilterProjects(\''+key+'\')" aria-pressed="'+(deskProjectFilter===key)+'">'+label+'</button>').join('')+'</div>';
 const cards=deskProjectsLoading?'<p role=status>Loading your projects…</p>':deskProjectsError?'<p role=alert>'+cwE(deskProjectsError)+'</p><button type=button onclick="deskLoadProjects()">Retry</button>':shown.length?shown.map(deskProjectCardHTML).join(''):'<p>'+(deskProjectFilter==='all'&&!q?'Your next story starts here.':'No matching projects.')+'</p>';
 const arrows=!deskCabinetTrash&&pages>1?'<button class="desk-cabinet-arrow desk-cabinet-prev" type=button aria-label="Previous projects" '+(!deskProjectPage?'disabled':'')+' onclick="deskProjectTurn(-1)">‹</button><button class="desk-cabinet-arrow desk-cabinet-next" type=button aria-label="Next projects" '+(deskProjectPage>=pages-1?'disabled':'')+' onclick="deskProjectTurn(1)">›</button>':'';
 const toolbar='<div class=desk-project-toolbar>'+(deskManagingProjects?'<button type=button onclick="'+(deskCabinetTrash?'deskCloseCabinetTrash()':'deskManageTrash()')+'">'+(deskCabinetTrash?'← Projects':'Recycle bin')+'</button>':'')+'<button type=button aria-pressed="'+deskManagingProjects+'" onclick="deskProjectManage()">'+(deskManagingProjects?'Done':'Manage')+'</button><button type=button class=blue onclick="deskProjectNew()">＋ New project</button></div>';
 return '<button type=button class=desk-cabinet-lock aria-label="Try the locked drawer" title="Try the locked drawer" onclick="deskCabinetLock()"></button>'+(deskCabinetTrash?deskCabinetTrashHTML():'<div class="desk-project-grid'+(deskManagingProjects?' is-managing':'')+'">'+cards+'</div>')+arrows+'<div class=desk-cabinet-footer><div class=desk-cabinet-row>'+(deskCabinetTrash?'':controls+'<input id=desk-project-search type=search aria-label="Search projects" placeholder="Search projects…" value="'+cwE(deskProjectQuery)+'" oninput="deskSearchProjects(this.value)">'+(pages>1?'<small role=status>'+(deskProjectPage+1)+' / '+pages+'</small>':''))+toolbar+'</div></div>'
}
function deskRefreshProjects(){
 const panel=document.querySelector('dialog[open] .desk-project-panel');if(!panel)return;
 const search=document.getElementById('desk-project-search'),focused=search&&document.activeElement===search,pos=focused?search.selectionStart:null;
 panel.innerHTML=deskProjectsHTML();
 if(focused){const next=document.getElementById('desk-project-search');next?.focus({preventScroll:true});if(pos!==null)try{next.setSelectionRange(pos,pos)}catch{}}
}
function deskSearchProjects(q){deskProjectQuery=q;deskProjectPage=0;deskRefreshProjects()}
function deskProjectTurn(delta){deskProjectPage=Math.max(0,deskProjectPage+delta);deskRefreshProjects()}
async function deskLoadProjects(){
 const seq=++deskProjectsSeq;deskProjectsLoading=true;deskProjectsError='';deskRefreshProjects();
 try{const r=await studioApi('list');if(seq!==deskProjectsSeq)return;deskProjects=r.works||[];studioState.alias=r.alias||studioState.alias}
 catch(e){if(seq===deskProjectsSeq)deskProjectsError=e.message}
 finally{if(seq===deskProjectsSeq){deskProjectsLoading=false;deskRefreshProjects()}}
}
// The shared dialog may be closed or repurposed by another header action.
 // Synchronise explicit layer classes with its actual open/content state.
 let deskCabinetObserver=null;
 function deskSyncCabinetLayer(d){
  const active=d.open&&!!d.querySelector('.desk-project-panel');
  d.classList.toggle('desk-studio-cabinet',active);
  document.body.classList.toggle('desk-studio-open',active)
 }
 function deskToggleProjects(manage=false){
 if(deskDismissMatching('.desk-project-panel'))return;
 deskManagingProjects=manage===true;deskCabinetTrash=null;deskProjectFilter='all';deskProjectQuery='';deskProjectPage=0;deskProjectsLoading=true;
 const d=document.querySelector('dialog');
 if(!deskCabinetObserver)deskCabinetObserver=new MutationObserver(()=>deskSyncCabinetLayer(d));
 deskCabinetObserver.observe(d,{childList:true,attributes:true,attributeFilter:['open']});
 d.classList.add('desk-studio-cabinet');document.body.classList.add('desk-studio-open');
 try{cwModal('My Studio','<div class=desk-project-panel>'+deskProjectsHTML()+'</div>',false)}
 finally{deskSyncCabinetLayer(d)}
 return deskLoadProjects()
}
function deskFilterProjects(filter){
 if(!['all','draft','published','pending'].includes(filter))return;
 deskProjectFilter=filter;deskProjectPage=0;deskRefreshProjects()
}
async function deskProjectOpen(id){
 deskDismissMatching('.desk-project-panel,.desk-manage-panel');await deskSelectProject(id)
}
async function deskProjectNew(){
 deskDismissMatching('.desk-project-panel,.desk-manage-panel');await deskNewWriting()
}
function deskProjectManage(){
 if(!document.querySelector('dialog[open] .desk-project-panel'))return deskToggleProjects(true);
 deskManagingProjects=!deskManagingProjects;deskCabinetTrash=null;deskRefreshProjects();
 document.querySelector('.desk-project-toolbar button[aria-pressed]')?.focus({preventScroll:true})
}
async function deskSaveBeforeSwitch(){
 if(studioState.acting||studioState.inflight||studioState.loading||studioState.conflict)return false;
 if(!studioState.work||!studioState.dirty)return true;
 if(!studioConfirmPrivacy('Save the current draft before switching projects'))return false;
 studioState.acting=true;studioLock();
 try{return !!(await studioFlush())&&!studioState.dirty}
 finally{studioState.acting=false;studioDraw()}
}
async function deskSelectProject(id,reload=false){
 if(!Number.isSafeInteger(id)||id<=0||!await deskLeave())return;
 if(mode!=='studio'){await deskOpenHome();if(mode!=='studio')return}
 if(studioState.work?.id===id&&!reload)return true;
 if(!await deskSaveBeforeSwitch())return;
 deskProjectBusy=true;
 try{await studioOpen(id);if(studioState.error){studioStatus(studioState.error);return false}return studioState.work?.id===id}
 finally{deskProjectBusy=false;deskRefreshShelf();deskRefreshProjects()}
}
async function deskNewWriting(){
 if(!await deskLeave())return;
 if(mode!=='studio'){await deskOpenHome();if(mode!=='studio')return}
 if(!await deskSaveBeforeSwitch())return;
 if(studioState.work&&!await studioCanLeave())return;
 await studioNew();deskRefreshShelf()
}
function deskManageProjects(){return deskProjectManage()}
async function deskManageDelete(id){
 const w=deskProjects.find(w=>w.id===id&&w.status==='draft');
 if(!w||studioState.acting||studioState.inflight||studioState.loading||deskProjectBusy)return;
 if(studioState.work?.id===id&&(studioState.dirty||studioState.conflict)){alert('Save or resolve changes to this draft before deleting it.');return}
 if(!confirm('Move "'+(w.title||'Untitled')+'" and its chapters to the recycle bin for 30 days?'))return;
 const owner=live?.uid;
 studioState.acting=true;studioLock();
 try{await studioApi('delete',{id,revision:w.revision})}
 catch(e){alert(e.message);return}
 finally{if(live?.uid===owner){studioState.acting=false;studioDraw()}}
 if(live?.uid!==owner)return;
 if(studioState.work?.id===id){await studioCanLeave();if(mode==='studio')await studioNew()}
 deskRefreshShelf();await deskLoadProjects()
}
function deskCloseCabinetTrash(){deskCabinetTrash=null;deskRefreshProjects()}
async function deskManageTrash(){
 const owner=live?.uid,t={loading:true,error:'',items:[],restoring:false};deskCabinetTrash=t;deskRefreshProjects();
 try{const r=await studioApi('trash-list');if(live?.uid===owner&&deskCabinetTrash===t)t.items=r.items||[]}
 catch(e){if(live?.uid===owner&&deskCabinetTrash===t)t.error=e.message}
 finally{if(live?.uid===owner&&deskCabinetTrash===t){t.loading=false;deskRefreshProjects()}}
}
async function deskCabinetRestore(id){
 const t=deskCabinetTrash,owner=live?.uid;
 if(!t||t.restoring||!t.items.some(item=>item.id===id)||!await deskSaveBeforeSwitch()||deskCabinetTrash!==t||live?.uid!==owner)return;
 t.restoring=true;studioState.acting=true;studioLock();deskRefreshProjects();
 try{
  const r=await studioApi('trash-restore',{trashId:id});
  if(live?.uid!==owner)return;
  if(studioState.work?.id===r.work.id){studioState.work=r.work;studioStatus('Restored as a private draft.')}
  t.items=t.items.filter(item=>item.id!==id)
 }catch(e){if(live?.uid===owner)alert(e.message)}
 finally{if(live?.uid===owner){t.restoring=false;studioState.acting=false;studioDraw();deskRefreshShelf();await deskLoadProjects()}}
}
