function deskShowStreak(){
 if(deskDismissMatching('.desk-streak-panel'))return;
 const p=cw.data?.progress,streak=Number(p?.streak||0),wk=p?.current;
 const goals=Number((wk?.rounds||0)>=3)+Number((wk?.paragraphs||0)>=1)+Number(!!wk?.submitted);
 cwModal('Writing streak','<div class=desk-streak-panel><div class=desk-streak-large>'+rewardIcon('flame')+'<strong>'+streak+' '+(streak===1?'week':'weeks')+'</strong></div><p>Complete three skill rounds, a paragraph and the Weekly Challenge to keep your streak going.</p><p>'+goals+' of 3 goals completed this week.</p><button type=button onclick="deskDismissMatching(\'.desk-streak-panel\');ssNavigate(\'achievements\')">My achievements</button></div>')
}
function deskCabinetLock(){alert('No Bobblewick has ever been able to unlock this drawer! What could be hidden inside?')}
function deskAuthorButton(){
 return '<details class=desk-author-activity name=desk-header-menu><summary class=desk-account-icon aria-label="Author activity" title="Author activity"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M3 19v-2a6 6 0 0 1 10-4M12 20l1-4 6-6 3 3-6 6-4 1z"/></svg></summary><div class=desk-author-popover aria-live=polite><p role=status>Loading author activity…</p></div></details>'
}
async function deskLoadAuthorActivity(menu){
 const pop=menu.querySelector('.desk-author-popover'),owner=live?.uid;
 if(!pop)return;
 pop.innerHTML='<p role=status>Loading author activity…</p>';
 try{
  const r=await studioApi('author-activity');
  if(!menu.isConnected||!menu.open||live?.uid!==owner)return;
  studioState.activity=r.activity||null;
  pop.innerHTML=studioAuthorActivity()||'<p>No author activity yet.</p>'
 }catch(e){if(menu.isConnected&&menu.open&&live?.uid===owner)pop.innerHTML='<p role=alert>Could not load author activity.</p><button type=button onclick="deskLoadAuthorActivity(this.closest(\'.desk-author-activity\'))">Retry</button>'}
}
function deskProjectsHTML(){
 const q=deskProjectQuery.trim().toLowerCase(),list=deskProjects.filter(w=>(deskProjectFilter==='all'||w.status===deskProjectFilter)&&(!q||[w.title,w.genre].some(v=>String(v||'').toLowerCase().includes(q))));
 const pages=Math.max(1,Math.ceil(list.length/3));deskProjectPage=Math.min(deskProjectPage,pages-1);
 const shown=list.slice(deskProjectPage*3,deskProjectPage*3+3);
 const controls='<div class=desk-project-controls aria-label="Filter my projects">'+[['all','All projects'],['draft','Drafts'],['pending','Awaiting review'],['published','Published']].map(([key,label])=>'<button type=button onclick="deskFilterProjects(\''+key+'\')" aria-pressed="'+(deskProjectFilter===key)+'">'+label+'</button>').join('')+'</div>';
 const cards=deskProjectsLoading?'<p role=status>Loading your projects…</p>':deskProjectsError?'<p role=alert>'+cwE(deskProjectsError)+'</p><button type=button onclick="deskLoadProjects()">Retry</button>':shown.length?shown.map(w=>'<button type=button class="desk-project-card'+(studioState.work?.id===w.id?' current':'')+'" title="'+cwE((w.title||'Untitled')+' · '+(w.genre||''))+'" aria-label="'+cwE((w.title||'Untitled')+' · '+studioLabel(w.status))+'" onclick="deskProjectOpen('+w.id+')">'+discoverCover(studioBook(w))+'<span class=desk-project-info><span class="desk-project-status desk-book-'+cwE(w.status)+'">'+cwE(studioLabel(w.status))+(w.chapterCount>1?' · '+w.chapterCount+' chapters':'')+'</span></span></button>').join(''):'<p>'+(deskProjectFilter==='all'&&!q?'Your next story starts here.':'No matching projects.')+'</p>';
 const arrows=pages>1?'<button class="desk-cabinet-arrow desk-cabinet-prev" type=button aria-label="Previous projects" '+(!deskProjectPage?'disabled':'')+' onclick="deskProjectTurn(-1)">‹</button><button class="desk-cabinet-arrow desk-cabinet-next" type=button aria-label="Next projects" '+(deskProjectPage>=pages-1?'disabled':'')+' onclick="deskProjectTurn(1)">›</button>':'';
 return '<button type=button class=desk-cabinet-lock aria-label="Try the locked drawer" title="Try the locked drawer" onclick="deskCabinetLock()"></button><div class=desk-project-grid>'+cards+'</div>'+arrows+'<div class=desk-cabinet-footer><div class=desk-cabinet-row>'+controls+'<input id=desk-project-search type=search aria-label="Search projects" placeholder="Search projects…" value="'+cwE(deskProjectQuery)+'" oninput="deskSearchProjects(this.value)">'+(pages>1?'<small role=status>'+(deskProjectPage+1)+' / '+pages+'</small>':'')+'<div class=desk-project-toolbar><button type=button onclick="deskProjectManage()">Manage</button><button type=button class=blue onclick="deskProjectNew()">＋ New project</button></div></div></div>'
}
function deskRefreshProjects(){
 const manage=document.querySelector('dialog[open] .desk-manage-panel');if(manage){manage.innerHTML=deskManageProjectsHTML();return}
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
function deskToggleProjects(){
 if(deskDismissMatching('.desk-project-panel'))return;
 deskProjectFilter='all';deskProjectQuery='';deskProjectPage=0;deskProjectsLoading=true;
 cwModal('My Studio','<div class=desk-project-panel>'+deskProjectsHTML()+'</div>',false);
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
async function deskProjectManage(){
 await deskManageProjects()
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
function deskManageProjectsHTML(){
 const toolbar='<div class=desk-manage-toolbar><button type=button onclick="deskToggleProjects()">← My Studio</button><button type=button onclick="deskManageTrash()">Recycle bin</button><button type=button class=blue onclick="deskProjectNew()">＋ New project</button></div>';
 if(deskProjectsLoading)return toolbar+'<p role=status>Loading projects…</p>';
 if(deskProjectsError)return toolbar+'<p role=alert>'+cwE(deskProjectsError)+'</p><button type=button onclick="deskLoadProjects()">Retry</button>';
 if(!deskProjects.length)return toolbar+'<p>No projects yet.</p>';
 return toolbar+['draft','pending','published'].map(status=>{
  const works=deskProjects.filter(w=>w.status===status);
  if(!works.length)return '';
  return '<section class=desk-manage-group><h3>'+({draft:'Drafts',pending:'Awaiting review',published:'Published'})[status]+'</h3>'+works.map(w=>'<div class=desk-manage-row><div><strong>'+cwE(w.title||'Untitled')+'</strong><small>'+cwE(w.genre||'')+(w.chapterCount>1?' · '+w.chapterCount+' chapters':'')+'</small></div><button type=button onclick="deskProjectOpen('+w.id+')">'+(status==='draft'?'Edit':'Open')+'</button>'+(status==='draft'?'<button type=button class=desk-manage-delete aria-label="Delete '+cwE(w.title||'Untitled')+'" onclick="deskManageDelete('+w.id+')">Delete</button>':'')+'</div>').join('')+'</section>'
 }).join('')
}
async function deskManageProjects(){
 if(!await deskLeave())return;
 deskProjectsLoading=true;deskProjectsError='';
 cwModal('Manage projects','<div class=desk-manage-panel>'+deskManageProjectsHTML()+'</div>',false);
 return deskLoadProjects()
}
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
async function deskManageTrash(){
 if(!await deskLeave()||!await deskSaveBeforeSwitch())return;
 deskDismissMatching('.desk-manage-panel');
 if(mode!=='studio'){await deskOpenHome();if(mode!=='studio')return}
 await studioTrashOpen()
}
