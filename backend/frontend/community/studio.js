const studioState={works:[],activity:null,alias:'',work:null,loading:false,error:'',status:'',dirty:false,conflict:false,timer:null,inflight:null,seq:0,acting:false,chapter:0,attempt:null,key:null,local:false,started:0,retries:0,coverChange:undefined,firstTitle:undefined};
// Original curated story-cover artwork; IDs are stable and stored, not duplicated per child.
const studioCoverSheets=[["Mystery","mystery",["The Forbidden Door","The Clock That Stopped","The Missing Lighthouse","The Library at Midnight","The Letter in the Floorboards","The House With No Windows","The Secret of Platform Nine","The Silent Suitcase","A Footprint in the Snow","The Vanishing Violin","The Map Under the Bed","The Key in the Rain","The Last Train Home","The Empty Portrait","The Mystery of Room 13","The Whispering Bell","The Case of the Silver Feather","The Unmarked Envelope","The Shadow in the Attic","The Hidden Staircase"]],["Fantasy","fantasy",["The Dragon in My Pocket","The Paper Kingdom","The Island Above the Clouds","The Moon’s Apprentice","The Forest of Lost Wishes","The Girl Who Spoke to Stars","The Crown of Thorns and Gold","The Last Spell","The Secret of the Glass Castle","The River That Ran Backwards","The Fox and the Silver Moon","The Castle on the Whale","The Forgotten Garden","The Little Giant","The Mountain That Walked","The Wish Collector","The Lantern of Dreams","The Enchanted Tailor","The City Beneath the Roots","When the Sky Turned Green"]],["Adventure","adventure",["The Edge of the Map","The Lost Valley","The River of Gold","Beyond the Last Mountain","Shipwrecked!","The Race Against the Storm","The Compass That Lied","The Treasure Beneath the Tide","The Wildest Road","Into the Blue","The Forgotten Expedition","The Secret Island","The Bridge to Nowhere","The Boy Who Followed the Wind","Escape from the Glacier","The Cave of Echoes","The Journey Home","The Desert of Hidden Cities","The Mountain of the Sun","The Wooden Submarine"]],["Science fiction","science",["The Last Human","A Postcard from Saturn","The Robot Who Dreamed","The Door to Tomorrow","The Girl Who Stole Gravity","The Other Earth","The Moon Station","The Timekeeper","The Planet with Two Suns","The Alien in the Garden Shed","The Signal from Nowhere","The City of Tomorrow","The Pocket Universe","The Midnight Rocket","The Day the Machines Slept","The Worst Superhero Ever","The Penguin Principal","My Teacher Is a Time Traveller","The Invisible Homework","The Great Biscuit Heist"]],["Humour","mixed",["The Day My Dog Became Mayor","The Great Sock Escape","The Duck Who Hated Water","The Lunchbox of Doom","How to Train Your Grandma","The Extremely Unlucky Wizard","The World’s Smallest Giant","The Homework-Eating Hamster","The Cat Who Ran the School","The Most Boring Adventure Ever","The Footsteps Upstairs","The Forgotten Doll","The House at the End of the Lane","The Mirror That Blinked","The Thing Under the Stairs","The Midnight Visitor","The Graveyard of Broken Toys","The Tree That Remembered","The Door That Knocked Back","The Fog That Followed Me"]]];
const studioCoverTemplates=studioCoverSheets.flatMap(([genre,sheet,titles],si)=>titles.map((title,i)=>({id:si*20+i+1,title,sheet,cell:i,genre:sheet==='science'&&i>=15?'Humour':sheet==='mixed'&&i>=10?'Spooky':genre})));
const studioTemplate=id=>studioCoverTemplates.find(c=>c.id===id);
const studioGallery={open:false,genre:'All'};
function studioTemplateCover(id,title,author='',review=false,gallery=false){
 const t=studioTemplate(id);if(!t)return '';
 const type=t.genre==='Science fiction'?'science':t.genre.toLowerCase(),index=t.cell;
 return '<div class="st-template-cover st-template-'+type+' st-template-type-'+(id%3)+(review?' st-template-review':'')+'"'+(review?'':' aria-hidden=true')+'><img '+(review?'id=st-review-cover ':'')+'src="/assets/writing-covers-'+t.sheet+'-v1.webp" alt="" '+(review?'':'loading=lazy ')+'style="left:-'+(index%4*100)+'%;top:-'+(Math.floor(index/4)*100)+'%"><span class=st-template-shade></span><span class="st-template-title'+(title.length>30?' st-template-long':'')+'">'+cwE(title||'Untitled')+'</span><span class=st-template-author>'+cwE(author)+'</span></div>'
}
function studioGalleryOpen(){if(studioState.loading||studioState.acting||studioState.work)return;studioGallery.open=true;studioGallery.genre='All';studioDraw();(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}
function studioGalleryClose(){studioGallery.open=false;studioDraw();(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}
function studioGalleryFilter(genre){if(!['All',...new Set(studioCoverTemplates.map(t=>t.genre))].includes(genre))return;studioGallery.genre=genre;studioDraw()}
function studioGalleryView(){
 const genres=['All','Mystery','Fantasy','Adventure','Science fiction','Humour','Spooky'],covers=studioCoverTemplates.filter(t=>studioGallery.genre==='All'||t.genre===studioGallery.genre);
 return '<div id=studio-root class=st-gallery><div class=st-gallery-head><button type=button onclick="studioGalleryClose()">← My Studio</button><h1>Your Story Awaits</h1><p>Choose a cover, then imagine the story behind it.</p></div><div class=st-gallery-filters aria-label="Filter book covers">'+genres.map(g=>'<button type=button data-genre="'+cwE(g)+'" aria-pressed="'+(studioGallery.genre===g)+'" onclick="studioGalleryFilter(this.dataset.genre)">'+cwE(g)+'</button>').join('')+'<span role=status>'+covers.length+' covers</span></div><div class=st-gallery-grid>'+covers.map(t=>'<button type=button class=st-gallery-book aria-label="'+cwE('Write '+t.title)+'" onclick="studioChooseCover('+t.id+')">'+studioTemplateCover(t.id,t.title,'',false,true)+'</button>').join('')+'</div></div>'
}
async function studioChooseCover(id){
 const t=studioTemplate(id);if(!t||studioState.loading||studioState.acting||studioState.work)return;
 studioGallery.open=false;await studioNew(t.genre==='Spooky'?'Mystery':t.genre);
 const w=studioState.work;if(!w)return;
 w.title=t.title;w.coverTemplate=t.id;w.hasCover=true;studioPanelState.cover=true;
 studioState.dirty=true;studioStatus('Unsaved story — click Save draft when ready.');studioDraw();(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));document.getElementById('st-body')?.focus()
}
const studioApi=(action,data={})=>request('studio',{action,...data});
const studioWords=s=>(s.trim().match(/\S+/gu)||[]).length;
const studioLabel=s=>({draft:'Private draft',pending:'Awaiting review',published:'Published'}[s]||s);
const studioBook=w=>({id:w.id,revision:w.revision,hasCover:w.hasCover,coverTemplate:w.coverTemplate,title:w.title||'Untitled',author:studioState.alias,theme:w.theme,symbol:studioThemes.find(x=>x[0]===w.theme)?.[2]||'✦'});
function studioDraw(){if(mode==='studio')draw('studio')}
function studioStatus(message){studioState.status=message;const el=document.getElementById('studio-status');if(el)el.textContent=message}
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
