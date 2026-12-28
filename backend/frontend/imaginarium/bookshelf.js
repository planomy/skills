// Plus bookshelves are a visual layer over the same authenticated reading
// collection. Nothing here creates a book, changes reading progress or unlocks a room.
const deskPlusThemes=[
 {key:'midnight',name:'Midnight library'},
 {key:'treehouse',name:'Treehouse shelves'},
 {key:'alchemist',name:'The alchemist’s cabinet'},
 {key:'celestial',name:'Celestial library'}
];
const deskPlusReadingFilters=[['all','All saved'],['reading','Continue reading'],['waiting','Want to read'],['finished','Finished reading']];
let deskPlusPage=0,deskPlusFilter='all',deskPlusBusy=false;
const deskPlusAvailable=()=>deskEnabled()&&live.plus===true;
function deskPlusTheme(){
 const chosen=deskPlusThemes.find(t=>t.key===live?.plusShelf);
 return chosen?.key||({midnight:'midnight',treehouse:'treehouse',observatory:'celestial',underwater:'celestial',skyship:'alchemist',conservatory:'treehouse'}[document.body.dataset.deskRoom]||'midnight')
}
function deskPlusCapacity(width=document.documentElement?.clientWidth||1600){
 return width>=1500?6:width>=1200?5:width>=900?4:width>=620?3:2
}
function deskPlusReset(resetFilter=false){deskPlusPage=0;if(resetFilter)deskPlusFilter='all'}
function deskPlusStylesButton(){
 return '<button type=button class=desk-plus-style-button onclick="deskShowShelfStyles()" title="Choose a bookshelf style">'+(deskPlusAvailable()?'Shelf style':'Shelf styles')+' <span>Plus</span></button>'
}
function deskShowShelfStyles(){
 if(!deskEnabled())return;
 if(deskDismissMatching('.desk-plus-picker'))return;
 const access=deskPlusAvailable(),chosen=live.plusShelf;
 cwModal('Bookshelf styles','<div class=desk-plus-picker><div class=desk-plus-picker-head><span class=desk-plus-pill>bobblab Plus</span>'+(access?'<button type=button aria-pressed="'+!chosen+'" onclick="deskChoosePlusShelf(null)">Match my room</button>':'<span>Ask your teacher about Plus access.</span>')+'</div><div class=desk-plus-theme-grid>'+deskPlusThemes.map(t=>'<button type=button class=desk-plus-theme aria-pressed="'+(access&&deskPlusTheme()===t.key)+'" '+(!access?'disabled':'onclick="deskChoosePlusShelf(\''+t.key+'\')"')+'><img src="/assets/bookshelf-'+t.key+'-v2.webp" alt=""><span>'+cwE(t.name)+'</span>'+(access&&deskPlusTheme()===t.key?'<small>✓ Current</small>':!access?'<small>Plus</small>':'')+'</button>').join('')+'</div><p role=status id=desk-plus-style-status></p></div>')
}
async function deskChoosePlusShelf(theme){
 if(!deskPlusAvailable()||deskPlusBusy||!(theme===null||deskPlusThemes.some(t=>t.key===theme)))return;
 deskPlusBusy=true;
 try{
  const result=await request('plus-shelf',{theme});live.plus=result.plus;live.plusShelf=result.plusShelf;
  document.querySelector('dialog')?.close();
  if(mode==='discover'&&discoverState.scope==='bookshelf'&&discoverState.book===null)draw('discover')
 }catch(e){const status=document.getElementById('desk-plus-style-status');if(status)status.textContent=e.message}
 finally{deskPlusBusy=false}
}
function deskPlusReadingGroup(b){return b.reading?.finished?'finished':b.reading?.started?'reading':'waiting'}
function deskPlusSetFilter(filter){
 if(!deskPlusReadingFilters.some(([key])=>key===filter))return;
 deskPlusFilter=filter;deskPlusPage=0;discoverRefreshResults()
}
function deskPlusTurnPage(n){deskPlusPage=Math.max(0,deskPlusPage+n);discoverRefreshResults()}
function deskPlusBook(b){
 const i=discoverBooks.indexOf(b),r=b.reading,group=deskPlusReadingGroup(b);
 const status=group==='finished'?'Finished':r.newChapter?'New chapter':group==='reading'?'Chapter '+r.position+' of '+r.latestPosition:'Want to read';
 const label=(r.saved?'Remove bookmark for ':'Save to bookshelf: ')+b.title;
 return '<div class=desk-plus-book><div class=desk-plus-volume><button type=button class="dc-book desk-plus-read" aria-label="'+cwE('Read '+b.title+' by '+b.author+' · '+status)+'" title="'+cwE(b.title+' — '+b.author+' · '+status)+'" onclick="discoverRead('+i+')">'+discoverCover(b)+'</button><div class=desk-plus-actions><button type=button class=desk-plus-bookmark aria-pressed="'+!!r.saved+'" aria-label="'+cwE(label)+'" title="'+cwE(label)+'" onclick="discoverChangeReading('+i+',\'reader-bookmark\',{enabled:'+!r.saved+'})"><svg aria-hidden=true width=14 height=14 viewBox="0 0 24 24" fill="none" stroke=currentColor stroke-width=2><path d="M6 4h12v17l-6-4-6 4z"/></svg></button><button type=button class=desk-plus-remove aria-label="'+cwE('Remove '+b.title+' from bookshelf')+'" title="Remove from bookshelf" onclick="discoverRemoveBook('+i+')">×</button></div><span class=desk-plus-book-status>'+cwE(status)+'</span></div></div>'
}
function deskPlusShelfResults(list){
 const order={reading:0,waiting:1,finished:2};
 const filtered=list.filter(b=>deskPlusFilter==='all'||deskPlusReadingGroup(b)===deskPlusFilter).sort((a,b)=>order[deskPlusReadingGroup(a)]-order[deskPlusReadingGroup(b)])
 const capacity=deskPlusCapacity(),size=capacity*2,pages=Math.max(1,Math.ceil(filtered.length/size));
 deskPlusPage=Math.min(deskPlusPage,pages-1);
 const visible=filtered.slice(deskPlusPage*size,(deskPlusPage+1)*size),theme=deskPlusTheme();
 const empty=discoverState.libraryStatus?'':discoverState.query.trim()||discoverState.genre!=='All'||deskPlusFilter!=='all'?'<div class=desk-plus-empty><strong>No matching books</strong><button type=button onclick="deskPlusSetFilter(\'all\');discoverFilter(\'All\');document.getElementById(\'dc-search\').value=\'\';discoverSearch(\'\')">Clear filters</button></div>':'<div class=desk-plus-empty><strong>Your bookshelf is waiting for you</strong><span>Save a book in Discover or start reading one.</span><button type=button onclick="openDiscover()">Browse Discover</button></div>';
 return '<section id=desk-plus-shelf aria-label="My illustrated bookshelf"><div class=desk-plus-toolbar><div class=desk-plus-filters><select id=desk-plus-reading aria-label="Reading status" onchange="deskPlusSetFilter(this.value)">'+deskPlusReadingFilters.map(([key,label])=>'<option value="'+key+'" '+(deskPlusFilter===key?'selected':'')+'>'+cwE(label)+'</option>').join('')+'</select></div><div class=desk-plus-pagination><span role=status>'+filtered.length+' '+(filtered.length===1?'book':'books')+(pages>1?' · '+(deskPlusPage+1)+' / '+pages:'')+'</span>'+'</div></div><div class=desk-plus-stage data-shelf-theme="'+theme+'" style="--shelf-capacity:'+capacity+'"><div class="desk-plus-row desk-plus-top">'+visible.slice(0,capacity).map(deskPlusBook).join('')+'</div><div class="desk-plus-row desk-plus-bottom">'+visible.slice(capacity).map(deskPlusBook).join('')+'</div>'+(pages>1?'<button type=button class="desk-plus-page-arrow desk-plus-prev" aria-label="Previous shelf page" '+(!deskPlusPage?'disabled':'')+' onclick="deskPlusTurnPage(-1)">‹</button><button type=button class="desk-plus-page-arrow desk-plus-next" aria-label="Next shelf page" '+(deskPlusPage>=pages-1?'disabled':'')+' onclick="deskPlusTurnPage(1)">›</button>':'')+(!visible.length?empty:'')+'</div></section>'
}
// Uploaded covers can have any portrait (or landscape) proportion. Size the
// physical book to the image, rather than cropping it to a generic 4:5 cover.
if(typeof window!=='undefined'){
 document.addEventListener('load',event=>{
  const img=event.target;
  if(img.matches?.('#desk-plus-shelf .desk-plus-read > .dc-upload img')&&img.naturalWidth&&img.naturalHeight){
   img.closest('.desk-plus-volume')?.style.setProperty('--shelf-cover-ratio',String(img.naturalWidth/img.naturalHeight));
  }
 },true);
 let lastShelfCapacity=deskPlusCapacity();
 window.addEventListener('resize',()=>{const capacity=deskPlusCapacity();if(capacity===lastShelfCapacity)return;lastShelfCapacity=capacity;if(document.getElementById('desk-plus-shelf'))discoverRefreshResults()})
}

// Clock-tower Discover is independent of the Classic catalogue and Plus bookshelf.
