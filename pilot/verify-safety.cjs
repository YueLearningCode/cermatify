const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const baseline=JSON.parse(fs.readFileSync('build/pilot-mentoring/baseline.json','utf8'));
for(const [file,expected]of Object.entries(baseline.protectedFiles)){
  const actual=fs.existsSync(file)?hash(fs.readFileSync(file)):null;
  if(actual!==expected)throw new Error(`Release configuration changed: ${file}`);
}
const originalWeb=JSON.parse(fs.readFileSync('build/web-startup-dec3/deployment-manifest.json','utf8'));
for(const file of originalWeb.files){if(hash(fs.readFileSync(path.join('build/web',file.path.slice(1))))!==file.sha256)throw new Error('Original web deployment package was modified.');}
const result={branch:execFileSync('git',['branch','--show-current'],{encoding:'utf8'}).trim(),protectedReleaseFilesUnchanged:Object.keys(baseline.protectedFiles).length,originalWebPackageUnchanged:originalWeb.files.length,pilotEntrypoint:'lib/main_pilot.dart'};
fs.writeFileSync('build/pilot-mentoring/safety-check.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
