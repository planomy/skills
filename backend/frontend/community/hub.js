const hubLibrary={works:[],loading:false,error:false,seq:0};
async function hubLoadPublications(){
 const seq=++hubLibrary.seq;hubLibrary.works=[];hubLibrary.loading=true;hubLibrary.error=false;
 try{const expanded=typeof deskEnabled==='function'&&deskEnabled(),count=expanded?24:4;const data=await studioApi('latest',expanded?{limit:count}:{});if(seq!==hubLibrary.seq)return;
  hubLibrary.works=data.works.filter(w=>Number.isSafeInteger(w.id)&&w.id>0&&studioGenres.includes(w.genre)&&studioThemes.some(t=>t[0]===w.theme)).slice(0,count).map(w=>({...w,symbol:studioThemes.find(t=>t[0]===w.theme)?.[2]||'✦'}));
  hubSelectExemplars(Math.max(0,(expanded?10:4)-hubLibrary.works.length))
 }catch{if(seq===hubLibrary.seq)hubLibrary.error=true}
 finally{if(seq===hubLibrary.seq){hubLibrary.loading=false;if(mode==='hub'){const shelf=document.getElementById('hub-publications');if(shelf){shelf.outerHTML=hubPublications();if(!(typeof deskEnabled==='function'&&deskEnabled()))hubStartPromptRotation()}}if((typeof deskEnabled==='function'&&deskEnabled()))deskRefreshShelf()}}
}
function openHub(){if((typeof deskEnabled==='function'&&deskEnabled()))return deskOpenHome();hubStopPromptRotation();hubPromptIndex=0;hubLoadPublications();cwLoad('hub')}
function openWeeklyChallenge(){if(typeof deskEnabled==='function'&&deskEnabled())return deskChallenge();cw.original=null;return cwLoad('challenge').then(cwAcknowledgeFeedback)}
async function cwOpenReturned(id){if(typeof deskEnabled==='function'&&deskEnabled())return deskChallenge(id);cw.selected=id;cw.original=null;await cwLoad('challenge');await cwAcknowledgeFeedback()}
async function cwAcknowledgeFeedback(){const t=cwTask(),r=t?.work?.returned;if(!cwChallengeActive()||!r?.unread)return;try{const result=await cwApi('feedback-seen',{id:t.id,returnedAt:r.at});t.work=result.work;if(cwChallengeActive()&&cw.selected===t.id)cwDrawChallenge()}catch{}}
function cwStatus(){return cw.loading&&!cw.data?'<p role=status>Loading…</p>':cw.error?'<p role=alert>'+cwE(cw.error)+'</p>':''}
// Shared student navigation. Hub content retains the line icons; the student menu uses colourful game-style icons.
const ssPaths={avatar:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2',hub:'M3 10l9-7 9 7v11H3z M9 21v-8h6v8',skills:'M12 3l10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',paragraphs:'M5 3h10l4 4v14H5z M15 3v5h4 M8 12h8 M8 16h8',challenge:'M14 5l5 5 M3 21l5-1 13-13-4-4L4 16z',achievements:'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 M17 5h4v3a4 4 0 0 1-4 4 M12 15v5 M7 21h10',calendar:'M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M12 14h2 M7 17h2 M12 17h2',megaphone:'M3 9h5l13-5v16L8 15H3z M8 15l2 6h4l-2-5',book:'M12 5C8 2 5 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-3-1-6-2-10 1z M12 5v16',target:'M21 11a9 9 0 1 1-9-8 M17 12a5 5 0 1 1-5-5 M12 12l9-9 M17 3h4v4',chat:'M3 4h18v13h-9l-6 5v-5H3z M7 10h1 M12 10h1 M17 10h1'};
const ssIcon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+ssPaths[k]+'"/></svg>';
const ssItems=[
 ['', [['hub','Home','openHub()']]],
 ['Write',[['studio','My Studio','openStudio()'],['challenge','Weekly Challenge','openWeeklyChallenge()']]],
 ['Read',[['discover','Discover','openDiscover()'],['bookshelf','My Bookshelf','openBookshelf()']]],
 ['Practise',[['skills','Skills','draw(0)'],['paragraphs','Paragraphs',"draw('paragraphs')"]]],
 ['', [['notifications','Notifications','openNotifications()'],['achievements','My Achievements','openMyAchievements()'],['avatar','My Avatar','openAvatar()']]]
];
const ssMenuPaths={"bookshelf":"M3 4h5v16H3z M8 4h5v16H8z M15 5l4-1 4 15-4 1z M2 20h21","notifications":"M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4","hub":"M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z","discover":"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M16.5 7.5l-3 6-6 3 3-6z","studio":"M14 3l7 7-3 8-15 3 3-15 8-3z M3 21l8.5-8.5 M11.5 10.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M14 3l7 7","skills":"M2 9 12 4l10 5-10 5z M6 11v6c3 3 9 3 12 0v-6 M22 9v7","paragraphs":"M3 5h18 M3 10h12 M3 15h18 M3 20h12","challenge":"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z","achievements":"M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 M17 5h4v3a4 4 0 0 1-4 4 M12 15v5 M7 21h10","avatar":"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2z"};
const ssMenuIcon=k=>'<span class="ss-menu-icon-slot" aria-hidden="true"><svg class="ss-menu-outline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="'+ssMenuPaths[k]+'"/></svg></span>';
const ssInitials=n=>String(n||'').trim().split(/\s+/).slice(0,2).map(s=>s[0]||'').join('').toUpperCase();
// Private author notifications; sidebar count is refreshed with existing presence responses.
