async function discoverRead(i,position=null){
 const b=discoverBooks[i];if(!b)return;if(discoverState.book===null)discoverState.shelfOffsets=discoverShelfOffsets();discoverState.book=i;
 if(b.real){b.readerLoading=true;b.readerError='';b.readerChapters=null;b.readerIndex=0;b.readerFeedbackStatus=''}
 draw('discover');(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0));document.getElementById('dc-reader-title')?.focus({preventScroll:true});
 if(!b.real)return;
 try{
  const r=await studioApi('read-chapters',{id:b.id});b.readerChapters=r.chapters;
  const requested=position??(b.reading?.newChapter?Math.min(b.reading.position+1,b.reading.latestPosition):b.reading?.position||1)
  b.readerIndex=Math.max(0,r.chapters.findIndex(c=>c.position===requested))
  if(b.reading?.canInteract){
   try{const x=await studioApi('reader-open',{id:b.id,position:r.chapters[b.readerIndex].position});b.reading=x.reading}catch(e){b.readerFeedbackStatus='Reading position could not be saved: '+e.message}
  }
 }catch(e){b.readerError=e.message}
 finally{b.readerLoading=false;if(mode==='discover'&&discoverState.book===i&&discoverBooks[i]===b)draw('discover')}
}
async function discoverChooseChapter(i,n){
 const b=discoverBooks[i];if(discoverState.book!==i||!b?.readerChapters?.[n]||b.readerBusy)return;b.readerIndex=n;
 draw('discover');document.getElementById('dc-reader-title')?.focus({preventScroll:true});(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))
 if(b.reading?.canInteract)await discoverChangeReading(i,'reader-open',{position:b.readerChapters[n].position},false)
}
async function discoverChangeReading(i,action,extra={},redraw=true){
 const b=discoverBooks[i];if(!b?.real||!b.reading||(!b.reading.canInteract&&!['reader-bookmark','reader-remove'].includes(action))||b.readerBusy)return;b.readerBusy=true
 try{
  const result=await studioApi(action,{id:b.id,...extra});b.reading=result.reading;if(Number.isSafeInteger(result.weeklyReadingCount))discoverState.weeklyReadingCount=result.weeklyReadingCount;
  b.readerFeedbackStatus=action==='reader-feedback'?'Your encouragement is saved.':action==='reader-finish'?(extra.enabled?'Marked as finished.':'Marked as currently reading.'):action==='reader-bookmark'?(extra.enabled?'Saved to your bookshelf.':'Bookmark removed.'):action==='reader-remove'?'Removed from your bookshelf.':''
 }catch(e){b.readerFeedbackStatus=e.message}
 finally{
  b.readerBusy=false;
  if(mode==='discover'&&discoverBooks[i]===b){
   if(discoverState.book===i){if(redraw)draw('discover');else{const status=document.getElementById('dc-feedback-status');if(status)status.textContent=b.readerFeedbackStatus||''}}
   else if(discoverState.book===null){discoverRefreshResults(true);const status=document.getElementById('dc-library-status');if(status)status.textContent=b.readerFeedbackStatus||''}
  }
 }
}
function discoverRemoveBook(i){if(confirm('Remove this book from your bookshelf? Your encouragement will stay with the author.'))discoverChangeReading(i,'reader-remove')}
function discoverChapterBody(b,i){
 if(b.readerLoading)return '<p role=status>Loading writing…</p>';
 if(b.readerError)return '<p role=alert>'+cwE(b.readerError)+'</p>';
 const list=b.readerChapters||[{body:b.body,position:1,title:''}],n=b.readerIndex||0,c=list[n]||list[0];
 const navigation=list.length>1?'<div class=dc-chapter-nav><button type=button onclick="discoverChooseChapter('+i+','+(n-1)+')" '+(n===0?'disabled':'')+'>← Previous</button><label><span class=dc-chapter-label>Chapter</span><select aria-label="Choose chapter" onchange="discoverChooseChapter('+i+',Number(this.value))">'+list.map((x,j)=>'<option value="'+j+'" '+(j===n?'selected':'')+'>'+cwE(chapterLabel(x.position,x.title))+'</option>').join('')+'</select></label><button type=button onclick="discoverChooseChapter('+i+','+(n+1)+')" '+(n===list.length-1?'disabled':'')+'>Next →</button></div>':'';
 return navigation+'<div class=dc-story>'+((list.length>1&&c.title)?'<h2>'+cwE(c.title)+'</h2>':'')+c.body.split('\n\n').map(p=>'<p>'+cwE(p)+'</p>').join('')+'</div>'+(list.length>1&&n<list.length-1?'<button type=button class=dc-next-chapter onclick="discoverChooseChapter('+i+','+(n+1)+')">Next chapter →</button>':'')
}
function discoverBack(){const prev=discoverState.book;discoverState.book=null;draw('discover');discoverRestoreShelfOffsets(discoverState.shelfOffsets);if(prev!==null)document.querySelector('#dc-root .dc-book[onclick="discoverRead('+prev+')"]')?.focus({preventScroll:true});(typeof deskResetScroll==='function'?deskResetScroll():window.scrollTo(0,0))}
function discoverFeedback(i){if(!discoverState.feedback.has(i))discoverState.feedback.set(i,{reactions:new Set(),message:null});return discoverState.feedback.get(i)}
function discoverReact(i,r){
 if(discoverState.book!==i||!discoverReactions[r])return;const b=discoverBooks[i];
 if(b.real){const chosen=new Set(b.reading?.reactions||[]);if(chosen.has(r))chosen.delete(r);else chosen.add(r);return discoverChangeReading(i,'reader-feedback',{reactions:[...chosen],message:b.reading?.message??null})}
 const f=discoverFeedback(i);if(f.reactions.has(r))f.reactions.delete(r);else f.reactions.add(r);document.querySelectorAll('#dc-root [data-dc-reaction]').forEach(b=>b.setAttribute('aria-pressed',String(f.reactions.has(Number(b.dataset.dcReaction)))));document.getElementById('dc-feedback-status').textContent='Demo reaction updated.'
}
function discoverEncourage(i,j){
 if(discoverState.book!==i||!discoverMessages[j])return;const b=discoverBooks[i];
 if(b.real)return discoverChangeReading(i,'reader-feedback',{reactions:b.reading?.reactions||[],message:b.reading?.message===j?null:j})
 const f=discoverFeedback(i);f.message=f.message===j?null:j;document.querySelectorAll('#dc-root [data-dc-message]').forEach(b=>b.setAttribute('aria-pressed',String(f.message===Number(b.dataset.dcMessage))));document.getElementById('dc-feedback-status').textContent=f.message===null?'Encouragement cleared.':'Demo encouragement selected. It has not been sent.'
}
function discoverFeedbackPanel(i,b){
 const f=b.real?{reactions:new Set(b.reading?.reactions||[]),message:b.reading?.message}:discoverFeedback(i);
 return '<section class=dc-feedback><h2>What did you think?</h2><div class=dc-reactions>'+discoverReactions.map(([emoji,label],r)=>'<button type=button data-dc-reaction="'+r+'" aria-pressed="'+f.reactions.has(r)+'" onclick="discoverReact('+i+','+r+')"><span>'+emoji+'</span>'+cwE(label)+'</button>').join('')+'</div><h3>Encourage the author</h3><div class=dc-messages>'+discoverMessages.map((msg,j)=>'<button type=button data-dc-message="'+j+'" aria-pressed="'+(f.message===j)+'" onclick="discoverEncourage('+i+','+j+')">'+cwE(msg)+'</button>').join('')+'</div><p id=dc-feedback-status role=status>'+cwE(b.real?(b.readerFeedbackStatus||'The author can see your encouragement, but not who sent it.'):'Preview only — reactions and encouragement are not sent or shared.')+'</p></section>'
}
function discoverReader(i){
 const b=discoverBooks[i],r=b.reading;
 let back='<button class=dc-back onclick="discoverBack()">← '+(discoverState.scope==='bookshelf'?'My Bookshelf':'Discover')+'</button>';
 if(typeof deskEnabled==='function'&&deskEnabled())back=deskReaderToolbar(i,back);
 if(b.real){
 const current=b.readerChapters?.[b.readerIndex||0],latest=current&&current.position===b.readerChapters.at(-1).position;
 const bookmark=r&&!b.readerLoading&&!b.readerError?'<button type=button class="dc-save-book dc-reader-bookmark" aria-pressed="'+r.saved+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+(!r.saved)+'})">'+(r.saved?'✓ Saved to bookshelf':'Save to bookshelf')+'</button>':'';
 const tools=r?.canInteract&&!b.readerLoading&&!b.readerError&&r.started&&(latest||r.finished)?'<div class=dc-reader-tools><button type=button onclick="discoverChangeReading('+i+',\'reader-finish\',{enabled:'+(!r.finished)+',position:'+Number(current?.position||1)+'})">'+(r.finished?'Mark as reading':'Mark finished reading')+'</button></div>':'';
 return back+'<article class=dc-reader><div class=dc-reader-head>'+discoverCover(b)+'<div><small>'+cwE(b.genre)+(b.staff?' · Staff publication':' · Student publication')+'</small><h1 id=dc-reader-title tabindex=-1>'+cwE(b.title)+'</h1><p>By '+cwE(b.author)+'</p></div><div class=dc-reader-side>'+(b.staff?'':'<button type=button class=author-meet onclick="discoverAuthor('+i+')" aria-label="Meet the author">'+authorPortrait(b.avatar,b.author)+'<span>Meet the author</span></button>')+bookmark+'</div></div>'+tools+discoverChapterBody(b,i)+(!b.staff&&r?.canInteract&&!b.readerLoading&&!b.readerError&&r.started?discoverFeedbackPanel(i,b):b.readerFeedbackStatus?'<p role=status>'+cwE(b.readerFeedbackStatus)+'</p>':'')+'</article>'
 }
 return back+'<article class=dc-reader><div class=dc-reader-head>'+discoverCover(b)+'<div><small>'+cwE(b.genre)+' · Sample publication</small><h1 id=dc-reader-title tabindex=-1>'+cwE(b.title)+'</h1><p>By '+cwE(b.author)+'</p></div></div><div class=dc-story>'+b.body.split('\n\n').map(p=>'<p>'+cwE(p)+'</p>').join('')+'</div>'+discoverFeedbackPanel(i,b)+'</article>'
}
function renderDiscover(){
 const genres=['All',...new Set(discoverBooks.map(b=>b.genre))],shelf=discoverState.scope==='bookshelf',deskShelf=shelf&&typeof deskEnabled==='function'&&deskEnabled(),plusShelf=deskShelf&&deskPlusAvailable();
 if(discoverState.book!==null)return '<div id=dc-root>'+discoverReader(discoverState.book)+'</div>';
 if(!shelf&&typeof deskEnabled==='function'&&deskEnabled())return deskDiscoverView(genres);
 if(plusShelf)return '<div id=dc-root class="dc-browse dc-plus-browse"><div class=dc-browse-header><h1>My Bookshelf</h1>'+deskPlusStylesButton()+'<div class=dc-follow-tabs><button type=button aria-pressed=true onclick="openBookshelf()">My Bookshelf</button><button type=button aria-pressed=false onclick="openDiscover(null,null,\'all\')">All publications</button><button type=button aria-pressed=false onclick="openDiscover(null,null,\'following\')">Following</button></div></div><div class=dc-controls><input id=dc-search type=search aria-label="Search publications" placeholder="Search books…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><div class=dc-genres><select id=desk-plus-genre aria-label="Filter by genre" onchange="discoverFilter(this.value)">'+genres.map(g=>'<option value="'+cwE(g)+'" '+(discoverState.genre===g?'selected':'')+'>'+cwE(g==='All'?'All genres':g)+'</option>').join('')+'</select></div></div><p class=dc-preview id=dc-library-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p><div id=dc-results>'+discoverResults()+'</div></div>';

 return '<div id=dc-root class="dc-browse"><div class=dc-browse-header><h1>'+(shelf?'My Bookshelf':'Discover')+'</h1><div class=dc-follow-tabs><button type=button aria-pressed="'+(discoverState.scope==='all')+'" onclick="openDiscover(null,null,\'all\')">All publications</button><button type=button aria-pressed="'+(discoverState.scope==='following')+'" onclick="openDiscover(null,null,\'following\')">Following</button><button type=button aria-pressed="'+shelf+'" onclick="openBookshelf()">My Bookshelf</button>'+(!shelf?'<button type=button onclick="discoverSurprise()">Surprise me</button>':deskShelf?deskPlusStylesButton():'')+'</div></div><div class=dc-controls><input id=dc-search type=search aria-label="Search publications" placeholder="Search titles, authors or genres…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><div class=dc-genres aria-label="Filter by genre">'+genres.map(g=>'<button type=button data-dc-genre="'+cwE(g)+'" aria-pressed="'+(discoverState.genre===g)+'" onclick="discoverFilter(this.dataset.dcGenre)">'+cwE(g)+'</button>').join('')+'</div></div><p class=dc-preview id=dc-library-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p><div id=dc-results>'+discoverResults()+'</div>'+(!shelf?'<p class=dc-preview>Student publications are teacher-approved. Sample publications are fictional.</p>':'')+'</div>'
}

