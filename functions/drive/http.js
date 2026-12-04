import {createServer} from 'node:http';
import {mkdir, unlink, readdir, stat} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {resolve, join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';
import {AttachmentError, MAX_BYTES, UPLOAD_LEASE_MS, fail, identifier, validateFile} from './policy.js';

async function jsonBody(req) {
  let size = 0; const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16000) fail(413, 'body-too-large', 'Permintaan terlalu besar.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { fail(400, 'invalid-json', 'Permintaan tidak valid.'); }
}
function json(res, status, body) {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'});
  res.end(JSON.stringify(body));
}
export async function cleanTemporaryFiles(directory, now = Date.now()) {
  await mkdir(directory, {recursive: true, mode: 0o700});
  for (const item of await readdir(directory, {withFileTypes: true})) {
    if (item.isFile() && /^cermatify-upload-[a-f0-9-]+\.tmp$/.test(item.name)) {
      const path = join(directory,item.name), info = await stat(path);
      if (info.mtimeMs < now - UPLOAD_LEASE_MS) await unlink(path);
    }
  }
}
export function createAttachmentServer({service, verifyToken, tempDirectory, allowedOrigins, allowedHosts,
  onFailure = () => {}}) {
  const uploaders = new Map(), requests = new Map();
  const temporary = resolve(tempDirectory);
  const server = createServer(async (req,res) => {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
    let uploadingUid;
    try {
      if (!allowedHosts.has(req.headers.host)) fail(400,'invalid-host','Alamat backend tidak valid.');
      const origin = req.headers.origin;
      if (origin && !allowedOrigins.has(origin)) fail(403,'invalid-origin','Asal permintaan tidak diizinkan.');
      if (origin) {
        res.setHeader('Access-Control-Allow-Origin',origin); res.setHeader('Vary','Origin');
        res.setHeader('Access-Control-Expose-Headers','Content-Disposition');
      }
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,OPTIONS');
        res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');
        res.writeHead(204); res.end(); return;
      }
      const url = new URL(req.url,'http://localhost');
      if (url.search || url.hash) fail(400,'invalid-url','Permintaan tidak valid.');
      if (url.pathname === '/health' && req.method === 'GET') { json(res,200,{ok:true}); return; }
      const bearer = /^Bearer ([A-Za-z0-9._-]+)$/.exec(req.headers.authorization ?? '');
      if (!bearer) fail(401,'login-required','Login diperlukan.');
      let token;
      try { token = await verifyToken(bearer[1]); }
      catch { fail(401,'login-required','Sesi login tidak valid.'); }
      if (!token?.uid || token.firebase?.sign_in_provider === 'anonymous') fail(401,'login-required','Login diperlukan.');
      const uid = identifier(token.uid), current = Date.now();
      const bucket = requests.get(uid);
      if (!bucket || current > bucket.until) requests.set(uid,{count:1,until:current+300000});
      else if (++bucket.count > 180) fail(429,'rate-limit','Terlalu banyak permintaan. Coba beberapa saat lagi.');
      // Bound the in-memory map even when many different accounts make requests.
      if (requests.size > 2000) for (const [key,value] of requests) if (value.until < current) requests.delete(key);
      const parts = url.pathname.split('/').slice(1);
      if (parts[0] !== 'v1') fail(404,'not-found','Tidak ditemukan.');
      if (parts[1] === 'extensions') {
        if (parts.length === 2 && req.method === 'GET') { json(res,200,{items:await service.listExtensions(uid)}); return; }
        if (parts.length === 3 && req.method === 'POST') {
          const input = await jsonBody(req);
          json(res,200,await service.decideExtension(uid,identifier(parts[2]),input.approve)); return;
        }
      }
      if (parts[1] !== 'rooms' || parts.length < 4) fail(404,'not-found','Tidak ditemukan.');
      const roomId = identifier(parts[2]), action = parts[3];
      if (action === 'files' && parts.length === 4 && req.method === 'GET') { json(res,200,await service.metadata(uid,roomId)); return; }
      if (action === 'extensions' && parts.length === 4 && req.method === 'POST') {
        await jsonBody(req); json(res,200,await service.requestExtension(uid,roomId)); return;
      }
      if (action === 'uploads' && parts.length === 4 && req.method === 'POST') {
        json(res,201,await service.begin(uid,roomId,await jsonBody(req))); return;
      }
      if (action === 'uploads' && parts.length === 5 && req.method === 'PUT') {
        const file = await service.uploadRecord(uid,roomId,identifier(parts[4]));
        if (file.state === 'available') { req.resume(); json(res,200,{id:file.id}); return; }
        const length = Number(req.headers['content-length']);
        if (!Number.isSafeInteger(length) || length <= 0) fail(411,'length-required','Ukuran file diperlukan.');
        if (length > MAX_BYTES || length !== file.sizeBytes) fail(413,'file-too-large','Ukuran file tidak sesuai atau melebihi 50 MB.');
        if (req.headers['content-type'] !== file.mimeType) fail(400,'invalid-type','Jenis file tidak sesuai.');
        if ((uploaders.get(uid) ?? 0) >= 2) fail(429,'upload-limit','Tunggu unggahan sebelumnya selesai.');
        uploadingUid = uid; uploaders.set(uid,(uploaders.get(uid) ?? 0)+1);
        await mkdir(temporary,{recursive:true,mode:0o700});
        const path = join(temporary,`cermatify-upload-${randomUUID()}.tmp`);
        try {
          let size = 0;
          const bounded = new Transform({transform(chunk,_encoding,callback) {
            size += chunk.length;
            callback(size > file.sizeBytes ? new AttachmentError(413,'file-too-large','File melebihi ukuran yang diizinkan.') : null,chunk);
          }});
          await pipeline(req,bounded,createWriteStream(path,{flags:'wx',mode:0o600}));
          const {md5} = await validateFile(path,file);
          json(res,200,await service.upload(uid,roomId,file.id,path,md5));
        } finally { await unlink(path).catch(()=>{}); }
        return;
      }
      if (action === 'files' && parts.length === 5 && req.method === 'GET') {
        const {file,stream} = await service.download(uid,roomId,identifier(parts[4]));
        res.writeHead(200,{'Content-Type':file.mimeType,'Content-Length':String(file.sizeBytes),
          'Content-Disposition':`attachment; filename="${file.name}"`});
        await pipeline(stream,res); return;
      }
      fail(404,'not-found','Tidak ditemukan.');
    } catch (error) {
      if (!(error instanceof AttachmentError)) onFailure();
      if (!res.headersSent && !res.destroyed) json(res,error.status && error instanceof AttachmentError ? error.status : 503,
        {code:error instanceof AttachmentError ? error.code : 'storage-unavailable',
          message:error instanceof AttachmentError ? error.message : 'Penyimpanan belum dapat diakses. Coba lagi atau hubungi admin.'});
      else if (!res.destroyed) res.destroy();
      req.resume();
    } finally {
      if (uploadingUid) {
        const count = (uploaders.get(uploadingUid) ?? 1)-1;
        if (count) uploaders.set(uploadingUid,count); else uploaders.delete(uploadingUid);
      }
    }
  });
  server.requestTimeout = 20 * 60 * 1000;
  server.headersTimeout = 15000;
  return server;
}
