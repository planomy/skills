// Run on an isolated trusted machine, from a downloaded encrypted R2 object.
// Supply BACKUP_ENCRYPTION_KEY securely in the environment; never as a command argument.
import {restoreSnapshot} from './offsite-backups.mjs'
const [, ,source,target]=process.argv
if(!source||!target){console.error('Usage: node backend/restore-offsite.mjs input.sqlite.gz.enc NEW-output.sqlite');process.exitCode=1}
else try{await restoreSnapshot(source,target,process.env.BACKUP_ENCRYPTION_KEY);console.log('Authenticated and integrity-checked recovery file created. The live database was not modified.')}
catch{console.error('Recovery failed. Check the encryption key, input object, and that the output does not already exist.');process.exitCode=1}
