// Locally hosted illustrated assets; the configuration remains an allowlisted set of indexes.
const avatarArtImages=new Map(),avatarArtTints=new Map()
// Each painted head has its own original hair hue, shade reference, face registration and loose-hair mask.
const avatarArtStyles=[
 null,
 {hair:'#202d52',light:76,face:[132,111,.86,.91]},
 {hair:'#8c81a7',light:174,face:[132,111,.86,.91],fringe:true},
 {hair:'#49305d',light:76,face:[132,111,.86,.91]},
 {hair:'#202d52',light:76,face:[132,111,.86,.91]},
 {hair:'#49305d',light:76,face:[132,111,.86,.91]},
 {hair:'#9ba9c4',light:165,face:[132,111,.86,.91],fringe:true},
 {hair:'#202d52',light:76,face:[136,111,.86,.91],fringe:true},
 {hair:'#202d52',light:76,face:[132,111,.86,.91]},
 {hair:'#332952',light:70,face:[134,111,.86,.87]}
]
let avatarArtRepaint=false
function avatarArtImage(kind,index){
 const key=kind+'-'+index
 if(!avatarArtImages.has(key)){
  const img=new Image();avatarArtImages.set(key,img)
  img.onload=()=>{if(!avatarArtRepaint){avatarArtRepaint=true;requestAnimationFrame(()=>{avatarArtRepaint=false;avatarPaintAll();const p=document.getElementById('avatar-preview');if(p&&avatarDraft)avatarDraw(p,avatarDraft)})}}
  img.src='/assets/avatar-'+key+'-v1.webp'
 }
 const img=avatarArtImages.get(key);return img.complete&&img.naturalWidth?img:null
}
function avatarArtHead(a){
 const img=avatarArtImage('head',a.artTemplate);if(!img)return null
 const key=[a.artTemplate,a.skin,a.artHairColor].join(':');if(avatarArtTints.has(key))return avatarArtTints.get(key)
 const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight
 const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0)
 const style=avatarArtStyles[a.artTemplate],data=c.getImageData(0,0,canvas.width,canvas.height),px=data.data,fringe=style.fringe?new Uint8ClampedArray(px.length/4):null
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 const target=rgb(avatarColors.skin[a.skin]),src=[234,174,134],hair=a.artHairColor?rgb(avatarColors.hairColor[a.artHairColor-1]):null
 for(let i=0;i<px.length;i+=4){
  if(!px[i+3])continue
  const r=px[i],g=px[i+1],b=px[i+2],l=.2126*r+.7152*g+.0722*b
  // Warm flesh colours vs the cool-coloured source hair. Smooth the boundary.
  const w=Math.max(0,Math.min(1,(r-b-8)/24,(r-g-1)/13))
  // Keep the source hair intact while tapering the lower neck to the common collar opening.
  const x=13+230*((i/4)%canvas.width)/canvas.width,y=230*Math.floor(i/4/canvas.width)/canvas.height
  if(fringe&&y>156)fringe[i/4]=Math.round(px[i+3]*Math.max(0,Math.min(1,(.45-w)/.4)))
  if(y>186&&w>.25){const left=76+(y-186)*.72,right=166-(y-186)*.09;const edge=Math.min(x-left,right-x);if(edge<1.5)px[i+3]*=Math.max(0,Math.min(1,(edge+1)/2.5))}
  for(let k=0;k<3;k++){
   const v=px[i+k],skinValue=a.skin===2?v:v*target[k]/src[k]
   const hairValue=hair?hair[k]*(.2+1.1*l/style.light):v
   const blend=hair?Math.max(0,Math.min(1,(l-10)/25)):0
   px[i+k]=w*skinValue+(1-w)*(v+(hairValue-v)*blend)
  }
 }
 c.putImageData(data,0,0)
 let frontHair=null
 if(fringe){
  frontHair=document.createElement('canvas');frontHair.width=canvas.width;frontHair.height=canvas.height
  const fc=frontHair.getContext('2d'),fd=fc.createImageData(canvas.width,canvas.height)
  fd.data.set(px);for(let i=0;i<fringe.length;i++)fd.data[i*4+3]=fringe[i]
  fc.putImageData(fd,0,0)
 }
 const layers={portrait:canvas,frontHair};if(avatarArtTints.size>=24)avatarArtTints.delete(avatarArtTints.keys().next().value);avatarArtTints.set(key,layers);return layers
}
// Original, layered manga-inspired portrait. Nothing is uploaded or fetched from outside the app.
function avatarDraw(canvas,config){
 const a=avatarValidate(config)||avatarDefault,c=canvas.getContext('2d');if(!c)return
 c.setTransform(canvas.width/256,0,0,canvas.height/256,0,0);c.clearRect(0,0,256,256)
 const ink='#242335',skin=avatarColors.skin[a.skin],hair=a.artTemplate?(a.artHairColor?avatarColors.hairColor[a.artHairColor-1]:avatarArtStyles[a.artTemplate].hair):avatarColors.hairColor[a.hairColor],iris=avatarColors.eyeColor[a.eyeColor],shirt=avatarColors.outfitColor[a.outfitColor],bg=avatarColors.bg[a.bg]
 const mix=(hex,amt)=>{const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(v+(amt>0?255-v:v)*amt).toString(16).padStart(2,'0')).join('')}
 const shade=mix(skin,-.20),shine=mix(hair,.31),dark=mix(hair,-.38),clothDark=mix(shirt,-.35),clothLight=mix(shirt,.28)
 function path(d,fill,stroke=ink,w=2.2){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
 function ell(x,y,rx,ry,fill,stroke=null,w=3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
 function line(d,col=ink,w=2){path(d,null,col,w)}
 function star(x,y,r,fill,stroke=null){let d='';for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.44:r;d+=(i?'L':'M')+(x+Math.cos(t)*rr)+' '+(y+Math.sin(t)*rr)}path(d+'Z',fill,stroke,2)}
 function rect(x,y,w,h,r,f,s=null){c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=3;c.stroke()}}
 const grad=c.createLinearGradient(20,0,230,256);grad.addColorStop(0,mix(bg,.43));grad.addColorStop(.48,bg);grad.addColorStop(1,mix(bg,-.23));c.fillStyle=grad;c.fillRect(0,0,256,256)
 c.save();c.globalAlpha=.25
 if(a.pattern===1){ell(128,119,99,99,'#ffffff');ell(128,119,91,91,null,'#ffffff',1.5)}
 if(a.pattern===2)for(const [x,y,r] of [[30,33,11],[217,45,9],[35,174,7],[226,178,12],[197,19,5],[28,114,5]])star(x,y,r,'#fff')
 if(a.pattern===3)for(let y=12;y<256;y+=25)for(let x=12;x<256;x+=25)ell(x,y,3,3,'#fff')
 if(a.pattern===4)for(let x=-256;x<300;x+=38)line('M'+x+' 0 l256 256','#fff',9)
 if(a.pattern===5)for(let i=0;i<12;i++){const t=i*Math.PI/6;path('M128 124 L'+(128+280*Math.cos(t))+' '+(124+280*Math.sin(t))+' L'+(128+280*Math.cos(t+.22))+' '+(124+280*Math.sin(t+.22))+'Z','#fff',null)}
 if(a.pattern===6)for(const [x,y] of [[22,44],[220,82],[35,168],[215,201]]){ell(x,y,30,12,'#fff');ell(x-6,y-9,15,16,'#fff')}
 if(a.pattern===7)for(let i=0;i<24;i++){let x=(i*67+20)%253,y=(i*43+13)%240;line('M'+x+' '+y+' l5 -8',i%2?'#fff':ink,3)}
 c.restore()
 // Left and right use the same carefully drawn three-quarter geometry, mirrored.
 const illustrated=a.artTemplate>0,turned=illustrated||a.pose!==0
 c.save();if(a.pose===1){c.translate(256,0);c.scale(-1,1)}
 const headFrame=()=>{if(turned){c.translate(13,0);c.scale(.94,1)}}
 // Hair behind head and shoulders.
 const covered=[11,12,13,16].includes(a.hat),hc=a.hatColor?avatarColors.hatColor[a.hatColor]:shirt,hd=mix(hc,-.24),hl=mix(hc,.28)
 if(illustrated){
  const head=avatarArtHead(a),outfit=avatarArtImage('outfit',a.artOutfit);if(!head||!outfit){c.restore();return}
  // Backing fabric fills the open collar without showing the background through it.
  const lining=['#203d71','#e9e9ed','#263944','#4b3859','#315b8e','#e9e9ed'][a.artOutfit]
  path('M94 207Q130 194 170 208L194 256H70Z',lining,null)
  const [ox,oy,ow]=[[-18,168,292],[-20,159,296],[-18,170,292],[-22,167,300],[-18,159,292],[-18,161,292]][a.artOutfit]
  // Place the outfit behind the complete illustrated head. Only the chest panel
  // is layered back over the very bottom of the neck to seat it inside the outfit.
  const oh=ow*outfit.naturalHeight/outfit.naturalWidth
  c.drawImage(outfit,ox,oy,ow,oh)
  c.drawImage(head.portrait,13,0,230,230)
  const seam=['M0 210L95 210Q123 234 149 214L256 212V256H0Z','M0 207L96 207Q124 230 152 208L256 207V256H0Z','M0 214L96 214Q127 238 155 214L256 214V256H0Z','M0 211L96 211Q127 234 155 211L256 211V256H0Z','M0 208L96 208Q124 232 153 209L256 208V256H0Z','M0 209L96 209Q124 230 154 210L256 209V256H0Z'][a.artOutfit]
  c.save();c.clip(new Path2D(seam));c.drawImage(outfit,ox,oy,ow,oh);c.restore()
  if(head.frontHair)c.drawImage(head.frontHair,13,0,230,230)
 }else{
 c.save();headFrame()
 if(!covered){
 if([21,22,25].includes(a.hair))path('M72 67Q128 27 184 67L195 195Q190 221 175 225H81Q66 221 61 195Z',hair)
 if(a.hair===23)for(let i=0;i<12;i++){let t=i*Math.PI*2/12;ell(128+30*Math.cos(t),30+20*Math.sin(t),17,17,hair,ink,2)}
 if(a.hair===24)for(const x of [69,187])for(let i=0;i<9;i++){let t=i*Math.PI*2/9;ell(x+18*Math.cos(t),45+18*Math.sin(t),15,15,hair,ink,2)}
 if([6,7,8,11,16].includes(a.hair))path('M71 65Q89 35 128 38Q171 37 187 65L194 169Q198 206 179 217L79 217Q58 198 62 168Z',hair)
 if(a.hair===9){ell(56,135,18,42,hair,ink);ell(200,135,18,42,hair,ink)}
 if(a.hair===4||a.hair===5){for(let i=0;i<13;i++){const t=Math.PI+i*Math.PI/12;ell(128+62*Math.cos(t),85+48*Math.sin(t),a.hair===5?24:18,a.hair===5?24:18,hair,ink,2.5)}}
 if(a.hair===10)ell(129,40,26,25,hair,ink)
 if(a.hair===14){ell(72,39,25,25,hair,ink);ell(184,39,25,25,hair,ink)}
 }
 c.restore()
 // Neck and layered clothing: angular folds, stronger shadow shapes.

 path('M109 175L109 199Q77 203 54 219Q43 232 39 256H217Q212 233 202 219Q179 203 147 199V175Z',shirt)
 path('M109 176V200L128 216L147 200V176Z',skin);path('M109 181L147 181V201L135 209L109 195Z',shade,null);line('M119 199l9 10',mix(skin,-.32),1.2)
 path('M39 256Q45 227 56 220L96 208L108 235L128 222L148 235L160 208L200 220Q212 232 217 256Z',shirt)
 switch(a.outfit){
 case 0:line('M103 204Q128 230 153 204',clothDark,6);break
 case 1:path('M85 211Q98 203 109 201Q128 218 147 201Q161 204 172 211L149 235L128 220L107 235Z',clothDark);line('M111 226L107 249M145 226L149 249','#fff',3);break
 case 2:path('M58 222L96 207L108 256H39Z',clothLight);path('M198 222L160 207L148 256H217Z',clothLight);line('M128 231V256',ink,2);for(let y=235;y<256;y+=9)ell(128,y,2,2,'#fff');break
 case 3:path('M94 209L109 201L128 218L113 237Z','#fff');path('M162 209L147 201L128 218L143 237Z','#fff');line('M128 219V256',clothDark);break
 case 4:path('M75 213L88 210L101 230H155L168 210L181 213L167 256H89Z','#336ba3');ell(99,233,4,4,'#f6c758',ink,1);ell(157,233,4,4,'#f6c758',ink,1);rect(112,239,32,18,4,'#427fb4',ink);break
 case 5:line('M100 205Q128 229 156 205',clothDark,7);for(let y=237;y<256;y+=7)line('M53 '+y+'H203',clothLight,3);break
 case 6:path('M52 225L101 207L113 231L128 251L143 231L155 207L204 225L217 256H39Z','#f4f7fb');path('M101 207L92 227L112 244L128 251L109 216Z','#d6e4ed');path('M155 207L164 227L144 244L128 251L147 216Z','#d6e4ed');rect(172,237,22,12,2,'#b5d8e7',ink);break
 case 7:path('M53 222L94 208L114 256H39Z',clothDark);path('M203 222L162 208L142 256H217Z',clothDark);rect(63,234,31,20,4,clothLight,ink);rect(162,234,31,20,4,clothLight,ink);break
 case 8:path('M57 219L90 208L104 231L67 256H39Z','#d84461');path('M199 219L166 208L152 231L189 256H217Z','#d84461');star(128,241,13,'#ffd66b',ink);break
 case 9:path('M65 216L98 207L108 237H148L158 207L191 216L203 256H53Z','#e8f0f6');rect(109,230,38,19,5,shirt,ink);ell(118,239,3,3,'#5ee4c8');ell(137,239,3,3,'#ffb866');break
 case 10:path('M95 208L156 248L150 256H122L82 215Z',clothLight);line('M128 248L164 209',clothDark,5);break
 case 11:line('M58 224L94 213M162 213L198 224','#fff',6);line('M109 204Q128 221 147 204','#fff',4);star(128,239,10,'#fff');break
 }
 // Graphic cel shadows and fabric folds, behind the character's face.
 path('M40 256L48 236L75 220L67 240L80 256Z',clothDark,null)
 path('M216 256L206 233L181 218L190 242L174 256Z',clothDark,null)
 line('M66 227L58 242L63 253M190 227L198 242L193 253',clothLight,1.5)
 // Ears and five face shapes.
 if(turned){
  path('M88 112Q64 97 61 119Q62 140 86 149Z',skin);path('M76 113Q65 112 70 126L82 137',shade,null);line('M69 117Q81 115 78 132',mix(skin,-.37),1.5)
 }else{
 path('M75 114Q56 107 60 127Q62 141 75 145Z',skin);path('M181 114Q200 107 196 127Q194 141 181 145Z',shade);line('M65 118Q76 117 68 136M191 118Q180 120 188 136',mix(skin,-.35),1.5)
 }
 const frontFaces=[
 'M68 101C65 65 89 48 128 48C167 48 191 65 188 101L185 143Q182 171 164 185L140 200Q128 206 116 200L92 185Q74 171 71 143Z',
 'M72 99C73 64 95 46 128 46C161 46 183 64 184 99L181 145L169 170L141 194Q128 205 115 194L87 170L75 145Z',
 'M69 95Q71 49 128 49Q185 49 187 95L185 149L173 175L141 198H115L83 175L71 149Z',
 'M67 101Q62 48 128 46Q194 48 189 101L179 150Q174 170 160 184L131 203Q128 205 125 203L96 184Q82 170 77 150Z',
 'M83 65Q128 37 173 65L193 111L181 151L164 178L128 203L92 178L75 151L63 111Z'
 ]
 const angledFaces=[
 'M78 100C72 65 100 46 139 50Q184 52 190 91L193 111L187 137Q185 164 171 183L154 199Q145 205 130 198L103 181Q84 165 80 140Z',
 'M78 98C77 61 102 45 140 48Q180 51 187 86L192 111L186 141L176 165L153 195Q146 203 137 198L108 182L91 161L80 137Z',
 'M77 94Q77 50 139 48Q181 49 190 90L194 116L187 151L179 176L153 198L130 196L99 177L82 150Z',
 'M76 100Q72 48 137 47Q182 49 191 98L192 119L185 146Q181 169 164 189L148 202L141 200L109 181Q88 165 80 140Z',
 'M93 65Q135 36 174 61L191 98L196 116L187 151L173 177L149 202L112 185L90 162L77 121Z'
 ]
 const faces=turned?angledFaces:frontFaces
 path(faces[a.face],skin)
 c.save();c.clip(new Path2D(faces[a.face]))
 path(turned?'M74 50L114 42L98 85L90 118L104 153L127 178L151 202L118 206L75 171L59 121Z':'M149 42L203 53L205 172L174 198L128 206L142 187L168 161L177 132L171 100L152 88Z',shade,null)
 path(turned?'M76 74L102 48L179 53L193 87L177 99L154 81L125 91L88 111Z':'M62 70L92 49L170 50L192 76L178 101L145 80L112 86L79 107Z',shade,null)
 path('M80 107L84 94L104 86L90 105Z',mix(skin,.34),null)
 c.restore();line(turned?'M101 156l8 3M172 155l7 -4':'M88 158l8 4M160 162l8 -4',mix(skin,-.26),.9)
 // Hair silhouettes and distinctive detailing.
 const tops=[
 'M73 104L68 88Q62 54 92 45Q128 30 164 45Q194 54 188 88L183 104L177 81Q128 65 79 81Z',
 'M66 111L62 77Q55 50 84 36Q106 23 130 34Q156 25 175 43L185 37L186 50Q206 70 186 112L175 97L173 74L162 86L145 63L135 87L122 70L94 96L98 77L76 103L75 121Z',
 'M70 112L59 69L66 48L89 35L82 24L111 30L131 22L156 31L181 19L177 37L197 41L190 61L186 111L176 96L174 73L151 71L139 57L121 86L126 58L83 92L78 121Z',
 'M68 114L56 84L61 69L47 54L78 58L66 32L99 46L113 15L131 40L155 13L156 38L186 24L179 48L205 42L191 72L196 90L184 114L174 82L157 69L145 94L130 70L106 96L110 71L80 95L76 119Z',
 'M67 104Q53 83 70 65Q58 39 91 38Q112 19 134 36Q161 21 179 42Q201 45 191 69Q204 86 186 105Q171 84 153 87Q136 64 117 82Q91 66 78 90Z',
 'M62 108Q48 86 64 69Q44 46 78 39Q79 16 110 27Q134 9 151 27Q182 15 192 42Q216 53 193 73Q208 92 188 108L173 86Q128 60 83 86Z',
 'M65 118Q49 65 73 42Q100 22 128 29Q167 21 190 56L194 155L177 161L174 115L170 87L156 96L140 76L129 95L113 79L96 94L82 81L77 156L64 164Z',
 'M64 114Q45 65 72 42Q96 18 130 33Q165 17 191 54Q203 76 190 105L194 157L182 149L175 175L168 146L174 105L158 84L146 60L137 74L115 102L119 81L86 111L80 95L77 167L63 156Z',
 'M63 115Q49 63 75 36Q128 13 181 36Q202 60 192 115L187 185L178 170L170 185L175 99L160 78L150 101L129 75L110 97L95 79L81 100L81 185L70 167L63 179Z',
 'M64 112Q49 62 80 38Q128 18 176 38Q207 62 192 112L177 101L165 81L145 98L128 66L113 91L95 79L81 105Z',
 'M69 110Q53 66 78 48Q128 22 178 48Q203 66 188 110L173 96L168 78L144 86L128 65L112 87L88 78L82 96Z',
 'M68 108Q56 62 82 42Q128 23 174 42Q201 62 188 108L177 89Q128 70 79 89Z',
 'M70 114L65 76L100 60L101 43L111 22L126 33L142 12L145 37L164 28L161 49L190 76L186 114L174 94L162 79L141 70L129 95L111 74L90 89L80 113Z',
 'M64 116Q47 63 77 41Q128 18 179 41Q209 63 192 116L181 104L174 76L164 101L148 86L136 108L122 90L109 105L99 84L79 105L75 121Z',
 'M68 112Q52 62 80 42Q128 19 176 42Q204 62 188 112L176 99L163 78L143 96L128 65L113 95L94 77L80 99Z',
 'M70 111L67 77Q77 43 103 38L96 27L126 32L145 20L153 33L180 37L192 53L186 84L171 76L157 88L140 68L117 86L122 61L89 82L78 111Z',
 'M67 107Q52 55 90 38Q128 24 166 38Q204 55 189 107Q163 72 128 81Q94 72 67 107Z',
 null,
 'M67 106Q53 61 79 45Q128 21 177 45Q203 61 189 106L178 91Q128 70 78 91Z',
 'M67 105Q52 67 77 41Q128 18 179 41Q204 67 189 105L176 89Q128 70 80 89Z',
 'M70 103Q62 65 86 45Q128 27 170 45Q194 65 186 103L176 91Q128 71 80 91Z',
 'M68 108Q57 57 84 42Q128 24 172 42Q199 57 188 108L177 89Q128 69 79 89Z',
 'M67 107Q53 60 80 40Q128 22 176 40Q203 60 189 107L176 91Q128 72 80 91Z',
 'M70 105Q63 66 88 53Q128 25 168 53Q193 66 186 105L175 88Q128 64 81 88Z',
 'M69 105Q60 67 85 50Q128 27 171 50Q196 67 187 105L176 88Q128 66 80 88Z',
 'M64 111Q49 64 80 41Q128 18 176 41Q207 63 192 111L185 157L175 96L163 100L149 92L135 106L122 94L111 101L101 91L84 99L77 158Z',
 'M70 105Q59 61 83 49Q128 28 173 49Q197 61 186 105L175 91Q128 73 81 91Z'
 ]
 c.save();headFrame()
 if(!covered&&a.hair!==17){path(tops[a.hair],hair)
 if([0,1,2,3,6,7,8,9,10,12,13,14,15,25].includes(a.hair)){
 c.save();c.clip(new Path2D(tops[a.hair]))
 // Ribbon-like cel highlights and strand lines, rather than a flat glossy cap.
 path('M58 59Q98 20 164 31L193 43L164 42L128 48L145 42L109 52L122 44L80 69Z',shine,null)
 path('M147 35Q189 39 199 72L186 117L172 102L180 72L160 58L147 54L166 52Z',dark,null)
 path('M63 71L89 55L74 85L94 69L79 106L64 114Z',dark,null)
 for(const d of ['M82 55Q108 36 134 36','M105 67L123 51','M153 44Q177 51 184 66','M162 65L169 82','M88 73Q105 49 118 45','M132 48L141 59','M172 55Q179 63 181 72'])line(d,mix(hair,-.48),1.15)
 if([2,3,12,15].includes(a.hair)){for(const d of ['M88 58L69 42','M119 51L115 25','M139 53L151 30','M163 62L183 43'])line(d,shine,1.5)}
 if([6,7,8,25].includes(a.hair)){path('M67 90L74 119L68 175L59 150Z',dark,null);path('M185 84L189 124L184 180L177 172Z',shine,null)}
 c.restore()
 }
 if([4,5,18,19,20,21,22,23,24,26].includes(a.hair)){c.save();c.clip(new Path2D(tops[a.hair]));path('M54 58Q104 21 163 35L177 46Q110 37 66 79Z',shine,null);path('M179 51Q203 75 191 113L172 101Q184 76 179 51Z',dark,null);c.restore()}
 if(a.hair===11||a.hair===16){for(const x of [66,79,177,190]){line('M'+x+' 86Q'+(x-9)+' 123 '+x+' 165',dark,10);line('M'+x+' 89Q'+(x-7)+' 123 '+x+' 164',hair,6);for(let y=102;y<=161;y+=12)line('M'+(x-3)+' '+y+'l6 4',shine,2)}}
 if([18,26].includes(a.hair)){c.save();c.clip(new Path2D(tops[a.hair]));for(let y=38;y<106;y+=10)for(let x=60;x<196;x+=11){const xx=x+(y%20?5:0),v=(x*7+y*3)%5;ell(xx,y,5.5,5.1,v===1?mix(hair,.09):hair,dark,1);line('M'+(xx-3)+' '+(y+1)+'q-1 -5 4 -4q4 1 2 4',shine,.9+(v===0?.5:0))};c.restore()}
 if(a.hair===19){c.save();c.clip(new Path2D(tops[a.hair]));for(let y=43;y<101;y+=17)for(let x=65;x<196;x+=15){line('M'+x+' '+y+'q8 -8 10 1t-7 12',dark,5);line('M'+x+' '+y+'q8 -8 10 1t-7 12',shine,1.5)}c.restore()}
 if(a.hair===20){c.save();c.clip(new Path2D(tops[a.hair]));for(let i=0;i<9;i++){let x=76+i*13;line('M128 32Q'+x+' 50 '+x+' 100',shade,3);line('M128 32Q'+(x+4)+' 50 '+(x+4)+' 100',shine,2)}c.restore()}
 if([21,22].includes(a.hair))for(const x of [63,75,84,172,181,193]){let end=201+(x%3)*7;line('M'+x+' 80Q'+(x-6)+' 141 '+x+' '+end,dark,a.hair===21?9:12);line('M'+x+' 80Q'+(x-6)+' 141 '+x+' '+end,hair,a.hair===21?6:8);for(let y=91;y<end-4;y+=a.hair===21?9:18)line('M'+(x-5)+' '+y+'l5 4',shine,2)}
 if([23,24].includes(a.hair)){for(let i=0;i<7;i++)line('M'+(79+i*16)+' 82Q128 41 128 44',shine,2);if(a.hair===24){ell(82,62,9,5,shirt,ink,2);ell(174,62,9,5,shirt,ink,2)}}
 if(a.hair===25)for(let x=83;x<177;x+=15)line('M'+(x+8)+' 47Q'+x+' 62 '+x+' 79',shine,2)
 if(a.hair===9){ell(55,103,8,5,'#f2d05c',ink,2);ell(201,103,8,5,'#f2d05c',ink,2)}
 }
 c.restore()
 }
 if(illustrated){const [x,y,sx,sy]=avatarArtStyles[a.artTemplate].face;c.save();c.translate(x,y);c.scale(sx,sy);c.translate(-118,-124)}
 // Manga eyes: each silhouette has a distinct lid shape, with clipped layered irises.
 const eyeStyles=[
 ['M-20 1Q-14 -15 0 -15Q14 -15 20 -2Q10 13 -1 13Q-13 12 -20 1Z','M-20 1Q-14 -15 0 -15Q14 -15 20 -2',10,13],
 null,
 ['M-21 1C-20 -21 18 -23 21 -1Q18 17 0 17Q-16 17 -21 1Z','M-21 1C-20 -21 18 -23 21 -1',11.5,16],
 ['M-21 2Q-3 -11 21 -4Q9 11 -3 10Q-14 10 -21 2Z','M-21 2Q-3 -11 21 -4',10,12],
 ['M-21 -3Q0 -2 21 -6Q12 9 -2 9Q-14 8 -21 -3Z','M-21 -3Q0 -2 21 -6',9,11],
 ['M-20 1Q-14 -15 0 -15Q14 -15 20 -2Q10 13 -1 13Q-13 12 -20 1Z','M-20 1Q-14 -15 0 -15Q14 -15 20 -2',10,13],
 ['M-21 -5L5 -6L21 -11Q15 9 -1 9Q-13 9 -21 -5Z','M-21 -5L5 -6L21 -11',9,11],
 ['M-21 1Q-2 -8 21 -2Q7 7 -3 7Q-13 7 -21 1Z','M-21 1Q-2 -8 21 -2',8.5,10],
 ['M-20 2Q-8 -8 21 -3Q8 9 -3 9Q-13 8 -20 2Z','M-20 2Q-8 -8 21 -3',8.5,11],
 ['M-20 0Q-3 -13 20 -2Q9 11 -1 11Q-14 10 -20 0Z','M-20 0Q-3 -13 20 -2',9.5,12],
 ['M-21 4Q-4 -10 21 -9Q10 8 -2 12Q-15 11 -21 4Z','M-21 4Q-4 -10 21 -9',10,13],
 ['M-21 -5Q-2 -13 20 4Q11 15 -2 10Q-15 7 -21 -5Z','M-21 -5Q-2 -13 20 4',10,13],
 ['M-20 -1Q-5 -15 20 -4Q11 10 -1 12Q-13 10 -20 -1Z','M-20 -1Q-5 -15 20 -4',9.5,12],
 ['M-17 0C-19 -19 18 -20 19 0C17 17 -17 17 -17 0Z','M-17 0C-19 -19 18 -20 19 0',10.5,15]
 ]
 for(const x of [100,156]){
  c.save();c.translate(turned?(x===100?118:169):x,turned&&x===156?119:124);c.scale((x===100?-1:1)*(turned?(x===100?1:.66):1),turned&&x===156?.88:1)
  const browShapes=[
   'M-17 -25Q-3 -30 15 -22L18 -20Q-3 -26 -17 -23Z',
   'M-17 -25L16 -25L18 -22L-17 -22Z',
   'M-17 -23Q-2 -36 17 -23L16 -20Q-2 -31 -17 -21Z',
   'M-17 -26Q-3 -32 18 -25L17 -20Q0 -27 -17 -21Z',
   'M-17 -27Q0 -37 16 -29L18 -26Q0 -32 -17 -24Z',
   'M-17 -21L17 -31L18 -27L-17 -17Z'
  ]
  path(browShapes[a.brows],dark,null)
  if(a.eyes===1||(a.eyes===5&&x===156)){line('M-18 3Q-1 -18 18 1',ink,3.4);line('M14 -2l5 -3',ink,1.9);c.restore();continue}
  const [shape,upper,rx,ry]=eyeStyles[a.eyes]
  path(shape,'#fff9f5',ink,1.35)
  c.save();c.clip(new Path2D(shape))
  path('M-24 -18H24V-3Q0 0 -24 -4Z','#dedde8',null)
  const eyeGrad=c.createLinearGradient(0,-ry,0,ry);eyeGrad.addColorStop(0,mix(iris,-.60));eyeGrad.addColorStop(.47,iris);eyeGrad.addColorStop(1,mix(iris,.48))
  c.save();if(turned)c.translate(x===100?-3.5:3,0)
  ell(0,-1,rx,ry,eyeGrad,mix(iris,-.54),1.15)
  ell(0,-2,rx*.43,ry*.65,ink)
  path('M-7 5Q0 12 7 5Q3 13 -3 12Z',mix(iris,.54),null)
  ell(-3.8,-7.5,3.5,4.4,'#fff');ell(4,4,1.6,2,'#fff')
  c.restore();c.restore()
  line(upper,ink,[2,13].includes(a.eyes)?3.4:3)
  path('M15 -5L23 -9L20 -2Z',ink,null)
  if(a.eyes!==8)line('M-15 -17Q0 -22 15 -17',mix(skin,-.32),1)
  if([9,12].includes(a.eyes))line('M-18 -12Q0 -19 18 -12',mix(skin,-.38),1.15)
  line('M4 13l8 -2',mix(skin,-.24),.95)
  c.restore()
 }
 const noses=[
 'M129 137L125 149L130 151','M130 133L123 149L132 152','M129 135Q126 147 121 149Q127 154 134 150','M125 149L130 148',
 'M123 139L116 149Q121 154 128 151Q135 154 140 149','M130 133L125 149L130 152','M128 136Q117 151 128 153Q139 152 134 147',
 'M132 131L123 146L127 151L134 151','M121 144Q118 151 128 151Q138 151 135 144','M119 142Q110 151 120 154L128 151L136 154Q146 151 137 142']
 if(turned){
  const turnNoses=['M147 132L155 146L150 150','M146 130L158 145L151 151','M147 134Q155 141 157 146Q155 151 149 151','M152 145L155 148','M145 135L157 146Q158 151 146 152','M148 130L155 146L152 150','M148 135Q160 142 159 148Q155 153 148 152','M145 126L161 145L152 151','M145 140Q157 143 156 149L148 152','M143 139Q161 144 161 150Q155 154 145 152']
  path('M147 133L158 146L151 151L145 150Z',shade,null);line(turnNoses[a.nose],mix(skin,-.47),1.5);line('M146 137l2 6',mix(skin,.45),1.2)
 }else{path('M130 137L134 150L128 152Z',shade,null);line(noses[a.nose],mix(skin,-.45),1.35);line('M125 143l3 -6',mix(skin,.45),1.3)}
 c.save();if(turned){c.translate(146,0);c.scale(.82,1);c.translate(-128,0)}
 // Cheeks and facial details.
 if(a.detail===1)for(const [x,y] of [[89,145],[97,149],[106,144],[150,144],[159,149],[168,145],[121,145],[135,145]])ell(x,y,1.8,1.8,mix(skin,-.42))
 if(a.detail===2||a.detail===5){c.save();c.globalAlpha=.6;ell(93,149,11,5,'#e87586');ell(163,149,11,5,'#e87586');c.restore();if(a.detail===5){line('M89 145l3 8M97 145l3 8M157 145l3 8M165 145l3 8','#c45676',2)}}
 if(a.detail===3){star(93,149,7,'#f7cb5b',ink);star(163,149,7,'#f4a7ce',ink)}
 if(a.detail===4)ell(156,162,2,2,ink)
 if(a.detail===6){rect(151,144,24,9,4,'#f3cf96',ink);line('M158 146V151M168 146V151','#ba824c',1.5)}
 if(illustrated&&a.beard){
  // Fit each facial-hair variant to the illustrated jaw, not the wider classic face.
  c.save();c.translate(128,168)
  const beardColor=mix(hair,-.12),beardLight=mix(hair,.23)
  if(a.beard===1){
   c.globalAlpha=.64
   for(const [x,y] of [[-28,7],[-24,10],[-20,14],[-16,17],[-11,19],[-6,20],[0,21],[6,20],[11,18],[16,15],[20,12],[24,8],[-18,9],[-13,13],[-8,14],[-2,15],[5,14],[12,12],[18,8],[-24,4],[-16,5],[22,4]])line('M'+x+' '+y+'l.6 1.5',beardColor,.95)
  }
  if(a.beard===2){path('M-9 8Q0 12 9 8L7 19Q2 22 -3 20L-8 17Z',beardColor,ink,.7);line('M-4 13l1 5M2 13v6',beardLight,.65)}
  if(a.beard===3||a.beard===5){
   const ends=a.beard===5?'Q22 -22 23 -15Q23 -6 14 -7':'Q19 -12 20 -9Q15 -6 9 -9'
   path('M0 -13Q-6 -19 -13 -14Q-20 -12 -21 -17Q-23 -6 -13 -7Q-6 -7 0 -10Q5 -7 9 -9'+ends+'Q5 -7 0 -13Z',beardColor,ink,.7)
   line('M-14 -12Q-6 -15 -2 -12M4 -12Q10 -14 15 -11',beardLight,.8)
  }
  if(a.beard===4){
   path('M-34 -13Q-28 4 -17 7Q-13 12 -8 9Q0 13 8 9Q15 6 22 -3L23 7Q17 20 4 25Q-9 23 -22 15Q-31 8 -34 -13Z',beardColor,ink,.8)
   for(const d of ['M-27 1Q-23 10 -16 14','M-13 12l5 8','M-3 15l3 7','M8 14l-1 7','M15 9l-3 7'])line(d,beardLight,.9)
  }
  c.restore()
 }else{
 if(a.beard===1)for(let x=96;x<=160;x+=7)ell(x,184-Math.abs(x-128)*.27,1.5,1.5,dark)
 if(a.beard===2)path('M117 175Q128 184 139 175L137 192L128 197L119 192Z',hair)
 if(a.beard===3||a.beard===5)path('M128 151Q112 140 102 154Q111 163 128 155Q145 163 154 154Q144 140 128 151Z',hair,ink,2)
 if(a.beard===4)path('M85 160Q103 186 116 172L128 175L140 172Q153 186 171 160Q166 192 128 203Q90 192 85 160Z',hair)
 }
 const mouths=['M114 165Q127 175 142 163','M109 162Q128 169 147 161Q142 178 128 180Q114 179 109 162Z','M109 160Q128 168 147 160Q144 183 128 185Q112 183 109 160Z','M116 171Q134 172 145 160','M128 158Q136 158 136 168Q136 177 128 177Q120 177 120 168Q120 158 128 158Z','M118 168Q128 172 138 166','M117 169L129 168L140 169','M111 162Q128 170 145 162Q140 180 128 181Q116 180 111 162Z','M106 159Q128 168 150 159Q146 181 128 185Q110 181 106 159Z']
 c.save()
 if(a.lipShape){const sx=[1,.77,1.28,1.12,1,.98,.99][a.lipShape],sy=[1,1,1,1.16,1.1,1,.75][a.lipShape];c.translate(128,166);c.scale(sx,sy);c.translate(-128,-166)
  if([3,4,5].includes(a.lipShape)){const top=a.lipShape===4?'M110 162Q118 153 128 158Q138 153 146 162':a.lipShape===5?'M110 162Q120 156 128 160Q136 156 146 162':'M110 162Q128 152 146 162';path(top+'Q128 '+([1,2,7,8].includes(a.mouth)?191:180)+' 110 162Z',mix(skin,-.23),null)}
 }
 const open=[1,2,4,7,8].includes(a.mouth);path(mouths[a.mouth],open?'#542835':null,ink,1.8)
 if([1,8].includes(a.mouth))path('M113 163Q128 169 143 162L140 170Q128 173 116 170Z','#fff',null)
 if([2,7].includes(a.mouth))ell(128,177,8,4.5,'#ee8d9d')
 if(!open)line('M123 177Q128 179 133 177',mix(skin,-.28),1)
 c.restore()
 c.restore()
 // Glasses and wearable accessories.
 if(a.glasses){const g=a.glasses;line(turned?'M141 124Q148 117 155 120M95 116L70 111M187 113L190 110':'M123 124Q128 119 133 124M77 115L69 113M179 115L187 113',ink,3)
 for(const x of [100,156]){c.save();if(turned){c.translate(x===100?118:169,x===100?125:120);c.scale(x===100?1:.68,x===100?1:.9);c.translate(-x,-125)}if(g===1||g===3||g===5||g===8)ell(x,125,g===3?24:23,g===3?17:21,g===8?'#34436b':null,ink,4);else if(g===2||g===4)rect(x-23,105,46,39,g===4?9:5,null,ink);else if(g===6)path('M'+(x-19)+' 121Q'+(x-20)+' 106 '+x+' 116Q'+(x+20)+' 106 '+(x+19)+' 121Q'+(x+16)+' 132 '+x+' 143Q'+(x-16)+' 132 '+(x-19)+' 121Z',null,'#d94477',4);else star(x,125,25,null,ink);c.restore()}
 }
 if(illustrated){c.restore();c.restore();return}
 c.save();if(a.hat!==11)headFrame()
 switch(a.hat){
 case 1:path('M66 79Q65 30 128 28Q191 30 190 79Z',hc);path('M68 77Q128 67 188 77L211 87Q145 99 68 86Z',hd);star(128,51,9,'#fff');break
 case 2:path('M65 75Q65 19 128 19Q191 19 191 75Z',hc);rect(64,68,128,21,9,hd,ink);ell(128,20,12,12,hl,ink);break
 case 3:path('M80 37H176L190 82H66Z',hc);path('M66 76L38 94Q128 111 218 94L190 76Z',hl);line('M73 67H183',hd,6);break
 case 4:path('M73 69L61 30L92 48L128 19L164 48L195 30L183 69Z','#ffd05c');rect(73,64,110,13,3,'#ffb840',ink);ell(128,49,8,9,'#7d63d7',ink,2);break
 case 5:path('M65 75Q128 46 191 75L187 85Q128 58 69 85Z',hc);break
 case 6:path('M78 76L119 8Q133 1 143 29L185 76Z','#6654b7');ell(128,81,88,13,'#7564cc',ink);star(127,47,13,'#ffe18a');break
 case 7:ell(125,56,68,29,hc,ink);line('M122 29l3 -11',ink,4);break
 case 8:line('M66 121V86Q66 29 128 29Q190 29 190 86V121',ink,10);rect(55,105,22,51,10,hc,ink);rect(179,105,22,51,10,hc,ink);break
 case 9:ell(128,114,82,96,null,'#e6eff9',12);line('M79 55Q98 36 132 38','#fff',5);break
 case 10:for(const [x,y] of [[77,72],[98,61],[127,56],[156,61],[180,72]]){for(let i=0;i<5;i++){const t=i*Math.PI*2/5;ell(x+7*Math.cos(t),y+7*Math.sin(t),5,5,i%2?'#f7b2d4':'#ffe275',ink,1)}ell(x,y,5,5,'#ec9b43')};break
 case 11:{const p=new Path2D('M58 96Q52 42 91 27Q128 10 165 27Q204 42 198 96L202 184L222 239Q128 267 34 239L54 184Z '+(turned?'M87 91Q90 64 138 62Q180 63 188 88L192 124Q188 164 166 183L149 198Q137 201 112 182Q89 164 86 139Z':'M80 91Q80 63 128 63Q176 63 176 91L179 143Q174 184 128 198Q82 184 77 143Z'));c.fillStyle=hc;c.fill(p,'evenodd');c.strokeStyle=ink;c.lineWidth=3;c.stroke(p);line('M64 91Q60 160 91 193Q120 225 191 229',hd,5);line('M191 96Q192 171 165 197Q128 219 65 226',hl,3);break}
 case 12:path('M63 87Q51 42 85 29Q128 7 171 29Q205 42 193 87L180 98Q128 78 76 98Z',hc);path('M64 61Q118 42 180 86L166 97Q110 62 64 78Z',hl);path('M192 61Q139 42 78 86L92 97Q146 62 192 78Z',hd);path('M115 81L128 66L141 81L128 94Z',hc);break
 case 13:ell(128,29,20,20,hc,ink);path('M68 92Q57 48 94 38Q128 25 162 38Q199 48 188 92L175 91Q128 70 81 91Z',hc);line('M77 65Q128 43 179 65',hl,4);line('M113 34Q128 42 143 34',hd,3);break
 case 14:path('M93 58Q105 34 128 34Q151 34 163 58Q128 69 93 58Z',hc);line('M128 36V60',hl,2);break
 case 15:path('M73 66L76 43Q128 23 180 43L183 66Q128 83 73 66Z',hc);for(let x=84;x<177;x+=12)line('M'+x+' 51l4 -5l4 5l-4 5Z',hl,2);line('M74 62Q128 76 182 62',hd,3);break
 case 16:path('M64 91Q52 43 90 32Q128 4 166 32Q204 43 192 91L178 95Q128 72 78 95Z',hc);path('M65 58Q104 29 172 75L181 93Q117 58 65 77Z',hl);path('M191 53Q150 31 84 78L78 95Q141 61 191 76Z',hd);ell(149,34,17,12,hc,ink);break
 }
 c.restore()
 switch(a.accessory){
 case 1:ell(turned?72:64,142,4,4,'#ffda68',ink,1.4);if(!turned)ell(192,142,4,4,'#ffda68',ink,1.4);break
 case 2:ell(turned?72:64,151,7,10,null,'#ffd15d',3);if(!turned)ell(192,151,7,10,null,'#ffd15d',3);break
 case 3:path('M95 196Q128 216 161 196L166 217Q130 239 90 217Z','#e65769');path('M143 216L169 255H151L128 224Z','#e65769');break
 case 4:path('M128 218L107 209V231L128 224L149 231V209Z','#ef9c42');ell(128,220,5,5,'#ffe085',ink);break
 case 5:line('M104 205Q128 239 152 205','#e4bd58',3);star(128,237,7,'#ffe186',ink);break
 case 6:path('M179 225L166 242H177L170 255L192 234H180Z','#ffda5c',ink,2);break
 case 7:star(180,239,10,'#ffce58',ink);break
 case 8:path('M170 64L188 51L195 65L185 76L169 67L152 80L145 64L157 54Z','#ee75a2',ink);ell(170,66,6,6,'#ffabc8',ink);break
 case 9:rect(182,114,15,29,8,ink);line('M190 140Q190 161 159 164',ink,4);ell(159,164,5,4,ink);break
 }
 c.restore()
}
const avatarTabs=[['Face',[['artTemplate','Head template'],['pose','Pose'],['skin','Skin tone'],['face','Face shape'],['eyes','Eyes'],['eyeColor','Eye colour'],['brows','Eyebrows'],['nose','Nose'],['lipShape','Lip shape'],['mouth','Expression'],['detail','Face details']]],['Hair',[['hair','Hairstyle'],['hairColor','Hair colour'],['beard','Facial hair']]],['Wardrobe',[['outfit','Outfit'],['outfitColor','Outfit colour']]],['Extras',[['glasses','Glasses'],['hat','Headwear'],['hatColor','Headwear colour'],['accessory','Accessories']]],['Background',[['bg','Background colour'],['pattern','Pattern']]]]
let avatarDraft=null,avatarTab=0,avatarBusy=false,avatarNotice=''
function avatarCanvas(config,classes='',size=96){
 const safe=avatarValidate(config)
 return safe?'<canvas class="avatar-canvas '+classes+'" width="'+size+'" height="'+size+'" data-avatar="'+encodeURIComponent(JSON.stringify(safe))+'" aria-hidden="true"></canvas>':''
}
function avatarPaintAll(root=document){
 for(const el of root.querySelectorAll('canvas[data-avatar]')){try{avatarDraw(el,JSON.parse(decodeURIComponent(el.dataset.avatar)))}catch{}}
}
function openAvatar(){
 if(!live||live.admin)return
 if(!avatarDraft)avatarDraft={...(avatarValidate(live.avatar)||avatarDefault)}
 draw('avatar')
}
function avatarControls(){
 const illustrated=avatarDraft.artTemplate>0
 let fields=avatarTabs[avatarTab][1]
 if(illustrated){
  if(avatarTab===0)fields=fields.filter(([key])=>key!=='face')
  if(avatarTab===1)fields=[['artTemplate','Head template'],['artHairColor','Hair colour'],['beard','Facial hair']]
  if(avatarTab===2)fields=[['artOutfit','Illustrated outfit']]
  if(avatarTab===3)fields=[['glasses','Glasses']]
 }
 return fields.map(([key,label])=>{
  const colors=key==='artHairColor'?['#b6b0e1',...avatarColors.hairColor]:avatarColors[key],tiles=avatarOptions[key].map((name,i)=>{
   if(illustrated&&key==='pose'&&i===0)return ''
   const active=avatarDraft[key]===i
   return '<button type="button" class="avatar-option'+(active?' active':'')+(colors?' avatar-swatch':'')+'" data-option="'+key+'-'+i+'" aria-pressed="'+active+'" aria-label="'+escapeStop(label+': '+name)+'" onclick="avatarChoose(\''+key+'\','+i+')">'+(colors?'<span class=avatar-color style="background:'+(key==='hatColor'&&i===0?avatarColors.outfitColor[avatarDraft.outfitColor]:colors[i])+'"></span>':avatarCanvas({...avatarDraft,[key]:i},'avatar-mini',88))+'<span>'+escapeStop(name)+'</span></button>'
  }).join('')
  return '<section class=avatar-option-section><h3>'+label+'</h3><div class="'+(colors?'avatar-swatches':'avatar-options')+'">'+tiles+'</div></section>'
 }).join('')
}
function avatarEditor(){
 if(!avatarDraft)avatarDraft={...(avatarValidate(live.avatar)||avatarDefault)}
 return '<div class=avatar-studio><section class=avatar-preview-card><div class=avatar-preview-art><canvas id=avatar-preview width=512 height=512 role=img aria-label="Your avatar preview"></canvas></div><h2>'+escapeStop(live.name.split(' ')[0])+'’s avatar</h2><div class=avatar-preview-actions><button type=button class=blue onclick="saveAvatar()" '+(avatarBusy?'disabled':'')+'>Save avatar</button><button type=button onclick="randomAvatar()" '+(avatarBusy?'disabled':'')+'>🎲 Randomise</button><button type=button onclick="resetAvatar()" '+(avatarBusy?'disabled':'')+'>Reset</button></div><p id=avatar-status role=status>'+escapeStop(avatarNotice||'Choose your look, then save it!')+'</p></section><section class=avatar-customise><div class=avatar-tabs role=group aria-label="Avatar categories">'+avatarTabs.map(([label],i)=>'<button type=button aria-pressed="'+(avatarTab===i)+'" class="'+(avatarTab===i?'active':'')+'" onclick="selectAvatarTab('+i+')">'+label+'</button>').join('')+'</div><div id=avatar-options-panel>'+avatarControls()+'</div></section></div>'
}
function avatarRefresh(focus){
 const panel=document.getElementById('avatar-options-panel'),preview=document.getElementById('avatar-preview')
 if(preview)avatarDraw(preview,avatarDraft)
 if(panel){panel.innerHTML=avatarControls();avatarPaintAll(panel);if(focus)panel.querySelector('[data-option="'+focus+'"]')?.focus({preventScroll:true})}
}
function selectAvatarTab(i){avatarTab=i;document.querySelectorAll('.avatar-tabs button').forEach((b,n)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-pressed',n===i)});avatarRefresh()}
function avatarChoose(key,i){if(avatarBusy||!Object.hasOwn(avatarOptions,key)||!Number.isInteger(i)||i<0||i>=avatarOptions[key].length)return;avatarDraft[key]=i;if(key==='artTemplate'&&i&&avatarDraft.pose===0)avatarDraft.pose=2;avatarNotice='';avatarRefresh(key+'-'+i);const status=document.getElementById('avatar-status');if(status)status.textContent='Unsaved changes'}
function randomAvatar(){if(avatarBusy)return;const illustrated=avatarDraft.artTemplate>0;avatarDraft=Object.fromEntries(Object.entries(avatarOptions).map(([k,v])=>[k,Math.floor(Math.random()*v.length)]));avatarDraft.artTemplate=illustrated?1+Math.floor(Math.random()*(avatarOptions.artTemplate.length-1)):0;if(illustrated&&avatarDraft.pose===0)avatarDraft.pose=2;for(const k of ['beard','hat','glasses','detail','accessory'])if(Math.random()<.5)avatarDraft[k]=0;avatarNotice='Unsaved changes';avatarRefresh();document.getElementById('avatar-status').textContent=avatarNotice}
function resetAvatar(){if(avatarBusy)return;avatarDraft={...(avatarValidate(live.avatar)||avatarDefault)};avatarNotice='Restored last saved look';avatarRefresh();document.getElementById('avatar-status').textContent=avatarNotice}
async function saveAvatar(){
 if(avatarBusy)return
 avatarBusy=true;avatarNotice='Saving…';draw('avatar')
 try{const result=await request('avatar',{config:avatarDraft});live.avatar=result.avatar;avatarDraft={...result.avatar};avatarNotice='Avatar saved! ✨'}
 catch(e){avatarNotice=e.message}
 finally{avatarBusy=false;if(mode==='avatar')draw('avatar')}
}
