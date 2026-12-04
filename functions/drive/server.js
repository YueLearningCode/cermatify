import {resolve} from 'node:path';
import {initializeApp, deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {loadVault} from '../../scripts/drive-owner/vault.mjs';
import {oauthClient, OWNER_EMAIL, DRIVE_SCOPE} from '../../scripts/drive-owner/oauth.mjs';
import {AttachmentService} from './service.js';
import {DriveStore} from './drive-store.js';
import {AttachmentWorker} from './worker.js';
import {createAttachmentServer, cleanTemporaryFiles} from './http.js';
import {localAttachmentOrigins} from './local-origins.js';

// Deliberately no production entrypoint or automatic cloud deployment. The
// owner explicitly chose local testing until an always-on server is available.
async function main() {
if (!process.argv.includes('--local') || process.env.GCLOUD_PROJECT !== 'demo-cermatify-pilot' ||
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099' || !process.env.LOCALAPPDATA) {
  throw new Error('Use --local with the isolated demo Firestore/Auth emulators on Windows.');
}
const directory = resolve(process.env.LOCALAPPDATA,'Cermatify','Drive');
const envelope = loadVault(resolve(directory,'owner.dpapi'));
if (envelope.ownerEmail !== OWNER_EMAIL || envelope.scope !== DRIVE_SCOPE) throw new Error('Drive owner vault does not match.');
const client = oauthClient(envelope);
client.setCredentials({refresh_token:envelope.refreshToken});
const {data:about} = await client.request({url:'https://www.googleapis.com/drive/v3/about',params:{fields:'user(emailAddress)'},timeout:15000});
if (about.user?.emailAddress?.toLowerCase() !== OWNER_EMAIL) throw new Error('Drive owner mismatch.');
const app = initializeApp({projectId:'demo-cermatify-pilot'}), db = getFirestore(app), auth = getAuth(app);
const service = new AttachmentService({db,drive:new DriveStore(client,'cermatify-local-demo')});
const temporary = resolve(directory,'temporary');
await cleanTemporaryFiles(temporary);
const worker = new AttachmentWorker(service);
const safeFailure = () => console.error('Lampiran: operasi penyimpanan perlu dicoba kembali; detail privat tidak dicatat.');
const stopWorker = worker.start(result => {
  if (result.deleted || result.failed) console.log(`Pembersih: ${result.deleted} terhapus, ${result.failed} menunggu percobaan ulang.`);
},safeFailure);
const diskTimer = setInterval(()=>cleanTemporaryFiles(temporary).catch(safeFailure),60000);
const server = createAttachmentServer({service,verifyToken:token=>auth.verifyIdToken(token,true),tempDirectory:temporary,
  allowedOrigins:localAttachmentOrigins,allowedHosts:new Set(['localhost:51833','127.0.0.1:51833']),onFailure:safeFailure});
server.listen(51833,'127.0.0.1',()=>console.log('Backend lampiran lokal: http://localhost:51833; Drive privat; retensi 48 jam. Bukan produksi.'));
async function close() { stopWorker(); clearInterval(diskTimer); server.closeAllConnections(); server.close();
  await worker.running?.catch(()=>{}); await db.terminate(); await deleteApp(app); }
server.once('error',()=>{safeFailure();process.exitCode=1;close().catch(safeFailure);});
process.once('SIGINT',()=>close().catch(safeFailure));
process.once('SIGTERM',()=>close().catch(safeFailure));
}
// OAuth failures may contain credentials in the provider error object. Never
// let Node's uncaught rejection printer serialize them during startup.
main().catch(()=>{console.error('Backend lampiran belum dapat dimulai. Periksa argumen --local, emulator, vault pemilik dan izin Drive. Detail kredensial tidak dicetak.');process.exitCode=1;});
