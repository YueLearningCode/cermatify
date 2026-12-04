import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomBytes} from 'node:crypto';
import {SetupError} from './oauth.mjs';

// DPAPI binds the encrypted data to the current Windows user. Secrets travel
// over stdin/stdout pipes, never command-line arguments or application logs.
function dpapi(value,action) {
  if(process.platform!=='win32') throw new SetupError('Vault lokal ini membutuhkan Windows DPAPI; backend produksi harus memakai secret store server.');
  const script=`$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $inputValue=[Console]::In.ReadToEnd(); `+
    (action==='protect'
      ? `[Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($inputValue),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))`
      : `[Console]::Out.Write([Text.Encoding]::UTF8.GetString([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($inputValue),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)))`);
  const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],
    {input:value,encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:1024*1024});
  if(result.status!==0 || result.error) throw new SetupError('Vault Windows belum dapat diakses. Gunakan akun Windows yang membuat koneksi.');
  return result.stdout.trim();
}
export function protect(value) {return dpapi(JSON.stringify(value),'protect');}
export function unprotect(value) {return JSON.parse(dpapi(value,'unprotect'));}
export function saveVault(path,value) {
  const encrypted=protect(value);
  mkdirSync(dirname(path),{recursive:true});
  const temporary=path+'.'+randomBytes(6).toString('hex')+'.tmp';
  writeFileSync(temporary,encrypted,{mode:0o600,flag:'wx'});
  renameSync(temporary,path);
}
export function loadVault(path) {return unprotect(readFileSync(path,'utf8'));}
