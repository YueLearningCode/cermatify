const fs = require('node:fs');
const base = fs.readFileSync('firestore.rules','utf8');
const marker = '    match /{document=**} {';
if (!base.includes(marker)) throw new Error('Review base rules before generating local pilot rules.');
fs.mkdirSync('build/pilot-mentoring',{recursive:true});
const rules=base.replace(marker,fs.readFileSync('pilot/firestore.additions.rules','utf8')+'\n'+marker);
fs.writeFileSync('pilot/firestore.rules',rules);
fs.writeFileSync('build/pilot-mentoring/firestore.rules',rules);
console.log('Prepared local emulator rules. Production rules/config unchanged.');
