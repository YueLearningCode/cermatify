import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {loadVault} from '../drive-owner/vault.mjs';

const evidence=resolve('build/drive-attachments');
const baseline=JSON.parse((await readFile(join(evidence,'protected-baseline.json'),'utf8')).replace(/^\uFEFF/,''));
const hashes={};
for(const [file,expected] of Object.entries(baseline)) {
  hashes[file]=createHash('sha256').update(await readFile(file)).digest('hex').toUpperCase()===expected;
}
let workflowUnchanged=true;
try{execFileSync('git',['diff','--quiet','--','.github/workflows/deploy-web.yml']);}catch{workflowUnchanged=false;}
let secretsAbsentFromClient=null;
if(process.env.LOCALAPPDATA) {
  const envelope=loadVault(resolve(process.env.LOCALAPPDATA,'Cermatify','Drive','owner.dpapi'));
  const secretValues=[envelope.clientSecret,envelope.refreshToken].filter(value=>typeof value==='string'&&value.length>10);
  secretsAbsentFromClient=secretValues.length===2;
  async function scan(directory) {
    for(const entry of await readdir(directory,{withFileTypes:true})) {
      const path=join(directory,entry.name);
      if(entry.isDirectory())await scan(path);
      else if(entry.isFile()) {
        const bytes=await readFile(path);
        if(secretValues.some(secret=>bytes.includes(Buffer.from(secret))))secretsAbsentFromClient=false;
      }
    }
  }
  await scan(join(evidence,'web'));
}
const result={scope:'protected configuration hashes and literal owner-secret scan of the isolated web build',
  protectedFiles:hashes,workflowUnchanged,secretsAbsentFromClient};
result.ok=Object.values(hashes).every(Boolean)&&workflowUnchanged&&secretsAbsentFromClient===true;
await writeFile(join(evidence,'safety-check.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({ok:result.ok,protectedFilesMatched:Object.values(hashes).filter(Boolean).length,
  workflowUnchanged,secretsAbsentFromClient}));
if(!result.ok)process.exitCode=1;
