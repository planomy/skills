// Accept only bounded, still images from the admin's canvas uploader.
// Remove metadata and trailing data before an attachment reaches students.
// Student book covers use the stricter pixel re-encoder in studio.mjs.
import {PNG} from 'pngjs'
const MAX_BYTES=350000,MAX_SIDE=2400
const check=(ok,message='Choose a valid PNG, JPEG or WebP image under 350 KB.')=>{if(!ok)throw Object.assign(Error(message),{status:400})}
const dims=(w,h)=>check(Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=MAX_SIDE&&h<=MAX_SIDE,'Image dimensions must be at most 2400 by 2400 pixels.')
const pngSignature=Buffer.from([137,80,78,71,13,10,26,10])
function png(bytes){
 check(bytes.subarray(0,8).equals(pngSignature)&&bytes.length>=33&&bytes.readUInt32BE(8)===13&&bytes.toString('ascii',12,16)==='IHDR')
 dims(bytes.readUInt32BE(16),bytes.readUInt32BE(20))
 // Canvas produces non-interlaced images; the pixel decoder is otherwise less
 // predictable for interlaced compressed inputs.
 check(bytes[28]===0)
 const kept=[pngSignature];let i=8,ended=false
 const retain=new Set(['IHDR','PLTE','tRNS','gAMA','sRGB','IDAT','IEND'])
 while(i+12<=bytes.length){
  const n=bytes.readUInt32BE(i),kind=bytes.toString('ascii',i+4,i+8),end=i+12+n
  check(end<=bytes.length&&/^[A-Za-z]{4}$/.test(kind)&&(!ended))
  if(retain.has(kind))kept.push(bytes.subarray(i,end))
  else check((kind.charCodeAt(0)&32)!==0) // no unrecognised critical chunks
  i=end
  if(kind==='IEND'){check(n===0);ended=true;break}
 }
 check(ended&&i===bytes.length)
 const clean=Buffer.concat(kept)
 // Check CRC, pixel format and compressed stream after stripping ancillary data.
 try{PNG.sync.read(clean)}catch{check(false)}
 return clean
}
function jpeg(bytes){
 check(bytes.length>=4&&bytes[0]===255&&bytes[1]===216)
 const kept=[bytes.subarray(0,2)];let i=2,frame=false,scan=false,ended=false
 while(i<bytes.length){
  const start=i;check(bytes[i++]===255)
  while(i<bytes.length&&bytes[i]===255)i++
  check(i<bytes.length);const m=bytes[i++]
  if(m===217){check(frame&&scan);kept.push(bytes.subarray(start,i));ended=true;break}
  check(i+2<=bytes.length)
  const n=bytes.readUInt16BE(i),end=i+n
  check(n>=2&&end<=bytes.length)
  if(m===192||m===193||m===194){
   check(!frame&&n>=8&&bytes[i+2]===8)
   dims(bytes.readUInt16BE(i+5),bytes.readUInt16BE(i+3));frame=true
  }
  // APP0–APP15 and COM may contain thumbnails, EXIF, ICC, IPTC, XMP or comments.
  // Canvas encodes RGB pixels; none of those segments is needed for display.
  if(!(m>=224&&m<=239)&&m!==254){
   check([192,193,194,196,219,221,218].includes(m))
   kept.push(bytes.subarray(start,end))
  }
  i=end
  if(m===218){
   check(frame&&n>=6);scan=true;const entropy=i
   while(i<bytes.length){
    if(bytes[i]!==255){i++;continue}
    let marker=i+1;while(marker<bytes.length&&bytes[marker]===255)marker++
    check(marker<bytes.length)
    if(bytes[marker]===0||(bytes[marker]>=208&&bytes[marker]<=215)){i=marker+1;continue}
    break
   }
   kept.push(bytes.subarray(entropy,i))
  }
 }
 check(ended&&i===bytes.length)
 return Buffer.concat(kept)
}
function webp(bytes){
 check(bytes.length>=20&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'&&bytes.readUInt32LE(4)+8===bytes.length)
 const kept=[],u24=(b,i)=>b.readUIntLE(i,3)+1
 let i=12,canvas=null,frame=null,alpha=false
 while(i+8<=bytes.length){
  const kind=bytes.toString('ascii',i,i+4),n=bytes.readUInt32LE(i+4),end=i+8+n+(n%2),data=bytes.subarray(i+8,i+8+n)
  check(end<=bytes.length)
  if(kind==='VP8X'){
   check(i===12&&n===10&&!canvas&&!(data[0]&2))
   canvas=[u24(data,4),u24(data,7)];dims(...canvas)
   const chunk=Buffer.from(bytes.subarray(i,end));chunk[8]&=~(0x20|0x08|0x04) // clear ICC/EXIF/XMP flags
   kept.push(chunk)
  }else if(kind==='ALPH'){
   check(canvas&&!alpha&&!frame&&n>0);alpha=true;kept.push(bytes.subarray(i,end))
  }else if(kind==='VP8 '||kind==='VP8L'){
   check(!frame)
   if(kind==='VP8 '){check(n>=10&&!(data[0]&1)&&data.subarray(3,6).equals(Buffer.from([0x9d,1,0x2a])));frame=[data.readUInt16LE(6)&0x3fff,data.readUInt16LE(8)&0x3fff]}
   else {check(n>=5&&data[0]===0x2f);const bits=data.readUInt32LE(1);check((bits>>>29)===0);frame=[(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1]}
   dims(...frame);kept.push(bytes.subarray(i,end))
  }else check(!['ANIM','ANMF'].includes(kind),'Choose a still image, not an animation.')
  // All other chunks (including ICCP, EXIF, XMP and unknown metadata) are dropped.
  i=end
 }
 check(i===bytes.length&&frame&&(!canvas||canvas.every((v,j)=>v===frame[j])))
 const content=Buffer.concat([Buffer.from('WEBP'),...kept]),header=Buffer.alloc(8)
 header.write('RIFF');header.writeUInt32LE(content.length,4)
 return Buffer.concat([header,content])
}
export function cleanCommunityImage(value){
 check(typeof value==='string'&&value.length<=467000)
 const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
 check(match,'Choose a PNG, JPEG or WebP image.')
 const bytes=Buffer.from(match[2],'base64')
 check(bytes.length>12&&bytes.length<=MAX_BYTES&&bytes.toString('base64')===match[2])
 const clean=(match[1]==='png'?png:match[1]==='jpeg'?jpeg:webp)(bytes)
 check(clean.length<=MAX_BYTES)
 return 'data:image/'+match[1]+';base64,'+clean.toString('base64')
}
