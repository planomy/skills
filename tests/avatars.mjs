import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import parts from '../backend/avatar-options.js'
import {createAvatars} from '../backend/avatars.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE students(id INTEGER PRIMARY KEY); INSERT INTO students VALUES(1),(2)')
const avatars=createAvatars(db),{avatarOptions,avatarDefault,avatarValidate}=parts
assert.equal(avatars.get(1),null)
assert.equal(Object.keys(avatarOptions).length,18)
assert( Object.values(avatarOptions).reduce((n,v)=>n+v.length,0)>140)
assert.deepEqual(avatars.save(1,avatarDefault),avatarDefault)
const custom={...avatarDefault,hair:17,hat:10,skin:9,pattern:7,glasses:8}
assert.deepEqual(avatars.save(1,custom),custom)
assert.deepEqual(createAvatars(db).get(1),custom)
assert.equal(avatars.get(2),null)
for(const invalid of [{...custom,image:'data:image/png;base64,test'},{...custom,hair:'https://example.test/avatar.png'},{...custom,skin:10},{...custom,hat:-1},{...custom,face:1.5},null,[],{skin:1}]){
 assert.equal(avatarValidate(invalid),null);assert.throws(()=>avatars.save(1,invalid),e=>e.status===400)
}
assert.deepEqual(avatars.get(1),custom)
console.log('Avatar allowlist, independent student profiles, persistence, invalid values and image-upload rejection passed.')
