// Original, layered cartoon portrait. Nothing is uploaded or fetched from outside the app.
function avatarDraw(canvas,config){
 const a=avatarValidate(config)||avatarDefault,c=canvas.getContext('2d');if(!c)return
 c.setTransform(canvas.width/256,0,0,canvas.height/256,0,0);c.clearRect(0,0,256,256)
 const ink='#26344b',skin=avatarColors.skin[a.skin],hair=avatarColors.hairColor[a.hairColor],iris=avatarColors.eyeColor[a.eyeColor],shirt=avatarColors.outfitColor[a.outfitColor],bg=avatarColors.bg[a.bg]
 const mix=(hex,amt)=>{const n=parseInt(hex.slice(1),16);return '#'+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(v+(amt>0?255-v:v)*amt).toString(16).padStart(2,'0')).join('')}
 const shade=mix(skin,-.14),shine=mix(hair,.26),dark=mix(hair,-.29),clothDark=mix(shirt,-.26),clothLight=mix(shirt,.34)
 function path(d,fill,stroke=ink,w=3){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
 function ell(x,y,rx,ry,fill,stroke=null,w=3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
 function line(d,col=ink,w=3){path(d,null,col,w)}
 function star(x,y,r,fill,stroke=null){let d='';for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.44:r;d+=(i?'L':'M')+(x+Math.cos(t)*rr)+' '+(y+Math.sin(t)*rr)}path(d+'Z',fill,stroke,2)}
 function rect(x,y,w,h,r,f,s=null){c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=3;c.stroke()}}
 const grad=c.createLinearGradient(20,0,230,256);grad.addColorStop(0,mix(bg,.3));grad.addColorStop(1,bg);c.fillStyle=grad;c.fillRect(0,0,256,256)
 c.save();c.globalAlpha=.25
 if(a.pattern===1){ell(128,119,99,99,'#ffffff');ell(128,119,89,89,null,'#ffffff',3)}
 if(a.pattern===2)for(const [x,y,r] of [[30,33,11],[217,45,9],[35,174,7],[226,178,12],[197,19,5],[28,114,5]])star(x,y,r,'#fff')
 if(a.pattern===3)for(let y=12;y<256;y+=25)for(let x=12;x<256;x+=25)ell(x,y,3,3,'#fff')
 if(a.pattern===4)for(let x=-256;x<300;x+=38)line('M'+x+' 0 l256 256','#fff',9)
 if(a.pattern===5)for(let i=0;i<12;i++){const t=i*Math.PI/6;path('M128 124 L'+(128+280*Math.cos(t))+' '+(124+280*Math.sin(t))+' L'+(128+280*Math.cos(t+.22))+' '+(124+280*Math.sin(t+.22))+'Z','#fff',null)}
 if(a.pattern===6)for(const [x,y] of [[22,44],[220,82],[35,168],[215,201]]){ell(x,y,30,12,'#fff');ell(x-6,y-9,15,16,'#fff')}
 if(a.pattern===7)for(let i=0;i<24;i++){let x=(i*67+20)%253,y=(i*43+13)%240;line('M'+x+' '+y+' l5 -8',i%2?'#fff':ink,3)}
 c.restore()
 // Hair behind head and shoulders.
 const covered=[11,12,13,16].includes(a.hat),hc=a.hatColor?avatarColors.hatColor[a.hatColor]:shirt,hd=mix(hc,-.24),hl=mix(hc,.28)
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
 // Neck and layered clothing.
 path('M109 175L109 199Q77 203 54 219Q43 232 39 256H217Q212 233 202 219Q179 203 147 199V175Z',shirt)
 path('M109 176V200Q128 220 147 200V176Z',skin);path('M110 180Q131 192 146 181V195Q127 205 110 195Z',shade,null)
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
 // Ears and five face shapes.
 ell(69,128,13,19,skin,ink);ell(187,128,13,19,skin,ink);line('M65 122Q73 122 72 135',shade,3);line('M191 122Q183 122 184 135',shade,3)
 const faces=['M68 104Q65 59 128 58Q191 59 188 104L186 145Q182 191 128 199Q74 191 70 145Z','M73 101Q74 55 128 54Q182 55 183 101L183 144Q179 184 128 202Q77 184 73 144Z','M70 95Q70 58 128 58Q186 58 186 95V150Q183 196 128 198Q73 196 70 150Z','M67 102Q64 55 128 54Q192 55 189 102L179 151Q170 181 128 202Q86 181 77 151Z','M83 66Q128 42 173 66L193 115L180 159L128 201L76 159L63 115Z']
 path(faces[a.face],skin)
 c.save();c.clip(new Path2D(faces[a.face]));c.globalAlpha=.13;ell(171,137,24,70,shade);c.restore()
 // Hair silhouettes and distinctive detailing.
 const tops=[
 'M72 105Q62 57 95 48Q128 34 161 48Q194 57 184 105L177 83Q128 64 79 83Z',
 'M69 105Q59 57 94 42Q138 24 174 48Q195 65 185 108L171 92L157 65Q115 89 75 84Z',
 'M71 104Q64 63 84 48Q102 26 142 40Q175 13 181 53Q189 67 185 105L173 83Q129 58 78 88Z',
 'M67 106L59 66L80 68L75 42L101 54L119 23L139 53L168 28L171 54L196 48L185 106L170 81L137 72L104 83L78 91Z',
 'M67 104Q53 83 70 65Q58 39 91 38Q112 19 134 36Q161 21 179 42Q201 45 191 69Q204 86 186 105Q171 84 153 87Q136 64 117 82Q91 66 78 90Z',
 'M62 108Q48 86 64 69Q44 46 78 39Q79 16 110 27Q134 9 151 27Q182 15 192 42Q216 53 193 73Q208 92 188 108L173 86Q128 60 83 86Z',
 'M65 110Q49 65 74 43Q97 26 128 31Q172 27 191 65L191 150L179 143L173 91Q126 75 82 89L76 153L64 151Z',
 'M65 111Q46 65 74 41Q106 18 141 34Q177 25 195 60L189 157L174 145L174 89Q159 82 147 65Q121 94 80 89L72 154L60 155Z',
 'M64 111Q51 61 81 40Q128 13 176 40Q200 61 192 111L187 178L174 165L175 88Q128 72 81 88L80 165L67 178Z',
 'M65 108Q54 53 98 39Q128 30 160 39Q202 53 191 108L176 93Q155 82 128 67Q100 88 80 93Z',
 'M70 108Q56 70 79 51Q128 25 177 51Q201 70 186 108L173 88Q128 71 83 88Z',
 'M68 108Q56 62 82 42Q128 23 174 42Q201 62 188 108L177 89Q128 70 79 89Z',
 'M71 105L68 75L105 64L105 43L120 18L140 35L151 18L156 47L184 73L185 106L173 89L81 89Z',
 'M64 108Q51 62 80 42Q128 21 176 42Q204 62 192 108L177 94L155 105L139 89L124 103L104 87L81 105Z',
 'M68 105Q54 60 79 43Q128 23 177 43Q202 60 188 105L174 91Q150 80 128 65Q105 80 82 91Z',
 'M70 107L69 74Q83 39 115 40Q137 28 169 42Q196 60 184 85L170 79Q134 86 89 72L77 107Z',
 'M67 107Q52 55 90 38Q128 24 166 38Q204 55 189 107Q163 72 128 81Q94 72 67 107Z',
 null,
 'M67 106Q53 61 79 45Q128 21 177 45Q203 61 189 106L178 91Q128 70 78 91Z',
 'M67 105Q52 67 77 41Q128 18 179 41Q204 67 189 105L176 89Q128 70 80 89Z',
 'M70 103Q62 65 86 45Q128 27 170 45Q194 65 186 103L176 91Q128 71 80 91Z',
 'M68 108Q57 57 84 42Q128 24 172 42Q199 57 188 108L177 89Q128 69 79 89Z',
 'M67 107Q53 60 80 40Q128 22 176 40Q203 60 189 107L176 91Q128 72 80 91Z',
 'M70 105Q63 66 88 53Q128 25 168 53Q193 66 186 105L175 88Q128 64 81 88Z',
 'M69 105Q60 67 85 50Q128 27 171 50Q196 67 187 105L176 88Q128 66 80 88Z',
 'M64 106Q50 65 81 41Q128 20 175 41Q206 65 192 106L181 153L175 92L148 93L151 72L134 94L112 91L95 93L80 89L75 153Z',
 'M70 105Q59 61 83 49Q128 28 173 49Q197 61 186 105L175 91Q128 73 81 91Z'
 ]
 if(!covered&&a.hair!==17){path(tops[a.hair],hair)
 if([0,1,2,3,6,7,8,10,13,14,15].includes(a.hair))line('M87 65Q113 39 156 50',shine,5)
 if(a.hair===11||a.hair===16){for(const x of [66,79,177,190]){line('M'+x+' 86Q'+(x-9)+' 123 '+x+' 165',dark,10);line('M'+x+' 89Q'+(x-7)+' 123 '+x+' 164',hair,6);for(let y=102;y<=161;y+=12)line('M'+(x-3)+' '+y+'l6 4',shine,2)}}
 if([18,26].includes(a.hair)){c.save();c.clip(new Path2D(tops[a.hair]));for(let y=38;y<106;y+=10)for(let x=60;x<196;x+=11)ell(x+(y%20?5:0),y,5.1,5.1,hair,shine,1.6);c.restore()}
 if(a.hair===19){c.save();c.clip(new Path2D(tops[a.hair]));for(let y=43;y<101;y+=17)for(let x=65;x<196;x+=15){line('M'+x+' '+y+'q8 -8 10 1t-7 12',dark,5);line('M'+x+' '+y+'q8 -8 10 1t-7 12',shine,1.5)}c.restore()}
 if(a.hair===20){c.save();c.clip(new Path2D(tops[a.hair]));for(let i=0;i<9;i++){let x=76+i*13;line('M128 32Q'+x+' 50 '+x+' 100',shade,3);line('M128 32Q'+(x+4)+' 50 '+(x+4)+' 100',shine,2)}c.restore()}
 if([21,22].includes(a.hair))for(const x of [63,75,84,172,181,193]){let end=201+(x%3)*7;line('M'+x+' 80Q'+(x-6)+' 141 '+x+' '+end,dark,a.hair===21?9:12);line('M'+x+' 80Q'+(x-6)+' 141 '+x+' '+end,hair,a.hair===21?6:8);for(let y=91;y<end-4;y+=a.hair===21?9:18)line('M'+(x-5)+' '+y+'l5 4',shine,2)}
 if([23,24].includes(a.hair)){for(let i=0;i<7;i++)line('M'+(79+i*16)+' 82Q128 41 128 44',shine,2);if(a.hair===24){ell(82,62,9,5,shirt,ink,2);ell(174,62,9,5,shirt,ink,2)}}
 if(a.hair===25)for(let x=83;x<177;x+=15)line('M'+(x+8)+' 47Q'+x+' 62 '+x+' 79',shine,2)
 if(a.hair===9){ell(55,103,8,5,'#f2d05c',ink,2);ell(201,103,8,5,'#f2d05c',ink,2)}
 }
 // Brows, eyes and expression.
 for(const x of [102,154]){
  const browY=[106,106,102,104,100,105][a.brows],dx=x===102?1:-1
  const browEnd=a.brows===5?browY+dx*6:browY+1
  line('M'+(x-12)+' '+browY+'Q'+x+' '+(browY-(a.brows===2?10:4))+' '+(x+12)+' '+browEnd,dark,a.brows===3?6:4)
  const closed=a.eyes===1||(a.eyes===5&&x===154)
  if(closed){line('M'+(x-13)+' 127Q'+x+' 114 '+(x+13)+' 127',ink,4);continue}
  if(a.eyes>=7){
   const shapes=['M-15 0Q0 -11 15 0Q0 9 -15 0Z','M-15 1Q-4 -9 15 -2Q5 8 -15 1Z','M-15 0Q0 -13 15 0Q0 11 -15 0Z','M-15 3Q-3 -8 15 -5Q3 9 -15 3Z','M-15 -4Q3 -9 15 4Q0 12 -15 -4Z','M-14 0Q0 -16 14 0Q0 12 -14 0Z','M-14 0C-14 -15 14 -15 14 0C14 16 -14 16 -14 0Z']
   c.save();c.translate(x,125);if(x===102&&[8,10,11].includes(a.eyes))c.scale(-1,1)
   const shape=shapes[a.eyes-7];path(shape,'#fff',ink,2.6);c.save();c.clip(new Path2D(shape));ell(0,0,7,9,iris);ell(0,0,4,5,ink);ell(-2,-3,2.2,2.2,'#fff');c.restore()
   if(a.eyes===9)line('M-15 -5Q0 -9 15 -5',mix(skin,-.32),2)
   if(a.eyes===12)line('M-12 -10Q0 -16 12 -10',mix(skin,-.32),2)
   c.restore();continue
  }
  const ry=[11,9,15,8,6,11,10][a.eyes]
  ell(x,125,15,ry,'#fff',ink,2.6);ell(x+1,125,Math.min(8,ry),Math.min(9,ry),iris);ell(x+1,125,4,Math.min(5,ry),ink);ell(x-2,122,2.6,2.6,'#fff')
  if(a.eyes===4)line('M'+(x-14)+' 121H'+(x+14),ink,3)
  if(a.eyes===6)line('M'+(x-13)+' 116L'+(x+13)+' 121',ink,3)
 }
 const noses=['M125 135Q118 147 128 147Q136 147 133 142','M128 133L121 147Q128 151 135 146','M126 133Q126 141 120 145Q127 151 135 146','M124 143Q128 140 132 143','M120 136Q113 147 121 149Q128 145 135 149Q143 147 136 136','M129 132L124 145Q128 149 132 145','M124 135Q114 150 128 151Q142 150 132 139','M130 129Q121 135 123 147Q129 151 135 145','M119 142Q119 149 128 148Q137 149 137 142','M117 141Q109 150 121 151Q128 148 135 151Q147 150 139 141']
 line(noses[a.nose],mix(skin,-.35),3)
 // Cheeks and facial details.
 if(a.detail===1)for(const [x,y] of [[89,145],[97,149],[106,144],[150,144],[159,149],[168,145],[121,145],[135,145]])ell(x,y,1.8,1.8,mix(skin,-.42))
 if(a.detail===2||a.detail===5){c.save();c.globalAlpha=.6;ell(93,149,11,5,'#e87586');ell(163,149,11,5,'#e87586');c.restore();if(a.detail===5){line('M89 145l3 8M97 145l3 8M157 145l3 8M165 145l3 8','#c45676',2)}}
 if(a.detail===3){star(93,149,7,'#f7cb5b',ink);star(163,149,7,'#f4a7ce',ink)}
 if(a.detail===4)ell(156,162,2,2,ink)
 if(a.detail===6){rect(151,144,24,9,4,'#f3cf96',ink);line('M158 146V151M168 146V151','#ba824c',1.5)}
 if(a.beard===1)for(let x=96;x<=160;x+=7)ell(x,184-Math.abs(x-128)*.27,1.5,1.5,dark)
 if(a.beard===2)path('M117 175Q128 184 139 175L137 192L128 197L119 192Z',hair)
 if(a.beard===3||a.beard===5)path('M128 151Q112 140 102 154Q111 163 128 155Q145 163 154 154Q144 140 128 151Z',hair,ink,2)
 if(a.beard===4)path('M85 160Q103 186 116 172L128 175L140 172Q153 186 171 160Q166 192 128 203Q90 192 85 160Z',hair)
 const mouths=['M113 162Q128 177 143 162','M109 160Q128 166 147 160Q142 181 128 181Q114 181 109 160Z','M109 159Q128 169 147 159Q146 186 128 186Q110 186 109 159Z','M115 169Q137 173 145 157','M128 156Q137 156 137 166Q137 176 128 176Q119 176 119 166Q119 156 128 156Z','M118 165Q128 172 138 165','M116 167H140','M111 160Q128 170 145 160Q141 179 128 180Q115 179 111 160Z','M106 160Q128 169 150 160Q146 184 128 184Q110 184 106 160Z']
 c.save()
 if(a.lipShape){const sx=[1,.77,1.28,1.12,1,.98,.99][a.lipShape],sy=[1,1,1,1.16,1.1,1,.75][a.lipShape];c.translate(128,166);c.scale(sx,sy);c.translate(-128,-166)
  if([3,4,5].includes(a.lipShape)){const top=a.lipShape===4?'M110 162Q118 153 128 158Q138 153 146 162':a.lipShape===5?'M110 162Q120 156 128 160Q136 156 146 162':'M110 162Q128 152 146 162';path(top+'Q128 '+([1,2,7,8].includes(a.mouth)?191:180)+' 110 162Z',mix(skin,-.23),null)}
 }
 const open=[1,2,4,7,8].includes(a.mouth);path(mouths[a.mouth],open?'#572c39':null,ink,3)
 if([1,8].includes(a.mouth))path('M113 162Q128 169 143 162L140 170H116Z','#fff',null)
 if([2,7].includes(a.mouth))ell(128,177,8,5,'#f37e96')
 c.restore()
 // Glasses and wearable accessories.
 if(a.glasses){const g=a.glasses;line('M116 124Q128 117 140 124M85 119L69 113M171 119L187 113',ink,3)
 for(const x of [102,154]){if(g===1||g===3||g===5||g===8)ell(x,125,g===3?20:18,g===3?15:17,g===8?'#34436b':null,ink,4);else if(g===2||g===4)rect(x-19,111,38,28,g===4?9:5,null,ink);else if(g===6)path('M'+(x-19)+' 121Q'+(x-20)+' 106 '+x+' 116Q'+(x+20)+' 106 '+(x+19)+' 121Q'+(x+16)+' 132 '+x+' 143Q'+(x-16)+' 132 '+(x-19)+' 121Z',null,'#d94477',4);else star(x,125,21,null,ink)}
 }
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
 case 11:{const p=new Path2D('M58 96Q52 42 91 27Q128 10 165 27Q204 42 198 96L202 184L222 239Q128 267 34 239L54 184Z M80 91Q80 63 128 63Q176 63 176 91L179 143Q174 184 128 198Q82 184 77 143Z');c.fillStyle=hc;c.fill(p,'evenodd');c.strokeStyle=ink;c.lineWidth=3;c.stroke(p);line('M64 91Q60 160 91 193Q120 225 191 229',hd,5);line('M191 96Q192 171 165 197Q128 219 65 226',hl,3);break}
 case 12:path('M63 87Q51 42 85 29Q128 7 171 29Q205 42 193 87L180 98Q128 78 76 98Z',hc);path('M64 61Q118 42 180 86L166 97Q110 62 64 78Z',hl);path('M192 61Q139 42 78 86L92 97Q146 62 192 78Z',hd);path('M115 81L128 66L141 81L128 94Z',hc);break
 case 13:ell(128,29,20,20,hc,ink);path('M68 92Q57 48 94 38Q128 25 162 38Q199 48 188 92L175 91Q128 70 81 91Z',hc);line('M77 65Q128 43 179 65',hl,4);line('M113 34Q128 42 143 34',hd,3);break
 case 14:path('M93 58Q105 34 128 34Q151 34 163 58Q128 69 93 58Z',hc);line('M128 36V60',hl,2);break
 case 15:path('M73 66L76 43Q128 23 180 43L183 66Q128 83 73 66Z',hc);for(let x=84;x<177;x+=12)line('M'+x+' 51l4 -5l4 5l-4 5Z',hl,2);line('M74 62Q128 76 182 62',hd,3);break
 case 16:path('M64 91Q52 43 90 32Q128 4 166 32Q204 43 192 91L178 95Q128 72 78 95Z',hc);path('M65 58Q104 29 172 75L181 93Q117 58 65 77Z',hl);path('M191 53Q150 31 84 78L78 95Q141 61 191 76Z',hd);ell(149,34,17,12,hc,ink);break
 }
 switch(a.accessory){
 case 1:ell(64,142,4,4,'#ffda68',ink,1.4);ell(192,142,4,4,'#ffda68',ink,1.4);break
 case 2:ell(64,151,7,10,null,'#ffd15d',3);ell(192,151,7,10,null,'#ffd15d',3);break
 case 3:path('M95 196Q128 216 161 196L166 217Q130 239 90 217Z','#e65769');path('M143 216L169 255H151L128 224Z','#e65769');break
 case 4:path('M128 218L107 209V231L128 224L149 231V209Z','#ef9c42');ell(128,220,5,5,'#ffe085',ink);break
 case 5:line('M104 205Q128 239 152 205','#e4bd58',3);star(128,237,7,'#ffe186',ink);break
 case 6:path('M179 225L166 242H177L170 255L192 234H180Z','#ffda5c',ink,2);break
 case 7:star(180,239,10,'#ffce58',ink);break
 case 8:path('M170 64L188 51L195 65L185 76L169 67L152 80L145 64L157 54Z','#ee75a2',ink);ell(170,66,6,6,'#ffabc8',ink);break
 case 9:rect(182,114,15,29,8,ink);line('M190 140Q190 161 159 164',ink,4);ell(159,164,5,4,ink);break
 }
}
const avatarTabs=[['Face',[['skin','Skin tone'],['face','Face shape'],['eyes','Eyes'],['eyeColor','Eye colour'],['brows','Eyebrows'],['nose','Nose'],['lipShape','Lip shape'],['mouth','Expression'],['detail','Face details']]],['Hair',[['hair','Hairstyle'],['hairColor','Hair colour'],['beard','Facial hair']]],['Wardrobe',[['outfit','Outfit'],['outfitColor','Outfit colour']]],['Extras',[['glasses','Glasses'],['hat','Headwear'],['hatColor','Headwear colour'],['accessory','Accessories']]],['Background',[['bg','Background colour'],['pattern','Pattern']]]]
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
 return avatarTabs[avatarTab][1].map(([key,label])=>{
  const colors=avatarColors[key],tiles=avatarOptions[key].map((name,i)=>{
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
function avatarChoose(key,i){if(avatarBusy||!Object.hasOwn(avatarOptions,key)||!Number.isInteger(i)||i<0||i>=avatarOptions[key].length)return;avatarDraft[key]=i;avatarNotice='';avatarRefresh(key+'-'+i);const status=document.getElementById('avatar-status');if(status)status.textContent='Unsaved changes'}
function randomAvatar(){if(avatarBusy)return;avatarDraft=Object.fromEntries(Object.entries(avatarOptions).map(([k,v])=>[k,Math.floor(Math.random()*v.length)]));for(const k of ['beard','hat','glasses','detail','accessory'])if(Math.random()<.5)avatarDraft[k]=0;avatarNotice='Unsaved changes';avatarRefresh();document.getElementById('avatar-status').textContent=avatarNotice}
function resetAvatar(){if(avatarBusy)return;avatarDraft={...(avatarValidate(live.avatar)||avatarDefault)};avatarNotice='Restored last saved look';avatarRefresh();document.getElementById('avatar-status').textContent=avatarNotice}
async function saveAvatar(){
 if(avatarBusy)return
 avatarBusy=true;avatarNotice='Saving…';draw('avatar')
 try{const result=await request('avatar',{config:avatarDraft});live.avatar=result.avatar;avatarDraft={...result.avatar};avatarNotice='Avatar saved! ✨'}
 catch(e){avatarNotice=e.message}
 finally{avatarBusy=false;if(mode==='avatar')draw('avatar')}
}
