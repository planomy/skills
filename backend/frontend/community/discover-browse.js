function discoverCover(b){if(b.coverTemplate&&typeof studioTemplateCover==='function')return studioTemplateCover(b.coverTemplate,b.title,b.author);if(!b.real&&b.sampleCover)return '<div class="dc-cover dc-upload" aria-hidden="true"><img src="'+cwE(b.sampleCover)+'" alt="" loading="lazy" decoding="async"></div>';if(b.hasCover&&Number.isSafeInteger(b.id)&&b.id>0)return '<div class="dc-cover dc-upload" aria-hidden="true"><img src="'+studioCoverUrl(b)+'" alt="" loading="lazy" decoding="async"></div>';return '<div class="dc-cover dc-'+b.theme+'" aria-hidden="true"><span class=dc-cover-symbol>'+cwE(b.symbol)+'</span><span class=dc-cover-title style="--cover-title-size:'+((b.title||'').length<=12?18:(b.title||'').length<=25?15:(b.title||'').length<=45?12:10)+'cqi">'+cwE(b.title)+'</span><span class=dc-cover-author>'+cwE(b.author)+'</span></div>'}
// Classification uses published chapters only, or 1,000 words in a standalone piece.
function discoverWordCount(b){return (String(b.body||'').trim().match(/\S+/gu)||[]).length}
function discoverIsBook(b){return (b.chapterCount||1)>1||discoverWordCount(b)>=1000}
function discoverBookLength(b){return (b.chapterCount||1)>1?b.chapterCount+' chapters':discoverWordCount(b).toLocaleString('en-AU')+' words'}
function discoverCard(b,featured=false){
 const i=discoverBooks.indexOf(b),r=b.reading,shelf=discoverState.scope==='bookshelf',isBook=discoverIsBook(b);
 const card='<button type=button class=dc-book title="'+cwE(b.title)+'" aria-label="'+cwE('Read '+b.title+' by '+b.author)+'" onclick="discoverRead('+i+')">'+discoverCover(b)+'<span class=dc-card-info><span class=dc-card-title>'+cwE(b.title)+'</span><span class=dc-card-author>'+cwE(b.author)+'</span><small>'+cwE(b.genre)+(!b.real?' · Sample':b.staff?' · Staff':'')+(isBook?' · '+cwE(discoverBookLength(b)):'')+'</small>'+(featured&&typeof b.body==='string'?'<span class=dc-excerpt>'+cwE(b.body.split('\n\n')[0].slice(0,180))+'</span>':'')+(shelf&&r?.started?'<span class=dc-reading-note>'+cwE(r.finished?'Finished reading':r.newChapter?'New chapter available':'Continue · Chapter '+r.position+' of '+r.latestPosition)+'</span>':'')+'<span class=dc-read>'+(shelf&&r?.started&&!r.finished?'Continue reading →':'Read →')+'</span></span></button>'
 if(!b.real||!r)return card
 const label=(r.saved?'Remove bookmark for ':'Save to bookshelf: ')+b.title;
 return '<div class=dc-book-wrap>'+card+'<div class=dc-card-actions><button type=button class=dc-save-book aria-pressed="'+!!r.saved+'" aria-label="'+cwE(label)+'" title="'+cwE(label)+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+(!r.saved)+'})"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg></button>'+(shelf?'<button type=button class=dc-remove-book aria-label="Remove '+cwE(b.title)+' from bookshelf" title="Remove from bookshelf" onclick="discoverRemoveBook('+i+')">×</button>':'')+'</div></div>'
}
function discoverShelf(title,books,highlight=false){return books.length?'<section class="dc-shelf'+(highlight?' dc-featured':'')+'"><h2>'+cwE(title)+'</h2><div class=dc-books>'+books.map(b=>discoverCard(b,highlight)).join('')+'</div></section>':''}
function discoverBrowseShelf(title,books,key,empty=''){
 if(!books.length&&!empty)return '';
 return '<section class="dc-shelf dc-scroll-shelf"><div class=dc-shelf-heading><h2>'+cwE(title)+'</h2>'+(books.length>1?'<div class=dc-shelf-arrows hidden><button type=button aria-label="Previous '+key+'" onclick="discoverScrollShelf(\''+key+'\',-1)">‹</button><button type=button aria-label="More '+key+'" onclick="discoverScrollShelf(\''+key+'\',1)">›</button></div>':'')+'</div>'+(books.length?'<div id="dc-shelf-'+key+'" class=dc-books tabindex=0 role=region aria-label="'+cwE(title)+'" onscroll="discoverSyncShelfControls()">'+books.map(b=>discoverCard(b)).join('')+'</div>':'<p class=dc-shelf-empty>'+cwE(empty)+'</p>')+'</section>'
}
function discoverSyncShelfControls(){
 document.querySelectorAll('#dc-root .dc-scroll-shelf').forEach(shelf=>{
  const track=shelf.querySelector('.dc-books'),arrows=shelf.querySelector('.dc-shelf-arrows');
  if(!track||!arrows)return;
  const max=track.scrollWidth-track.clientWidth,buttons=arrows.querySelectorAll('button');
  if(buttons.length!==2)return;
  arrows.hidden=max<=2;
  buttons[0].disabled=track.scrollLeft<=2;buttons[1].disabled=track.scrollLeft>=max-2
 })
}
function discoverScrollShelf(key,delta){
 const track=document.getElementById('dc-shelf-'+key);if(!track)return;
 track.scrollBy({left:delta*Math.max(110,track.clientWidth-120),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
function discoverMatches(){const query=discoverState.query.trim().toLocaleLowerCase();return discoverBooks.filter(b=>(discoverState.scope==='all'||b.real)&&(discoverState.scope!=='bookshelf'||b.reading?.listed)&&(discoverState.genre==='All'||discoverState.genre===b.genre)&&(!query||[b.title,b.author,b.genre].some(s=>s.toLocaleLowerCase().includes(query))))}
function discoverResults(){
 const list=discoverMatches();
 if(discoverState.scope!=='bookshelf'&&typeof deskEnabled==='function'&&deskEnabled())return deskDiscoverResults(list);
 if(discoverState.scope==='bookshelf'&&typeof deskPlusAvailable==='function'&&deskPlusAvailable())return deskPlusShelfResults(list);
 if(discoverState.scope==='bookshelf')return list.length?discoverShelf('Continue reading',list.filter(b=>b.reading.started&&!b.reading.finished))+discoverShelf('Want to read',list.filter(b=>!b.reading.started))+discoverShelf('Finished reading',list.filter(b=>b.reading.finished)):(discoverState.query.trim()||discoverState.genre!=='All'?'<p class=dc-empty>No matching saved books.</p>':'<section class=dc-empty><h2>Your bookshelf is empty</h2><p>Save a book in Discover or start reading one to add it here.</p><button type=button onclick="openDiscover()">Browse Discover</button></section>')
 if(discoverState.scope==='following')return list.length?discoverShelf('Authors you follow',list):'<p class=dc-empty>No matching publications from followed authors. Follow writers in Discover to build your reading list.</p>';
 if(discoverState.query.trim()||discoverState.genre!=='All')return '<p class=dc-result-count role=status>'+list.length+' publication'+(list.length===1?'':'s')+' found</p>'+(list.length?discoverBrowseShelf('Browse books',list.filter(discoverIsBook),'books')+discoverBrowseShelf('Browse stories',list.filter(b=>!discoverIsBook(b)),'stories'):'<p class=dc-empty>No matching publications. Try a different title, author or genre.</p>');
 const selected=list.filter(b=>b.real&&b.featured),featured=selected.length?selected:list.filter(b=>!b.real&&b.featured),
  gems=discoverState.gems.map(id=>list.find(b=>b.real&&b.id===id&&!b.featured)).filter(Boolean),
  featuredSet=new Set([...featured,...gems]),browse=list.filter(b=>b.real&&!featuredSet.has(b)).concat(list.filter(b=>!b.real&&!featuredSet.has(b)));
 return discoverShelf('Featured stories',featured,true)+
  discoverBrowseShelf('Browse books',list.filter(discoverIsBook),'books','No books published yet.')+
  discoverBrowseShelf('Browse stories',browse.filter(b=>!discoverIsBook(b)),'stories')+
  discoverShelf('Hidden Gems',gems,true)
}
function discoverSurprise(){const list=discoverMatches().filter(b=>b.real);if(!list.length){const status=document.getElementById('dc-library-status');if(status)status.textContent='No matching publications yet.';return}discoverRead(discoverBooks.indexOf(list[Math.floor(Math.random()*list.length)]))}
function discoverFilter(genre){if(!['All',...discoverBooks.map(b=>b.genre)].includes(genre))return;discoverState.genre=genre;const genreSelect=document.getElementById('desk-plus-genre');if(genreSelect)genreSelect.value=genre;if(typeof deskPlusReset==='function')deskPlusReset();document.querySelectorAll('#dc-root [data-dc-genre]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dcGenre===genre)));discoverRefreshResults()}
function discoverSearch(value){discoverState.query=value;if(typeof deskPlusReset==='function')deskPlusReset();discoverRefreshResults()}
function discoverShelfOffsets(){return [...document.querySelectorAll('#dc-root .dc-scroll-shelf .dc-books')].map(track=>[track.id,track.scrollLeft])}
function discoverRestoreShelfOffsets(offsets){for(const [id,left] of offsets||[]){const track=document.getElementById(id);if(track)track.scrollLeft=left}discoverSyncShelfControls()}
function discoverRefreshResults(preserveScroll=false){const el=document.getElementById('dc-results');if(el){const offsets=preserveScroll?discoverShelfOffsets():[];el.innerHTML=discoverResults();discoverRestoreShelfOffsets(offsets);if(typeof deskDiscoverUpdateGauge==='function')deskDiscoverUpdateGauge()}}
