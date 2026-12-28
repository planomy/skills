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
 return '<svg id="dc-tower-clock" viewBox="0 0 1586 992" preserveAspectRatio="none" role="img" aria-label="Local time"><defs><linearGradient id="dc-clock-iron" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#0e100f"/><stop offset=".22" stop-color="#64594d"/><stop offset=".35" stop-color="#474039"/><stop offset=".68" stop-color="#25211d"/><stop offset="1" stop-color="#080909"/></linearGradient><radialGradient id="dc-clock-hub" cx=".33" cy=".25"><stop stop-color="#a08b68"/><stop offset=".4" stop-color="#554332"/><stop offset=".78" stop-color="#251d16"/><stop offset="1" stop-color="#14110e"/></radialGradient></defs><g transform="translate(131 271) scale(.70 1)" fill="url(#dc-clock-iron)" stroke="#171411" stroke-width=".65" stroke-linejoin="round" style="filter:drop-shadow(1.5px 2px 1.5px #0009)"><g data-hour><path d="M-7 15L-4 -31C-4 -43 -13 -47 -12 -58C-11 -68 -5 -71 0 -96C5 -71 11 -68 12 -58C13 -47 4 -43 4 -31L7 15Q0 23 -7 15Z"/><path d="M-1 -34Q-2 -48 -7 -56Q-5 -65 0 -78" fill="none" stroke="#9a8970" stroke-opacity=".35" stroke-width=".9"/></g><g data-minute><path d="M-5 18L-2.6 -71C-3 -83 -8 -88 -8 -97C-8 -107 -3 -113 0 -143C3 -113 8 -107 8 -97C8 -88 3 -83 2.6 -71L5 18Q0 24 -5 18Z"/><path d="M-1 -70Q-1 -91 -5 -97Q-2 -111 0 -127" fill="none" stroke="#a8977d" stroke-opacity=".4" stroke-width=".8"/></g><circle r="10" fill="url(#dc-clock-hub)"/><circle r="3.7" fill="url(#dc-clock-hub)" stroke="#34251c"/></g></svg>'
}
function deskDiscoverGaugeValue(){
 const n=discoverState.weeklyReadingCount;
 return Number.isSafeInteger(n)&&n>=0?n:null
}
function deskDiscoverGaugeLabel(n){return n===null?'Weekly reading: loading':'Stories and books completed this week: '+n+' of 10'}
function deskDiscoverGauge(){
 const n=deskDiscoverGaugeValue(),ticks=Array.from({length:11},(_,i)=>{
  const a=(i-5)*Math.PI/10,r=i%5===0?20:22;
  return '<line x1="'+(Math.sin(a)*r).toFixed(2)+'" y1="'+(-Math.cos(a)*r).toFixed(2)+'" x2="'+(Math.sin(a)*26).toFixed(2)+'" y2="'+(-Math.cos(a)*26).toFixed(2)+'" stroke-width="'+(i%5===0?1.35:.8)+'"/>'
 }).join('');
 return '<svg id="dc-tower-gauge" viewBox="0 0 1586 992" preserveAspectRatio="none" role="img" aria-label="'+deskDiscoverGaugeLabel(n)+'"><defs><linearGradient id="dc-gauge-dark" x2="0" y2="1"><stop stop-color="#514238"/><stop offset="1" stop-color="#241e1a"/></linearGradient><linearGradient id="dc-gauge-needle" x2="1" y2="0"><stop stop-color="#38271a"/><stop offset=".4" stop-color="#a77539"/><stop offset=".6" stop-color="#e7bc72"/><stop offset="1" stop-color="#48301b"/></linearGradient></defs><g transform="translate(273 274)" pointer-events="auto"><title>'+deskDiscoverGaugeLabel(n)+'</title><path d="M-28 0A28 28 0 0 0 28 0Z" fill="url(#dc-gauge-dark)"/><path d="M22.65 -16.46A28 28 0 0 1 28 0H21A21 21 0 0 0 16.99 -12.34Z" fill="#ac543a" opacity=".8"/><g stroke="#69412a">'+ticks+'</g><g font-family="Georgia,serif" font-size="6.2" font-weight="bold" fill="#6d402a" text-anchor="middle"><text x="-18" y="-3">0</text><text x="0" y="-15">5</text><text x="18" y="-3">10</text></g><g data-needle transform="rotate('+(-90+Math.min(n??0,10)*18)+')" style="filter:drop-shadow(.5px 1px .6px #1b0e0a99)"><path d="M-1.6 4L-1 -17 0 -25 1 -17 1.6 4Z" fill="url(#dc-gauge-needle)" stroke="#4b301b" stroke-width=".6"/></g><circle r="3.6" fill="url(#dc-gauge-needle)" stroke="#654427" stroke-width=".7"/><text data-tally text-anchor="middle" y="12" fill="'+(n>=10?'#a3eecc':'#f0d4a4')+'" font-family="Georgia,serif" font-size="8.4" font-weight="bold">'+(n===null?'—':n+'/10')+'</text><text x="0" y="19.5" text-anchor="middle" fill="#e2c8a0" font-family="Georgia,serif" font-size="4.6" letter-spacing=".1">THIS WEEK</text></g></svg>'
}
function deskDiscoverUpdateGauge(){
 const g=document.getElementById('dc-tower-gauge');if(!g)return;
 const n=deskDiscoverGaugeValue(),label=deskDiscoverGaugeLabel(n);
 g.setAttribute('aria-label',label);g.querySelector('title').textContent=label;
 g.querySelector('[data-needle]').setAttribute('transform','rotate('+(-90+Math.min(n??0,10)*18)+')');
 const tally=g.querySelector('[data-tally]');tally.textContent=n===null?'—':n+'/10';tally.setAttribute('fill',n>=10?'#a3eecc':'#f0d4a4')
}
function deskDiscoverView(genres){
 const tabs=[['all','All publications'],['following','Following']];
 return '<div id=dc-root class="dc-browse dc-clocktower"><div class=dc-tower-heading><h1>Discover</h1></div>'+deskDiscoverClock()+deskDiscoverGauge()+'<div class=dc-tower-tabs>'+tabs.map(([key,label])=>'<button type=button aria-pressed="'+(discoverState.scope===key)+'" onclick="openDiscover(null,null,\''+key+'\')">'+label+'</button>').join('')+'<button type=button onclick="openBookshelf()">My Bookshelf</button></div><div class=dc-tower-search><span class=dc-tower-search-icon aria-hidden=true>'+deskDiscoverIcon('Mystery')+'</span><input id=dc-search type=search aria-label="Search publications" placeholder="Search titles, authors or genres…" value="'+cwE(discoverState.query)+'" oninput="discoverSearch(this.value)"><button type=button onclick="discoverSearch(document.getElementById(\'dc-search\').value)">'+deskDiscoverIcon('Mystery')+' Search</button><button type=button class=dc-tower-surprise onclick="discoverSurprise()">✦ Surprise me</button></div><div class=dc-genres aria-label="Filter by genre">'+genres.map(g=>'<button type=button data-dc-genre="'+cwE(g)+'" aria-pressed="'+(discoverState.genre===g)+'" onclick="discoverFilter(this.dataset.dcGenre)"><span class=dc-tower-dial aria-hidden=true>'+deskDiscoverIcon(g)+'</span><span class=dc-tower-label>'+cwE(g)+'</span></button>').join('')+'</div><div id=dc-results>'+deskDiscoverResults(discoverMatches())+'</div><p id=dc-library-status class=dc-tower-status role=status>'+cwE(discoverState.libraryStatus||'')+'</p></div>'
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
