import {createServer} from 'node:http';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {OWNER_EMAIL,REDIRECT_URI,SetupError,readClient,oauthClient,authorization,checkState,connectOwner} from './oauth.mjs';
import {saveVault,loadVault} from './vault.mjs';

const privateDirectory=process.env.LOCALAPPDATA?resolve(process.env.LOCALAPPDATA,'Cermatify','Drive'):null;
const clientPath=privateDirectory?resolve(privateDirectory,'client.json'):null;
const vaultPath=privateDirectory?resolve(privateDirectory,'owner.dpapi'):null;
const command=process.argv[2]??'check';

function safeError(error) {
  console.error(error instanceof SetupError?error.message:
    'Koneksi Drive belum berhasil. Periksa API, kredensial, koneksi jaringan, dan izin akun; detail token tidak ditampilkan.');
}
function reply(res,status,message) {
  res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'none'",'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
  res.end(message);
}
async function connect() {
  const config=readClient(JSON.parse(readFileSync(clientPath,'utf8')));
  const client=oauthClient(config),flow=await authorization(client);
  const server=createServer();
  let processing=false;
  const deadline=setTimeout(()=>{console.error('Waktu koneksi berakhir. Jalankan connect kembali.');server.closeAllConnections();server.close();process.exitCode=1;},10*60*1000);
  server.requestTimeout=15000;
  server.on('request',async(req,res)=>{
    if(req.method!=='GET' || req.headers.host!=='localhost:51832' || req.url.length>4096) {
      reply(res,400,'Permintaan tidak valid.');return;
    }
    const url=new URL(req.url,REDIRECT_URI);
    if(url.pathname!=='/oauth/google/callback') {reply(res,404,'Tidak ditemukan.');return;}
    try {
      if(url.searchParams.getAll('state').length!==1) throw new SetupError('State OAuth tidak valid.');
      checkState(url.searchParams.get('state'),flow.state);
    }catch {reply(res,400,'State OAuth tidak valid. Gunakan tautan koneksi dari terminal.');return;}
    if(processing) {reply(res,409,'Permintaan sedang diproses.');return;}
    processing=true;
    try {
      if(url.searchParams.has('error')) throw new SetupError('Otorisasi tidak diselesaikan. Jalankan connect untuk mencoba kembali.');
      if(url.searchParams.getAll('code').length!==1) throw new SetupError('Kode OAuth tidak valid.');
      const owner=await connectOwner({client,config,code:url.searchParams.get('code'),
        state:url.searchParams.get('state'),expectedState:flow.state,codeVerifier:flow.codeVerifier});
      saveVault(vaultPath,owner);
      reply(res,200,'Akun Drive Cermatify berhasil dihubungkan dan diverifikasi. Kredensial disimpan terenkripsi di komputer ini. Anda dapat menutup tab ini.');
      console.log(`TERHUBUNG: ${OWNER_EMAIL}. Izin Drive terverifikasi; vault lokal terenkripsi. Tidak mengunggah atau menghapus file.`);
    }catch(error){safeError(error);reply(res,400,'Koneksi belum berhasil. Lihat pesan aman di terminal, lalu jalankan connect kembali.');process.exitCode=1;}
    finally{clearTimeout(deadline);server.close();}
  });
  server.on('error',()=>{clearTimeout(deadline);safeError(new SetupError('Callback lokal belum dapat dijalankan. Pastikan port 51832 tidak dipakai.'));process.exitCode=1;});
  server.listen(51832,'127.0.0.1',()=>{
    console.log(`Buka tautan berikut dan pilih ${OWNER_EMAIL}. Jangan kirim authorization code atau token lewat chat.`);
    console.log(flow.url);
  });
}
async function main() {
  if(process.platform!=='win32' || !privateDirectory) throw new SetupError('Helper setup ini membutuhkan profil Windows dengan LOCALAPPDATA.');
  mkdirSync(privateDirectory,{recursive:true});
  if(command==='check') {
    if(!existsSync(clientPath)) {
      console.log(`BELUM TERHUBUNG. Simpan JSON OAuth Web application ke ${clientPath}.`);
      console.log(`Authorized redirect URI: ${REDIRECT_URI}`);return;
    }
    readClient(JSON.parse(readFileSync(clientPath,'utf8')));
    console.log('JSON OAuth valid secara lokal. Jalankan: node scripts/drive-owner/setup.mjs connect');return;
  }
  if(command==='connect') {await connect();return;}
  if(command==='status') {
    if(!existsSync(vaultPath)) {console.log('BELUM TERHUBUNG: belum ada vault akun Drive.');return;}
    const owner=loadVault(vaultPath);
    if(owner.ownerEmail!==OWNER_EMAIL || !owner.refreshToken) throw new SetupError('Vault tidak sesuai akun yang ditentukan.');
    const client=oauthClient(owner);client.setCredentials({refresh_token:owner.refreshToken});
    const {data}=await client.request({url:'https://www.googleapis.com/drive/v3/about',
      params:{fields:'user(emailAddress)'},timeout:15000});
    if(data?.user?.emailAddress?.toLowerCase()!==OWNER_EMAIL) throw new SetupError('Pemilik Drive tidak sesuai.');
    console.log(`TERVERIFIKASI: ${OWNER_EMAIL}; Drive API dapat diakses.`);return;
  }
  throw new SetupError('Gunakan perintah check, connect, atau status.');
}
main().catch(error=>{safeError(error);process.exitCode=1;});
