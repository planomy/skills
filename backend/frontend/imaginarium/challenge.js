function deskChallengeIsOpen(){return deskEnabled()&&deskChallengeOpen&&mode==='studio'}
function deskRenderChallenge(){
 if(!deskChallengeIsOpen())return;
 const root=m.querySelector('#studio-root');if(root)root.inert=true;
 let sheet=m.querySelector('#desk-challenge-sheet');
 const first=!sheet;
 if(!sheet){deskManuscriptScroll=m.scrollTop;m.scrollTop=0;sheet=document.createElement('section');sheet.id='desk-challenge-sheet';sheet.setAttribute('aria-label','Weekly Challenge writing sheet');m.append(sheet)}
 document.body.classList.add('desk-challenge-open');
 sheet.innerHTML='<div class=desk-challenge-top><button type=button onclick="deskCloseChallenge()">← My writing</button><span>Weekly Challenge</span></div>'+cwChallenge();
 deskRefreshRail();
 if(first)sheet.querySelector('button')?.focus({preventScroll:true});
}
async function deskCloseChallenge(){
 if(!deskChallengeOpen)return true;
 if(deskChallengeClosing)return false;
 deskChallengeClosing=true;
 try{
  if(!await cwCanLeave())return false;
  deskChallengeOpen=false;document.body.classList.remove('desk-challenge-open');
  m.querySelector('#desk-challenge-sheet')?.remove();m.scrollTop=deskManuscriptScroll;
  const root=m.querySelector('#studio-root');if(root)root.inert=false;
  deskRefreshRail();
  if(mode==='studio')document.getElementById('st-body')?.focus({preventScroll:true});
  return true
 }finally{deskChallengeClosing=false}
}
async function deskChallenge(id){
 if(!deskEnabled()||studioState.acting||studioState.inflight||deskProjectBusy)return;
 if(deskChallengeOpen){if(!await cwCanLeave())return}
 else{
  if(mode!=='studio'||!studioState.work){await deskOpenHome();if(mode!=='studio')return}
  if(studioState.loading)return;
  deskCloseTools();deskFocus(false);deskChallengeOpen=true;
 }
 if(id)cw.selected=id;else cw.selected=cw.data?.tasks?.find(t=>t.current)?.id??cw.selected;
 cw.original=null;
 await cwLoad('challenge',{overlay:true});
 if(deskChallengeIsOpen())await cwAcknowledgeFeedback()
}
