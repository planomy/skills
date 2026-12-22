import PDFDocument from 'pdfkit'
import {PNG} from 'pngjs'
import {readFileSync} from 'node:fs'
function repairCertificatePixels(src,W,H){
 const p=new Uint8ClampedArray(src),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},idx=(x,y)=>(y*W+x)*4,tri=(n,m)=>{n=((n%(2*m))+2*m)%(2*m);return n<=m?n:2*m-n};
 if(W!==1800||H!==1400)throw Error("Unexpected certificate artwork size");
 // Restore the name strip from the original neighbouring paper.
 for(let y=577;y<=660;y++)for(let x=89;x<=1696;x++){
  const i=idx(x,y),d=y-577,sa=idx(x,576-tri(d,30)),sb=idx(x,661+tri(660-y,19));
  const mix=Math.max(smooth(d/83),smooth((d-8)/21)*smooth((195-x)/105));
  const a=y===577?.9:y===660?.6:1;
  for(let k=0;k<3;k++)p[i+k]=src[i+k]*(1-a)+(src[sa+k]*(1-mix)+src[sb+k]*mix)*a;
 }
 // Restore both lower areas, preserving the original ribbon shadows and ornament.
 const base=[237.5,231.5,217.5];
 for(let y=1067;y<=1302;y++){
  const d=y-1067,ys=1066-tri(d,100),ay=y===1067?.1:y===1068?.4:y===1069?.8:y===1070?.97:y<=1298?1:y===1299?.8:y===1300?.45:y===1301?.18:.05;
  for(let x=89;x<=1696;x++){
   const left=x<=624,right=x>=1185;if(!left&&!right)continue;
   const dx=left?Math.max(0,623-x):Math.max(0,x-1186),ax=left?(x===624?.2:x===623?.78:1):(x===1185?.2:x===1186?.75:x===1187?.95:1);
   const i=idx(x,y),r=src[i],g=src[i+1],b=src[i+2];
   const neutral=clamp((19-(r-g))/8)*clamp((24-(g-b))/7)*clamp((g-b+2)/7)*clamp((r-150)/55);
   if(!neutral)continue;
   const sideX=left?625+Math.min(dx,75):1184-Math.min(dx,75);
   const sideMix=(1-smooth(dx/90))*smooth(d/30),mirror=right?smooth((x-1400)/65):0;
   const s1=idx(x,ys),s2=idx(W-1-x,ys),s3=idx(sideX,y),a=ay*ax*neutral;
   for(let k=0;k<3;k++){
    const top=src[s1+k]*(1-mirror)+src[s2+k]*mirror;
    const sample=top*(1-sideMix)+src[s3+k]*sideMix;
    p[i+k]=src[i+k]+(sample-base[k])*a;
   }
  }
 }
 return p;
}

const A4=[297*72/25.4,210*72/25.4]
const fonts='/usr/share/fonts/truetype/liberation2/'
let artwork
function background(){
 if(!artwork){
  const img=PNG.sync.read(readFileSync(new URL('./certificate-navy-gold-v1.png',import.meta.url)));
  img.data=Buffer.from(repairCertificatePixels(img.data,img.width,img.height));
  artwork=PNG.sync.write(img,{colorType:2,inputHasAlpha:true});
 }
 return artwork;
}
export function certificateDescription(c){
 return c.name==='Practice Champion'?'For answering '+c.detail.replace(/ answers$/,'')+' questions in this week’s writing practice.':c.name==='Precision Writer'?'For achieving '+c.detail+' in this week’s writing practice.':c.name==='Most Improved'?'For outstanding improvement: '+c.detail+'.':c.name==='Paragraph Master'?'For completing '+c.detail.replace(/ completed$/,'')+' in this week’s writing practice.':c.detail;
}
export function certificateFilename(c){
 return (c.preview?'PREVIEW-':'')+'Skills-Lab-'+c.name.replace(/[^a-zA-Z0-9]+/g,'-')+'-'+new Date(c.start*86400000).toISOString().slice(0,10)+'.pdf';
}
export function certificatePDF(c){
 return new Promise((resolve,reject)=>{
  const doc=new PDFDocument({size:A4,margin:0,compress:true,info:{Title:c.name+' Award',Author:'Mr C’s Skills Lab'}});
  const chunks=[];doc.on('data',b=>chunks.push(b));doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);
  try{
   const [W,H]=A4;
   for(const [key,file] of Object.entries({serif:'LiberationSerif-Regular.ttf',bold:'LiberationSerif-Bold.ttf',italic:'LiberationSerif-Italic.ttf',boldItalic:'LiberationSerif-BoldItalic.ttf',sans:'LiberationSans-Bold.ttf'}))doc.registerFont(key,fonts+file);
   doc.image(background(),0,0,{width:W,height:H});
   function slot(value,{cx=50,top,width,height,size,font='serif',color='#091b46',spacing=0}){
    value=String(value);
    const boxW=W*width/100,boxH=H*height/100;
    doc.font(font).fontSize(W*size/100);
    const opts={characterSpacing:spacing};
    const textW=doc.widthOfString(value,opts),textH=doc.currentLineHeight(true);
    doc.fontSize(W*size/100*Math.min(1,boxW*.96/Math.max(1,textW),boxH*.94/Math.max(1,textH)));
    const measured=doc.widthOfString(value,opts),lineH=doc.currentLineHeight(true);
    doc.fillColor(color).text(value,W*cx/100-measured/2,H*top/100+(boxH-lineH)/2,{lineBreak:false,characterSpacing:spacing});
   }
   slot('Mr C’s Skills Lab',{top:24,width:56,height:5,size:3.7,font:'bold'});
   slot('WRITING ACHIEVEMENT',{top:29.5,width:62,height:3,size:1.35,font:'sans',spacing:1.8});
   slot('Certificate of Achievement',{top:32.8,width:68,height:5.2,size:3.65});
   slot('Proudly presented to',{top:38,width:62,height:3.2,size:1.8});
   slot(c.student,{top:41.1,width:76,height:7.2,size:5.8,font:'boldItalic',color:'#0a225b'});
   slot((c.name+' Award').toUpperCase(),{top:50.5,width:51,height:11.2,size:3.35,font:'bold',color:'#fff9ed'});
   slot(certificateDescription(c),{top:65.4,width:77,height:3.6,size:1.9});
   if(c.preview)slot('TEST PREVIEW · NOT AN ISSUED AWARD',{top:69.1,width:65,height:1.8,size:1.05,font:'sans',color:'#785400'});
   slot('Mr C',{cx:22,top:78,width:25,height:5,size:3.3,font:'italic'});
   slot('Skills Lab Coach',{cx:22,top:83,width:25,height:3.5,size:1.5});
   slot(c.dates,{cx:73,top:77,width:23,height:4,size:1.7,font:'bold'});
   slot('Reporting period',{cx:73,top:81,width:23,height:3,size:1.35});
   doc.lineWidth(.55).strokeColor('#132957').moveTo(W*.095,H*.83).lineTo(W*.345,H*.83).stroke();
   doc.moveTo(W*.615,H*.81).lineTo(W*.845,H*.81).stroke();
   doc.end();
  }catch(e){reject(e);doc.destroy();}
 });
}
export async function certificateAttachments(r){
 const attachments=[];
 for(const a of r.awards){
  const c={...a,student:a.student||r.student,dates:a.dates||r.dates,start:r.start,preview:!!r.preview};
  attachments.push({filename:certificateFilename(c),content:(await certificatePDF(c)).toString('base64')});
 }
 return attachments;
}
