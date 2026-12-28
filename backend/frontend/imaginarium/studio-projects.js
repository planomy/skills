function deskShowStreak(){
 if(deskDismissMatching('.desk-streak-panel'))return;
 const p=cw.data?.progress,streak=Number(p?.streak||0),wk=p?.current;
 const goals=Number((wk?.rounds||0)>=3)+Number((wk?.paragraphs||0)>=1)+Number(!!wk?.submitted);
 cwModal('Writing streak','<div class=desk-streak-panel><div class=desk-streak-large>'+rewardIcon('flame')+'<strong>'+streak+' '+(streak===1?'week':'weeks')+'</strong></div><p>Complete three skill rounds, a paragraph and the Weekly Challenge to keep your streak going.</p><p>'+goals+' of 3 goals completed this week.</p><button type=button onclick="deskDismissMatching(\'.desk-streak-panel\');ssNavigate(\'achievements\')">My achievements</button></div>')
}
function deskCabinetLock(){alert('No Bobblewick has ever been able to unlock this drawer! What could be hidden inside?')}
function deskProjectActivityHTML(){
 const a=studioState.activity;if(!a||deskProjectsLoading)return '';
 const count=n=>Number(n||0).toLocaleString('en-AU');
 return '<details class=desk-project-activity><summary aria-label="Your author activity">'+[['Readers',a.readers],['Followers',a.followers],['Reactions',a.reactions]].map(([label,n])=>'<span><b>'+count(n)+'</b> '+label+'</span>').join('')+'</summary><div class=desk-project-activity-detail>'+studioAuthorActivity()+'</div></details>'
}
function deskProjectsHTML(){
 const q=deskProjectQuery.trim().toLowerCase(),list=deskProjects.filter(w=>(deskProjectFilter==='all'||w.status===deskProjectFilter)&&(!q||[w.title,w.genre].some(v=>String(v||'').toLowerCase().includes(q))));
 const pages=Math.max(1,Math.ceil(list.length/3));deskProjectPage=Math.min(deskProjectPage,pages-1);
 const shown=list.slice(deskProjectPage*3,deskProjectPage*3+3);
 const controls='<div class=desk-project-controls aria-label="Filter my projects">'+[['all','All projects'],['draft','Drafts'],['pending','Awaiting review'],['published','Published']].map(([key,label])=>'<button type=button onclick="deskFilterProjects(\''+key+'\')" aria-pressed="'+(deskProjectFilter===key)+'">'+label+'</button>').join('')+'</div>';
 const cards=deskProjectsLoading?'<p role=status>Loading your projects…</p>':deskProjectsError?'<p role=alert>'+cwE(deskProjectsError)+'</p><button type=button onclick="deskLoadProjects()">Retry</button>':shown.length?shown.map(w=>'<button type=button class="desk-project-card'+(studioState.work?.id===w.id?' current':'')+'" title="'+cwE((w.title||'Untitled')+' · '+(w.genre||''))+'" aria-label="'+cwE((w.title||'Untitled')+' · '+studioLabel(w.status))+'" onclick="deskProjectOpen('+w.id+')">'+discoverCover(studioBook(w))+'<span class=desk-project-info><span class="desk-project-status desk-book-'+cwE(w.status)+'">'+cwE(studioLabel(w.status))+(w.chapterCount>1?' · '+w.chapterCount+' chapters':'')+'</span></span></button>').join(''):'<p>'+(deskProjectFilter==='all'&&!q?'Your next story starts here.':'No matching projects.')+'</p>';
 const arrows=pages>1?'<button class="desk-cabinet-arrow desk-cabinet-prev" type=button aria-label="Previous projects" '+(!deskProjectPage?'disabled':'')+' onclick="deskProjectTurn(-1)">‹</button><button class="desk-cabinet-arrow desk-cabinet-next" type=button aria-label="Next projects" '+(deskProjectPage>=pages-1?'disabled':'')+' onclick="deskProjectTurn(1)">›</button>':'';
 return '<button type=button class=desk-cabinet-lock aria-label="Try the locked drawer" title="Try the locked drawer" onclick="deskCabinetLock()"></button><div class=desk-project-grid>'+cards+'</div>'+arrows+'<div class=desk-cabinet-footer><div class=desk-cabinet-row>'+controls+'<input id=desk-project-search type=search aria-label="Search projects" placeholder="Search projects…" value="'+cwE(deskProjectQuery)+'" oninput="deskSearchProjects(this.value)">'+(pages>1?'<small role=status>'+(deskProjectPage+1)+' / '+pages+'</small>':'')+'</div><div class=desk-cabinet-row>'+deskProjectActivityHTML()+'<div class=desk-project-toolbar><button type=button onclick="deskProjectManage()">Manage</button><button type=button class=blue onclick="deskProjectNew()">＋ New project</button></div></div></div>'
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
 try{const [r,a]=await Promise.all([studioApi('list'),studioApi('author-activity').catch(()=>null)]);if(seq!==deskProjectsSeq)return;deskProjects=r.works||[];studioState.activity=a?.activity||null;studioState.alias=r.alias||studioState.alias}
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
 deskDismissMatching('.desk-project-panel');await deskSelectProject(id)
}
async function deskProjectNew(){
 deskDismissMatching('.desk-project-panel');await deskNewWriting()
}
async function deskProjectManage(){
 deskDismissMatching('.desk-project-panel');await deskManageProjects()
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
async function deskManageProjects(){
 if(!await deskLeave()||!await deskSaveBeforeSwitch())return;
 if(studioState.work&&!await studioCanLeave())return;
 await openStudio()
}
