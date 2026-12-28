function deskElement(id,tag){
 let el=document.getElementById(id);if(!el){el=document.createElement(tag);el.id=id;document.body.append(el)}return el
}
function deskFocus(on){
 if(!deskEnabled())return;
 document.body.classList.toggle('desk-focus',!!on);
 const b=document.querySelector('.desk-focus-button');if(b){b.textContent=on?'Exit focus':'Focus';b.setAttribute('aria-pressed',String(!!on))}
 if(!on)document.body.classList.remove('desk-writing-active');
 if(deskToolsIsOpen())deskPositionTools()
}
function deskToolsIsOpen(){
 const panel=document.getElementById('desk-writing-tools');
 return !!panel&&(typeof panel.showPopover==='function'?panel.matches(':popover-open'):!panel.hidden)
}
function deskPositionTools(){
 const panel=document.getElementById('desk-writing-tools'),trigger=document.getElementById('desk-tools-trigger');
 if(!panel||!trigger)return;
 const r=trigger.getBoundingClientRect(),width=Math.min(365,innerWidth-24);
 const top=Math.min(Math.max(12,r.bottom+8),Math.max(12,innerHeight-275));
 panel.style.left=Math.max(12,Math.min(innerWidth-width-12,r.right-width))+'px';
 panel.style.top=top+'px';panel.style.maxHeight=Math.max(120,innerHeight-top-12)+'px'
}
function deskCloseTools(){
 const panel=document.getElementById('desk-writing-tools');
 if(panel){
  if(typeof panel.hidePopover==='function'){if(panel.matches(':popover-open'))panel.hidePopover()}
  else panel.hidden=true
 }
 deskToolsOpen=false;document.getElementById('desk-tools-trigger')?.setAttribute('aria-expanded','false')
}
function deskToggleTools(force){
 const panel=document.getElementById('desk-writing-tools'),trigger=document.getElementById('desk-tools-trigger');
 if(!panel||!trigger||deskChallengeOpen)return;
 const open=force===true||!deskToolsIsOpen();
 if(!open){deskCloseTools();return}
 deskPositionTools();
 if(typeof panel.showPopover==='function'){if(!panel.matches(':popover-open'))panel.showPopover()}
 else panel.hidden=false;
 deskToolsOpen=true;trigger.setAttribute('aria-expanded','true')
}
function deskConfigureStudio(){
 const root=m.querySelector('#studio-root'),paper=root?.querySelector('.st-paper');
 if(!paper)return;
 const primary=root.querySelector('.st-primary-actions'),chapter=root.querySelector('.st-chapters'),bar=root.querySelector('.st-editor-bar'),sidebar=root.querySelector('.st-sidebar'),tools=root.querySelector('.st-recovery-tools'),actions=paper.querySelector('.st-actions');
 if(primary)paper.insertBefore(primary,actions||null);
 if(chapter&&!chapter.querySelector('button'))chapter.hidden=true;
 if(!bar)return;
 // One toolbar button opens the original controls without using manuscript or
 // sidebar height. Native popovers escape the rotated paper's clipping.
 const panel=document.createElement('div');panel.id='desk-writing-tools';panel.setAttribute('role','region');panel.setAttribute('aria-label','Writing tools and cover');
 if(typeof panel.showPopover==='function')panel.setAttribute('popover','auto');else panel.hidden=true;
 panel.innerHTML='<div class=desk-tools-heading><strong>Writing tools &amp; cover</strong><button type=button aria-label="Close writing tools" onclick="deskCloseTools()">×</button></div>';
 const content=document.createElement('div');content.className='desk-tools-content';
 const genre=paper.querySelector('#st-genre'),genreLabel=paper.querySelector('label[for="st-genre"]');
 if(genreLabel)content.append(genreLabel);if(genre)content.append(genre);
 if(sidebar)content.append(sidebar);if(tools)content.append(tools);if(actions)content.append(actions);
 panel.append(content);document.body.append(panel);
 panel.addEventListener('toggle',()=>{if(panel.isConnected){deskToolsOpen=deskToolsIsOpen();document.getElementById('desk-tools-trigger')?.setAttribute('aria-expanded',String(deskToolsOpen))}});
 const back=bar.querySelector('button');if(back){back.textContent='My Studio';back.setAttribute('onclick','deskToggleProjects()');back.setAttribute('data-desk-projects','')}
 bar.insertAdjacentHTML('afterbegin','<button type=button onclick="deskNewWriting()">＋ New writing</button>');
 bar.insertAdjacentHTML('beforeend','<div class=desk-editor-controls><button id=desk-tools-trigger type=button aria-expanded="false" aria-controls="desk-writing-tools" popovertarget="desk-writing-tools" onclick="deskPositionTools();if(typeof document.getElementById(\'desk-writing-tools\').showPopover!==\'function\')deskToggleTools()">Writing tools &amp; cover</button><button type=button class=desk-focus-button aria-pressed="false" onclick="deskFocus(!document.body.classList.contains(\'desk-focus\'))">Focus</button></div>');
 if(deskToolsOpen&&!deskChallengeOpen&&!document.querySelector('dialog[open]'))deskToggleTools(true);else deskToolsOpen=false
}
function deskResetScroll(){
 if(deskEnabled()){const main=document.querySelector('main');if(main)main.scrollTop=0}
 window.scrollTo(0,0)
}
function deskAfterDraw(v){
 const rail=document.getElementById('desk-rail'),shelf=document.getElementById('desk-shelf'),props=document.getElementById('desk-props');
 const oldTools=document.getElementById('desk-writing-tools');
 if(oldTools){deskToolsOpen=deskToolsIsOpen();oldTools.remove()}
 if(!deskEnabled()){
  deskToolsOpen=false;
  document.body.classList.remove('desk-enabled','desk-writing-active','desk-focus','desk-writing-view','desk-challenge-open');deskChallengeOpen=false;
  delete document.body.dataset.deskView;delete document.body.dataset.deskRoom;
  if(rail)rail.hidden=true;if(shelf)shelf.hidden=true;if(props)props.hidden=true;
  if(deskShelfTimer){clearInterval(deskShelfTimer);deskShelfTimer=null}
  return
 }
 const previous=document.body.dataset.deskView;
 if(previous!==String(v)){deskDismissMatching('.desk-project-panel,.desk-manage-panel');deskResetScroll()}
 if(previous!==v||(v==='studio'&&!studioState.work))deskFocus(false);
 document.body.dataset.deskView=v;
 document.body.classList.remove('desk-writing-active');
 const writing=v==='studio'||v==='challenge'||v==='hub';
 document.body.classList.toggle('desk-writing-view',writing);
 const r=deskElement('desk-rail','aside'),s=deskElement('desk-shelf','footer');
 r.hidden=s.hidden=!writing;if(v!=='studio'||!studioState.work)deskToolsOpen=false
 const decor=deskElement('desk-props','div');decor.setAttribute('aria-hidden','true');decor.hidden=!(v==='studio'&&studioState.work);
 if(writing){
  r.setAttribute('aria-label','Writing news and progress');r.innerHTML=deskRailHTML();
  deskRefreshShelf();
  if(!deskShelfTimer)deskShelfTimer=setInterval(()=>deskRotate(1,true),5000)
 }else if(deskShelfTimer){clearInterval(deskShelfTimer);deskShelfTimer=null}
 if(v==='studio'){
  deskConfigureStudio();
  if(!studioState.work&&!studioState.loading&&!studioState.error){
   const hero=m.querySelector('.st-hero');if(hero&&!hero.querySelector('.desk-return-home'))hero.insertAdjacentHTML('afterbegin','<button type=button class=desk-return-home onclick="deskOpenHome()">← Imaginarium</button>');
  }
  if(deskChallengeOpen)deskRenderChallenge();
 }else if(deskChallengeOpen){deskChallengeOpen=false;document.body.classList.remove('desk-challenge-open')}
 if(v==='challenge')m.insertAdjacentHTML('afterbegin','<div class=desk-challenge-top><button type=button onclick="ssNavigate(\'hub\')">← Imaginarium</button><button class=desk-focus-button aria-pressed="false" onclick="deskFocus(!document.body.classList.contains(\'desk-focus\'))">Focus</button></div>');
 if(document.body.classList.contains('desk-focus'))deskFocus(true)
}
function deskTyping(target){
 return target?.matches?.('#st-body:not(:disabled),#st-title:not(:disabled),#st-chapter-title:not(:disabled),#cw-writing:not(:disabled)')
}
// Dismiss reading/collection pop-ups on a real backdrop click. Keep entry
// forms protected so an accidental click outside cannot discard typed work.
let deskBackdropDown=null;
function deskDismissMatching(selector){
 const dialog=document.querySelector('dialog[open]');
 if(!dialog?.querySelector(selector))return false;
 dialog.close();return true
}
function deskBackdropClick(e){
 const dialog=document.querySelector('dialog[open]');
 if(!dialog||e.target!==dialog)return null;
 const r=dialog.getBoundingClientRect();
 if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return null;
 if(dialog.querySelector('form:not([method=dialog]),input:not([readonly]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=hidden]),textarea:not([readonly]),[contenteditable=true]'))return null;
 return dialog
}
document.addEventListener('pointerdown',e=>{
 deskBackdropDown=deskEnabled()?deskBackdropClick(e):null;
 if(!deskEnabled())return;
 const tools=document.getElementById('desk-writing-tools');if(tools&&deskToolsIsOpen()&&!tools.contains(e.target)&&!document.getElementById('desk-tools-trigger')?.contains(e.target))deskCloseTools();
 document.querySelectorAll('.desk-profile[open],.desk-menu[open],.desk-author-activity[open]').forEach(menu=>{if(!menu.contains(e.target))menu.open=false})
});
document.addEventListener('click',e=>{
 if(deskEnabled()&&deskBackdropDown&&deskBackdropDown===deskBackdropClick(e))deskBackdropDown.close();
 deskBackdropDown=null
});
document.addEventListener('focusin',e=>{
 if(deskEnabled())document.body.classList.toggle('desk-writing-active',!!deskTyping(e.target))
});
document.addEventListener('input',e=>{if(deskEnabled()&&deskTyping(e.target))document.body.classList.add('desk-writing-active')});
document.addEventListener('pointerdown',e=>{if(deskEnabled())document.body.classList.toggle('desk-writing-active',!!deskTyping(e.target))});
document.addEventListener('pointerout',e=>{if(deskEnabled()&&e.pointerType==='mouse'&&m.contains(e.target)&&(!(e.relatedTarget instanceof Node)||!m.contains(e.relatedTarget)))document.body.classList.remove('desk-writing-active')});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!deskEnabled())return;
 const menu=document.querySelector('.desk-menu[open],.desk-profile[open],.desk-author-activity[open]');
 if(menu){e.preventDefault();menu.open=false;menu.querySelector('summary')?.focus({preventScroll:true});return}
 if(deskDismissMatching('.desk-project-panel,.desk-manage-panel')){e.preventDefault();return}
 if(document.querySelector('dialog[open]'))return;
 if(deskChallengeIsOpen())deskCloseChallenge();else if(mode==='discover'&&discoverState.book!==null)deskCloseReader();else if(deskToolsIsOpen())deskCloseTools();else deskFocus(false)
});
if(typeof window!=='undefined')window.addEventListener('resize',()=>{if(deskEnabled()){deskRefreshShelf();if(deskToolsIsOpen())deskPositionTools()}});

