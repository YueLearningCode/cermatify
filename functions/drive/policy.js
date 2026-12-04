import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
import {TextDecoder} from 'node:util';

export const MAX_BYTES = 50 * 1024 * 1024;
export const RETENTION_MS = 48 * 60 * 60 * 1000;
export const UPLOAD_LEASE_MS = 30 * 60 * 1000;
export const MIMES = Object.freeze({pdf: 'application/pdf', docx:
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain'});
export class AttachmentError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export function fail(status, code, message) { throw new AttachmentError(status, code, message); }
export function identifier(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,300}$/.test(value)) {
    fail(400, 'invalid-id', 'Identitas lampiran tidak valid.');
  }
  return value;
}
export function uploadMetadata(input) {
  identifier(input?.requestId);
  const name = input?.name;
  if (typeof name !== 'string' || name.length > 120 ||
      !/^[A-Za-z0-9._ -]+\.(pdf|docx|jpg|jpeg|png|txt)$/.test(name)) {
    fail(400, 'invalid-name', 'Gunakan nama PDF, DOCX, JPG, PNG, atau TXT yang valid.');
  }
  if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes < 1 || input.sizeBytes > MAX_BYTES) {
    fail(413, 'file-too-large', 'Ukuran lampiran maksimal 50 MB.');
  }
  if (input.mimeType !== MIMES[name.split('.').at(-1)]) {
    fail(400, 'invalid-type', 'Jenis file tidak sesuai namanya.');
  }
  if (typeof input.message !== 'string' || input.message.length > 4000) {
    fail(400, 'invalid-message', 'Pesan maksimal 4.000 karakter.');
  }
  return {name, mimeType: input.mimeType, sizeBytes: input.sizeBytes, message: input.message.trim()};
}
export const groupId = (order) => createHash('sha256')
  .update(JSON.stringify([order.userId, order.mentorId, order.layananId])).digest('hex');
export const milliseconds = (value) => value?.toMillis?.() ??
  (value instanceof Date ? value.getTime() : Number.NaN);
export function eligibleOrder(order) {
  return order && ['progress', 'approved', 'completed'].includes(order.status) &&
    typeof order.layananId === 'string' && order.layananId.length > 0 &&
    order.mentorId !== 'system' && order.mentorId !== order.userId &&
    (order.billingProvider !== 'google_play' || order.paymentStatus === 'paid');
}
export function activeProfile(profile) {
  return profile?.status === 'active' && profile.accountStatus !== 'disabled';
}
export function acceptedPolicy(profile) {
  return activeProfile(profile) && profile.adultConfirmed === true &&
    profile.termsVersion === '2026-11-01' && profile.termsAcceptedAt != null;
}

// Read incrementally: a 50 MB file is never decoded wholesale on the server.
// This checks the format, not malware safety; downloads are always attachments.
export async function validateFile(path, metadata) {
  let size = 0, head = Buffer.alloc(0), tail = Buffer.alloc(0);
  let contentTypes = false, word = false;
  const md5 = createHash('md5');
  const decoder = metadata.mimeType === 'text/plain' ? new TextDecoder('utf-8', {fatal: true}) : null;
  for await (const chunk of createReadStream(path)) {
    size += chunk.length;
    if (size > MAX_BYTES || size > metadata.sizeBytes) fail(413, 'file-too-large', 'Ukuran file melebihi batas.');
    md5.update(chunk);
    if (head.length < 8) head = Buffer.concat([head, chunk]).subarray(0, 8);
    if (metadata.name.endsWith('.docx')) {
      const search = Buffer.concat([tail, chunk]);
      contentTypes ||= search.includes(Buffer.from('[Content_Types].xml'));
      word ||= search.includes(Buffer.from('word/'));
      tail = search.subarray(Math.max(0, search.length - 32));
    }
    if (decoder) {
      try { decoder.decode(chunk, {stream: true}); }
      catch { fail(400, 'invalid-content', 'TXT harus berisi teks UTF-8.'); }
      if (chunk.includes(0)) fail(400, 'invalid-content', 'TXT harus berisi teks UTF-8.');
    }
  }
  if (decoder) { try { decoder.decode(); } catch { fail(400, 'invalid-content', 'TXT harus berisi teks UTF-8.'); } }
  const prefix = (value) => head.subarray(0, value.length).equals(Buffer.from(value));
  const valid = metadata.name.endsWith('.pdf') ? prefix([37,80,68,70,45]) :
    /\.jpe?g$/.test(metadata.name) ? prefix([255,216,255]) :
    metadata.name.endsWith('.png') ? prefix([137,80,78,71,13,10,26,10]) :
    metadata.name.endsWith('.docx') ? prefix([80,75,3,4]) && contentTypes && word : Boolean(decoder);
  if (!valid || size !== metadata.sizeBytes) fail(400, 'invalid-content', 'Isi atau ukuran file tidak sesuai metadata.');
  return {size, md5: md5.digest('hex')};
}
