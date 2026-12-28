function studioInstallStyle(){
 if(document.getElementById('studio-style'))return;
 const el=document.createElement('style');el.id='studio-style';const css=STUDIO_CSS+DISCOVER_CSS.replaceAll('#dc-root','#studio-root');el.textContent=css+css.replaceAll('#studio-root','#desk-writing-tools');document.head.append(el);
}
async function openStudio(resume=false){
 if(!live||live.admin)return;
 studioInstallStyle();
 if(studioState.work&&(studioState.dirty||studioState.inflight||studioState.acting||studioState.conflict)){draw('studio');return}
 if(studioState.loading&&mode==='studio')return;
 studioGallery.open=false;studioResetEditor();studioState.work=null;studioState.chapter=0;studioState.error='';studioState.loading=true;draw('studio');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));
 try{
  // Recovery copies take priority over opening an older server-saved draft.
  if(resume&&!studioRecoveryItems().length){
   const r=await studioApi('resume');
   if(mode!=='studio')return;
   if(r.work){studioState.alias=r.alias;studioState.work=r.work;studioState.chapter=r.chapterId;studioState.dirty=false;studioState.conflict=false;studioState.status='';return}
  }
  const [r,a]=await Promise.all([studioApi('list'),studioApi('author-activity').catch(()=>null)]);studioState.works=r.works;studioState.alias=r.alias;studioState.activity=a?.activity||null
 }
 catch(e){studioState.error=e.message}
 finally{studioState.loading=false;studioDraw()}
}
function studioCard(w){return '<div class=st-card-wrap><button type=button class=st-card onclick="studioOpen('+w.id+')">'+discoverCover(studioBook(w))+'<span class=st-card-info><b>'+cwE(w.title||'Untitled')+'</b><small>'+cwE(w.genre)+' · '+studioLabel(w.status)+((w.chapterCount||1)>1?' · '+w.chapterCount+' chapters':'')+(w.pendingChapters?' · '+w.pendingChapters+' awaiting review':'')+'</small></span></button>'+(w.status==='draft'?'<button type=button class=st-card-remove aria-label="Delete draft" title="Move draft to recycle bin" onclick="studioDeleteFromList('+w.id+','+w.revision+')">×</button>':'')+'</div>'}
async function studioDeleteFromList(id,revision){
 if(studioState.acting||!confirm('Move this draft and all its chapters to the recycle bin for 30 days?'))return;
 studioState.acting=true;try{await studioApi('delete',{id,revision})}catch(e){alert(e.message)}finally{studioState.acting=false;if(mode==='studio')await openStudio()}
}
function studioAuthorActivity(){
 const a=studioState.activity;if(!a)return '';
 const count=n=>Number(n||0).toLocaleString('en-AU');
 return '<section class=st-author-activity><h2>Your author activity</h2><div class=st-author-stats>'+[['Readers',a.readers],['Followers',a.followers],['Reactions',a.reactions]].map(([label,n])=>'<div><strong>'+count(n)+'</strong><span>'+label+'</span></div>').join('')+'</div><small>Unique readers who opened your published stories. Only you can see your totals.</small>'+((a.reactions||a.messageCounts?.some(Boolean))?'<details class=st-reader-appreciation><summary>What readers enjoyed</summary><div class=st-reader-reactions>'+discoverReactions.map(([emoji,label],i)=>a.reactionCounts?.[i]?'<span>'+emoji+' '+cwE(label)+' · '+count(a.reactionCounts[i])+'</span>':'').join('')+'</div>'+discoverMessages.map((msg,i)=>a.messageCounts?.[i]?'<div class=st-reader-message><span>'+cwE(msg)+'</span><b>'+count(a.messageCounts[i])+'</b></div>':'').join('')+'</details>':'')+'</section>'
}
function studioView(){
 if(studioState.work)return studioEditor();
 if(studioGallery.open)return studioGalleryView();
 return '<div id="studio-root"><section class=st-hero><div><h1>My Studio</h1><p>Let your imagination run wild.</p>'+(studioState.alias?'<p class=st-alias>Pen name: <b>'+cwE(studioState.alias)+'</b></p>':'')+'</div><div class=author-hero-actions><button type=button class=st-new onclick="authorEditOpen()" '+(studioState.loading?'disabled':'')+'>My author profile</button><button type=button class=st-new onclick="studioTrashOpen()">Recycle bin</button><button type=button class=st-new onclick="studioGalleryOpen()" '+(studioState.loading?'disabled':'')+'>Choose a cover</button><button type=button class=st-new onclick="studioNew()" '+(studioState.loading?'disabled':'')+'>+ New writing</button></div></section>'+
 studioRecoveryPanel()+(!studioState.loading&&!studioState.error?studioAuthorActivity():'')+(studioState.loading?'<p role=status>Loading your writing…</p>':studioState.error?'<p role=alert>'+cwE(studioState.error)+'</p><button onclick="openStudio()">Retry</button>':studioState.works.length?['draft','pending','published'].map(status=>{const list=studioState.works.filter(w=>w.status===status);return list.length?'<section><h2>'+({draft:'My drafts',pending:'Awaiting review',published:'My publications'}[status])+'</h2><div class=st-grid>'+list.map(studioCard).join('')+'</div></section>':''}).join(''):'<section class=st-empty><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7C9 4 5 4 2 5v15c4-1 7-1 10 2 3-3 6-3 10-2V5c-3-1-7-1-10 2z M12 7v15"/></svg><h2>No writing yet</h2><p>Create your first piece using + New writing.</p></section>')+'</div>'
}
async function studioNew(genre='Adventure'){
 if(studioState.loading||studioState.acting||studioState.work)return;
 studioGallery.open=false;studioResetEditor();studioResetPanels();studioState.work={id:0,revision:0,title:'',body:'',genre:studioGenres.includes(genre)?genre:'Adventure',theme:'midnight',status:'draft',hasCover:false,chapters:[],chapterTitle:'',note:''};
 studioState.chapter=0;studioState.status='Not saved. Click Save draft to keep your writing.';studioState.conflict=false;studioState.dirty=false;studioDraw()
}
async function studioOpen(id){
 if(studioState.loading||studioState.acting)return;
 studioState.loading=true;studioState.error='';studioDraw();
 try{const r=await studioApi('get',{id});studioResetEditor();studioResetPanels();studioState.work=r.work;studioState.chapter=0;studioState.dirty=false;studioState.conflict=false;studioState.status=''}
 catch(e){studioState.error=e.message}
 finally{studioState.loading=false;studioDraw()}
}
