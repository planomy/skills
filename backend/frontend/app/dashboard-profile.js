function renderDashboard(run, done, points, accuracy) {
  const summary = Array.from({length: baseCount}, (_,i) => ({attempted: 0, correct: 0, completed:(d.rounds[i]?.count||0)>0}))
  for (const entry of d.log) {
    const i = group(topic(entry.id))
    if (!summary[i]) continue
    summary[i].attempted++
    if (entry.ok) summary[i].correct++
  }
  const resume=activePractice(run),progress=resume?run.rows.filter(r=>r.done).length+'/'+run.rows.length:''
  const resumeLabel='Resume · '+progress
  const tiles = dashboardGroups.map(([title, tint, ink], row) => {
    const startIndex = row * 7
    const buttons = bank.slice(startIndex, startIndex + 7).map((skill, column) => {
      const i = startIndex + column
      const score=tileStats(i)
      const tile=btn('<span>'+skill.name+'</span>'+score.html,'choose('+i+')','skill-tile'+(score.mastered?' mastered':''))
      return score.activeIndex<0?tile:'<div class=skill-tile-wrap>'+tile+'<div class=resume-dash-track style="grid-template-columns:repeat('+score.goal+',1fr)"><button type=button class=resume-dash style="grid-column:'+(score.activeIndex+1)+'" onclick="resumeSkill('+i+')" aria-label="Resume '+skill.name+' round '+score.inProgress+'" title="Resume round '+score.inProgress+'"></button></div></div>'
    }).join('')
    return '<section class=skill-group style="--tint:' + tint + ';--ink:' + ink + '"><h3>' + title + '</h3>' + buttons + '</section>'
  }).join('')
  return studentTabs('skills')+'<div class=dashboard>' + dashboardCharts(summary, points, accuracy) +
    '<div class="bar dashboard-tools"><h2>Explore skills '+practiceLevelSelect()+'</h2>' + (!live?btn('Paragraphs',"draw('paragraphs')"):'') +
    (resume&&run.i===-1?btn('Mixed practice · '+resumeLabel,'resumePractice()','resume-action'):btn('Mixed practice','start(-1)')) +
    (resume&&run.i===-2?btn('Review mistakes · '+resumeLabel,'resumePractice()','resume-action'):d.miss.length?btn('Review mistakes · '+d.miss.length,'start(-2)'):'<button disabled>Review mistakes</button>') +
    btn('Surprise me','start(Math.floor(Math.random()*baseCount))') +
    '</div><div class=round-legend><span><i style="background:#DC4444"></i>Below 70%</span><span><i style="background:#E9A326"></i>70–89%</span><span><i style="background:#219B68"></i>90–100%</span><span><i style="background:#8995a7"></i>In progress</span><span><i style="background:#E2E9F4"></i>Not attempted</span></div><div class=dashboard-groups>' + tiles + '</div></div>'
}

// Fictional class. Never write sample answers to the student's practice log.
const sections=['Overview','Students','Results','Activities','Accounts','Paragraphs','Mailouts','Home Setup','Submissions','Classes','Teachers']
const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 20v-2a6 6 0 0 1 12 0v2 M9 4a3 3 0 1 0 .01 6A3 3 0 0 0 9 4 M16 5a3 3 0 0 1 0 6 M17 13q5 1 4 7','M3 20h18 M6 16v-5 M12 16V4 M18 16V8','M4 4h16v16H4z M8 9h8 M8 14h5','M3 12l4 4L20 3 M4 21h16','M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5','M3 5h18v14H3z M3 6l9 7 9-7','M3 10l9-7 9 7v10H3z M9 20v-7h6v7','M4 5h16v16H4z M8 3v4 M16 3v4 M8 12h8 M8 16h5','M3 10l9-6 9 6 M5 10v10h14V10 M9 20v-6h6v6','M3 20v-2a6 6 0 0 1 12 0v2 M9 4a3 3 0 1 0 .01 6A3 3 0 0 0 9 4 M16 15l2 2 4-5']
const bands=['3–4','5–6','7–8','9–10','11–12']
const names='Amelia Kai Mia Noah Isla Leo Ava Jack Chloe Lucas Sienna Ruby Ethan Maya Zara Thomas Sophie Henry Ella Oscar Grace Aria Theo Max Lily Evie Hugo Finn Alice Mason'.split(' ')
let seed=872
function randomInt(n){seed=seed*16807%2147483647;return Math.floor(seed*n/2147483647)}
const roster=live ? (live.roster||[]) : names.map((name,id)=>{
  const rounds=[]
  const last=id<4?0:id<23?1+id%6:id<28?id-16:60
  for(let day=last;day<56;day+=1+randomInt(5)){
    for(let n=1+randomInt(5);n;n--){
      const skill=randomInt(day<7?31:35)
      const chance=53+id%7*6+skill%5*4+(day<7?id%3*9-6:0)
      const correct=Array.from({length:5},()=>randomInt(100)<chance).filter(Boolean).length
      rounds.push({day,skill,correct,minutes:2+randomInt(4)})
    }
  }
  return {name,id,rounds,online:id<3,band:1}
})
let profiles={}
try{profiles=JSON.parse(localStorage.getItem('skillsDemoProfiles')||'{}')}catch{}
function applyProfiles(){
  for(const p of roster){
    const info=profiles[p.id]||{}
    p.band=bands[info.band]?info.band:1
    p.paused=!!info.paused
  }
}
if(!live)applyProfiles()
function updateProfile(id,key,value){
  profiles[id]={...profiles[id],[key]:value}
  applyProfiles()
  try{localStorage.setItem('skillsDemoProfiles',JSON.stringify(profiles))}catch{local=false}
  teacherView()
}
