import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import parts from '../backend/avatar-options.js'
import {createAvatars} from '../backend/avatars.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE students(id INTEGER PRIMARY KEY); INSERT INTO students VALUES(1),(2)')
const avatars=createAvatars(db),{avatarOptions,avatarDefault,avatarValidate}=parts
assert.equal(avatars.get(1),null)
assert.equal(Object.keys(avatarOptions).length,24)
assert( Object.values(avatarOptions).reduce((n,v)=>n+v.length,0)>=229)
assert.deepEqual(avatars.save(1,avatarDefault),avatarDefault)
const custom={...avatarDefault,hair:17,hat:10,skin:9,pattern:7,glasses:8}
assert.deepEqual(avatars.save(1,custom),custom)
assert.deepEqual(createAvatars(db).get(1),custom)
assert.equal(avatars.get(2),null)
const legacy={...custom};delete legacy.lipShape;delete legacy.hatColor;delete legacy.pose;delete legacy.artTemplate;delete legacy.artOutfit;delete legacy.artHairColor
db.prepare('UPDATE student_avatars SET config=? WHERE student=1').run(JSON.stringify(legacy))
assert.deepEqual(avatars.get(1),custom)
const illustrated={...custom,artTemplate:3,artOutfit:5,artHairColor:14};assert.deepEqual(avatars.save(2,illustrated),illustrated);assert.deepEqual(avatars.get(2),illustrated)
for(let i=1;i<avatarOptions.artTemplate.length;i++){const config={...illustrated,artTemplate:i};assert.deepEqual(avatars.save(2,config),config);assert.deepEqual(avatars.get(2),config)}
const missing={...legacy};delete missing.skin
assert.equal(avatarValidate(missing),null)
const diverse={...avatarDefault,pose:1,skin:16,hair:22,eyes:8,nose:9,lipShape:3,hat:11,hatColor:5}
assert.deepEqual(avatars.save(2,diverse),diverse)
assert.deepEqual(avatars.get(2),diverse)
for(const invalid of [{...custom,image:'data:image/png;base64,test'},{...custom,hair:'https://example.test/avatar.png'},{...custom,skin:avatarOptions.skin.length},{...custom,hat:-1},{...custom,pose:3},{...custom,artTemplate:avatarOptions.artTemplate.length},{...custom,artOutfit:6},{...custom,artHairColor:15},{...custom,face:1.5},null,[],{skin:1}]){
 assert.equal(avatarValidate(invalid),null);assert.throws(()=>avatars.save(1,invalid),e=>e.status===400)
}
assert.deepEqual(avatars.get(1),custom)
for(const detail of [2,5,6]) {
 const retired={...illustrated,beard:5,detail}
 const clean={...retired,beard:0,detail:0}
 assert.deepEqual(avatars.save(2,retired),clean)
 db.prepare('UPDATE student_avatars SET config=? WHERE student=2').run(JSON.stringify(retired))
 assert.deepEqual(avatars.get(2),clean)
}
for(const detail of [1,3,4])assert.equal(avatarValidate({...illustrated,detail}).detail,detail)
console.log('Avatar allowlist, independent student profiles, persistence, invalid values and image-upload rejection passed.')
