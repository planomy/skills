import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {PNG} from 'pngjs'
import {cleanCommunityImage} from '../backend/image-privacy.mjs'
import {createCommunity} from '../backend/community.mjs'
const secret=Buffer.from('Private location metadata')
const uri=(kind,bytes)=>'data:image/'+kind+';base64,'+bytes.toString('base64')
const clean=(kind,bytes)=>Buffer.from(cleanCommunityImage(uri(kind,bytes)).split(',')[1],'base64')
const crc32=buf=>{let n=0xffffffff;for(const b of buf){n^=b;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)}return (n^0xffffffff)>>>0}
const png=PNG.sync.write({width:3,height:3,data:Buffer.alloc(36,180)})
const data=Buffer.concat([Buffer.from('tEXtComment\0'),secret]),chunk=Buffer.alloc(data.length+8)
chunk.writeUInt32BE(data.length-4,0);data.copy(chunk,4);chunk.writeUInt32BE(crc32(data),4+data.length)
const pngMeta=Buffer.concat([png.subarray(0,33),chunk,png.subarray(33)])
assert.deepEqual(clean('png',pngMeta),png)
assert.equal(PNG.sync.read(clean('png',pngMeta)).width,3)
const jpeg=Buffer.from('/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAADAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAABv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKABmOP/2Q==','base64')
const exif=Buffer.concat([Buffer.from('Exif\0\0'),secret]),app=Buffer.alloc(4)
app[0]=255;app[1]=225;app.writeUInt16BE(exif.length+2,2)
const jpegMeta=Buffer.concat([jpeg.subarray(0,2),app,exif,jpeg.subarray(2)])
assert.deepEqual(clean('jpeg',jpegMeta),clean('jpeg',jpeg))
const webp=Buffer.from('UklGRjgAAABXRUJQVlA4ICwAAADQAQCdASoDAAMAAUAmJaACdLoB+AADsAD+21H/84ljqd3Qf/8KvjchYUAAAA==','base64')
const webpChunk=Buffer.alloc(8+secret.length+secret.length%2)
webpChunk.write('EXIF');webpChunk.writeUInt32LE(secret.length,4);secret.copy(webpChunk,8)
const webpMeta=Buffer.concat([webp,webpChunk]);webpMeta.writeUInt32LE(webpMeta.length-8,4)
assert.deepEqual(clean('webp',webpMeta),webp)
for(const [kind,bytes] of [['png',png],['jpeg',jpeg],['webp',webp]]){
 assert.throws(()=>clean(kind,Buffer.concat([bytes,secret])),e=>e.status===400)
 assert.throws(()=>clean(kind,Buffer.alloc(50)),e=>e.status===400)
}
const large=PNG.sync.write({width:2401,height:1,data:Buffer.alloc(2401*4)})
assert.throws(()=>clean('png',large),e=>e.status===400)
assert.throws(()=>clean('jpeg',png),e=>e.status===400)
// Legacy image migration: preserve story/planning fields, strip metadata,
// quarantine unreadable originals outside student-facing tables, run once.
const db=new DatabaseSync(':memory:')
const opts={clock:()=>123,report:()=>[]}
createCommunity(db,opts)
db.exec("DELETE FROM community_image_migrations")
db.prepare('INSERT INTO hub_posts(id,kind,data,flyer) VALUES(1,?,?,?)').run('event','{"title":"Test event"}',uri('png',pngMeta))
db.prepare('INSERT INTO hub_posts(id,kind,data,flyer) VALUES(2,?,?,?)').run('event','{"title":"Broken event"}','invalid image')
db.prepare('INSERT INTO challenges(id,term,slot,data,revision) VALUES(1,1,0,?,7)').run(JSON.stringify({title:'Test challenge',image:uri('jpeg',jpegMeta)}))
db.prepare('INSERT INTO archived_challenges(id,term,slot,data,revision,start,label,archived_at) VALUES(2,1,0,?,5,0,?,0)').run(JSON.stringify({title:'Archived',image:uri('webp',webpMeta)}),'Test')
createCommunity(db,opts)
assert.equal(db.prepare('SELECT flyer FROM hub_posts WHERE id=1').get().flyer,uri('png',png))
assert.equal(db.prepare('SELECT flyer FROM hub_posts WHERE id=2').get().flyer,null)
assert.equal(db.prepare('SELECT image FROM community_image_quarantine WHERE ref=2').get().image,'invalid image')
const row=db.prepare('SELECT data,revision FROM challenges WHERE id=1').get()
assert.deepEqual(JSON.parse(row.data),{title:'Test challenge',image:uri('jpeg',clean('jpeg',jpeg))});assert.equal(row.revision,7)
assert.equal(JSON.parse(db.prepare('SELECT data FROM archived_challenges WHERE id=2').get().data).image,uri('webp',webp))
createCommunity(db,opts)
assert.equal(db.prepare('SELECT count(*) AS n FROM community_image_quarantine').get().n,1)
db.close()
console.log('Attachment privacy passed: PNG text, JPEG EXIF, WebP metadata, malformed files, dimensions, and idempotent legacy migration.')
