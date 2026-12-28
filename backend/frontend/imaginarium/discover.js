function deskDiscoverIcon(genre){
 const icons={
  All:'<path d="M12 5C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 1zm0 0v15"/>',
  Mystery:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5" stroke-width="3"/>',
  Fantasy:'<path fill="currentColor" stroke="none" d="M2 21c3-5 6-6 6-10L3 8l7-1 3-5 2 4 6-2-2 5 3 3-6 2-2-2c-1 3-1 5 4 9H2z"/><circle cx="15.5" cy="8.5" r=".8" fill="#332015" stroke="none"/>',
  Persuasive:'<path d="M20 11a8 8 0 0 1-8 8H8l-5 3 1-6a8 8 0 1 1 16-5Z"/><path d="M7 9h10M7 13h7"/>',
  Adventure:'<path d="m2 20 8-15 5 9 3-5 4 11H2Z"/><path d="m7 11 3 2 3-2"/>',
  Humour:'<path d="M3 5c6 3 12 3 18 0v6c0 6-4 10-9 12-5-2-9-6-9-12V5Z"/><path d="M7 16q5 5 10 0M7 11l2-1m6 0 2 1"/>',
  Poetry:'<path fill="currentColor" stroke="none" d="M21 2C10 2 5 9 6 18l-4 4 2 1 5-6c8 0 12-7 12-15Z"/><path d="m7 18 11-12" stroke="#412815" stroke-width="1.3"/>',
  'Science fiction':'<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="12" ry="4" transform="rotate(-30 12 12)" stroke="#342013" stroke-width="4"/><ellipse cx="12" cy="12" rx="12" ry="4" transform="rotate(-30 12 12)" stroke-width="1.6"/>'
 };
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[genre]||icons.All)+'</svg>'
}
let deskDiscoverClockTimer;
function deskDiscoverClock(){
 requestAnimationFrame(()=>{
  clearInterval(deskDiscoverClockTimer);
  function tick(){
   const clock=document.getElementById('dc-tower-clock');
   if(!clock){clearInterval(deskDiscoverClockTimer);return}
   const now=new Date(),m=now.getMinutes()+now.getSeconds()/60,h=now.getHours()%12+m/60;
   clock.querySelector('[data-hour]').setAttribute('transform','rotate('+h*30+')');
   clock.querySelector('[data-minute]').setAttribute('transform','rotate('+m*6+')');
   clock.setAttribute('aria-label','Local time: '+now.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}));
  }
  tick();if(document.getElementById('dc-tower-clock'))deskDiscoverClockTimer=setInterval(tick,1000);
 });
 return '<svg id="dc-tower-clock" viewBox="0 0 1586 992" preserveAspectRatio="none" role="img" aria-label="Local time"><g transform="translate(131 271) scale(.70 1)" fill="#2b190e" stroke="#ba8b49" stroke-width="1.6" stroke-linejoin="round"><g data-hour><path d="M-8 14L-5 -41Q-19 -55 -5 -68L0 -94 5 -68Q19 -55 5 -41L8 14 0 24Z"/><path d="M0 -40L0 -77" stroke="#e2b675" stroke-width="1.3"/></g><g data-minute><path d="M-5 18L-3 -74Q-14 -87 -4 -100L0 -139 4 -100Q14 -87 3 -74L5 18 0 25Z"/><path d="M0 -73L0 -121" stroke="#e2b675" stroke-width="1.2"/></g><circle r="10" fill="#472715" stroke="#d8a66a"/><circle r="4" fill="#e5b877"/></g></svg>'
}
function deskDiscoverView(genres){
 const tabs=[['all','All publications'],['following','Following']];
 return '<div id=dc-root class="dc-browse dc-clocktower"><div class=dc-tower-heading><h1>Discover</h1></div>'+deskDiscoverClock()+'<div class=dc-tower-tabs>'+tabs.map(([key,label])=>'<button type=button aria-pressed="'+(discoverState.scope===key)+'" onclick="openDiscover(null,null,\''+key+'\')">'+label+'</button>').join('')+'<button type=button onclick="openBookshelf()">My Bookshelf</button></div><div class=dc-tower-search><span class=dc-tower-search-icon aria-hidden=true>'+deskDiscoverIcon('Mystery')+'</span><input id=dc-search type=search aria-label="Search publications" placeholder="Search titles, authors or genres…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><button type=button onclick="discoverSearch(document.getElementById(\'dc-search\').value)">'+deskDiscoverIcon('Mystery')+' Search</button><button type=button class=dc-tower-surprise onclick="discoverSurprise()">✦ Surprise me</button></div><div class=dc-genres aria-label="Filter by genre">'+genres.map(g=>'<button type=button data-dc-genre="'+cwE(g)+'" aria-pressed="'+(discoverState.genre===g)+'" onclick="discoverFilter(this.dataset.dcGenre)"><span class=dc-tower-dial aria-hidden=true>'+deskDiscoverIcon(g)+'</span><span class=dc-tower-label>'+cwE(g)+'</span></button>').join('')+'</div><div id=dc-results>'+deskDiscoverResults(discoverMatches())+'</div><p id=dc-library-status class=dc-tower-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p></div>'
}
function deskDiscoverCollection(value){
 discoverState.towerCollection=value;discoverRefreshResults();document.getElementById('dc-tower-collection')?.focus({preventScroll:true})
}
function deskDiscoverResults(list){
 const following=discoverState.scope==='following',selected=list.filter(b=>b.real&&b.featured),featured=selected.length?selected:list.filter(b=>!b.real&&b.featured),gems=discoverState.gems.map(id=>list.find(b=>b.real&&b.id===id&&!b.featured)).filter(Boolean);
 const groups={all:[...new Set([...featured,...gems,...list.filter(b=>b.real),...list])],featured,books:list.filter(discoverIsBook),stories:list.filter(b=>!discoverIsBook(b)),gems};
 const key=discoverState.towerCollection||'all',books=following?list:(groups[key]||groups.all);
 const choices=[['all','All stories & books'],['featured','Featured stories'],['books','Browse books'],['stories','Browse stories'],['gems','Hidden Gems']];
 return '<section class="dc-shelf dc-scroll-shelf dc-tower-display"><div class=dc-tower-shelf-controls>'+(following?'<h2>Authors you follow</h2>':'<select id=dc-tower-collection aria-label="Publication collection" onchange="deskDiscoverCollection(this.value)">'+choices.map(([k,label])=>'<option value="'+k+'" '+(key===k?'selected':'')+'>'+label+'</option>').join('')+'</select>')+'<span role=status>'+books.length+' publication'+(books.length===1?'':'s')+'</span>'+(books.length>1?'<div class=dc-shelf-arrows hidden><button type=button aria-label="Previous publications" onclick="deskDiscoverScroll(-1)">‹</button><button type=button aria-label="More publications" onclick="deskDiscoverScroll(1)">›</button></div>':'')+'</div>'+(books.length?'<div id=dc-shelf-tower class=dc-books tabindex=0 role=region aria-label="Publications" onscroll="discoverSyncShelfControls()">'+books.map(deskDiscoverCard).join('')+'</div>':'<p class=dc-tower-empty>'+(following?'No matching publications from followed authors.':'No matching publications. Try another collection, title or genre.')+'</p>')+'</section>'
}
function deskDiscoverScroll(direction){
 const el=document.getElementById('dc-shelf-tower');if(el)el.scrollBy({left:direction*(el.clientWidth+parseFloat(getComputedStyle(el).columnGap||0)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
}
function deskDiscoverCard(b){
 const i=discoverBooks.indexOf(b),r=b.reading;
 return '<article class=dc-tower-book><button type=button class=dc-book title="'+cwE(b.title)+'" aria-label="'+cwE('Read '+b.title+' by '+b.author)+'" onclick="discoverRead('+i+')">'+discoverCover(b)+'<span class=dc-tower-book-title>'+cwE(b.title)+'</span><span class=dc-tower-author>'+cwE(b.author)+'</span><span class=dc-tower-read>▶ Read</span></button>'+(b.real&&r?'<button type=button class=dc-tower-save aria-label="'+cwE((r.saved?'Remove bookmark for ':'Save to bookshelf: ')+b.title)+'" aria-pressed="'+!!r.saved+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+(!r.saved)+'})">'+(r.saved?'✓ Saved':'♧ Save')+'</button>':'')+'</article>'
}
