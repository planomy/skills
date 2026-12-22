import assert from 'node:assert/strict'
import {certificatePDF,certificateAttachments,certificateFilename} from '../backend/certificates.mjs'
import {DatabaseSync} from 'node:sqlite'
const r={student:'Sample Student',dates:'14 Dec 2026 – 20 Dec 2026',start:20801,awards:[{name:'Paragraph Master',detail:'3 paragraphs completed'},{name:'Precision Writer',detail:'95% accuracy'}]}
const c={...r,...r.awards[0]}
const pdf=await certificatePDF(c)
assert.equal(pdf.subarray(0,5).toString(),'%PDF-')
assert.match(pdf.toString('latin1'),/\/Count 1\b/)
assert.match(pdf.toString('latin1'),/\/MediaBox \[0 0 841\.\d+ 595\.\d+\]/)
assert(pdf.length>10000)
assert.equal((await certificateAttachments(r)).length,2)
assert.equal((await certificateAttachments({...r,awards:[]})).length,0)
assert.match(certificateFilename(c),/^Skills-Lab-Paragraph-Master-\d{4}-\d{2}-\d{2}\.pdf$/)
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE achievements(student INTEGER,week_start INTEGER,name TEXT,UNIQUE(student,week_start,name))')
const add=db.prepare('INSERT OR IGNORE INTO achievements VALUES(?,?,?)')
add.run(1,10,'Practice Champion');add.run(1,10,'Practice Champion');add.run(2,10,'Practice Champion');add.run(1,17,'Practice Champion')
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM achievements WHERE student=1').get().n,2)
console.log('Certificate PDF and award uniqueness smoke tests passed')
