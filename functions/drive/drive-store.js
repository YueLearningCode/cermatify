import {createReadStream} from 'node:fs';
import {AttachmentError} from './policy.js';

const API = 'https://www.googleapis.com/drive/v3';
const fields = 'id,size,md5Checksum,parents,appProperties,permissions(type,role)';

// OAuth belongs exclusively to the server. Neither a Drive file ID, session URL,
// refresh token nor reusable public link is returned to the app.
export class DriveStore {
  constructor(client, namespace) {
    if (!/^[a-z0-9-]{1,80}$/.test(namespace)) throw new Error('Invalid private Drive namespace');
    this.client = client; this.namespace = namespace;
  }
  async request(options) {
    return this.client.request({timeout: 30000, retry: false, ...options});
  }
  async generateId() {
    const {data} = await this.request({url: `${API}/files/generateIds`, params: {count: 1, space: 'drive', type: 'files'}});
    if (!/^[A-Za-z0-9_-]+$/.test(data.ids?.[0] ?? '')) throw new Error('Drive did not allocate an ID');
    return data.ids[0];
  }
  async privateFolder() {
    if (this.folder) { await this.checkPrivate(this.folder); return this.folder; }
    if (!this.folderPromise) this.folderPromise = this.findOrCreateFolder().finally(() => { this.folderPromise = null; });
    return this.folderPromise;
  }
  async findOrCreateFolder() {
    const {data} = await this.request({url: `${API}/files`, params: {
      q: `trashed = false and mimeType = 'application/vnd.google-apps.folder' and appProperties has { key='cermatifyNamespace' and value='${this.namespace}' }`,
      fields: 'files(id)', pageSize: 10}});
    if (data.files?.length) this.folder = data.files[0].id;
    else {
      const created = await this.request({url: `${API}/files`, method: 'POST', params: {fields: 'id'}, data: {
        name: `Cermatify Temporary (${this.namespace})`, mimeType: 'application/vnd.google-apps.folder',
        appProperties: {cermatifyNamespace: this.namespace}}});
      this.folder = created.data.id;
    }
    await this.checkPrivate(this.folder);
    return this.folder;
  }
  async checkPrivate(id, recordId) {
    const {data} = await this.request({url: `${API}/files/${id}`, params: {fields}});
    if (data.appProperties?.cermatifyNamespace !== this.namespace ||
        (recordId && data.appProperties?.cermatifyRecord !== recordId) ||
        !data.permissions?.length || data.permissions.some(p => p.role !== 'owner')) {
      throw new AttachmentError(503, 'drive-not-private', 'Penyimpanan perlu diperiksa admin.');
    }
    return data;
  }
  async put({driveId, id, name, mimeType, sizeBytes, path, md5}) {
    const folder = await this.privateFolder();
    const result = await this.request({url: 'https://www.googleapis.com/upload/drive/v3/files', method: 'POST',
      params: {uploadType: 'resumable', fields}, headers: {'X-Upload-Content-Type': mimeType, 'X-Upload-Content-Length': String(sizeBytes)},
      data: {id: driveId, name: `${id}.${name.split('.').at(-1)}`, parents: [folder],
        appProperties: {cermatifyNamespace: this.namespace, cermatifyRecord: id}}});
    const location = result.headers.get('location');
    const uri = new URL(location);
    if (uri.protocol !== 'https:' || uri.hostname !== 'www.googleapis.com' || !uri.pathname.startsWith('/upload/drive/')) {
      throw new Error('Unexpected Drive upload endpoint');
    }
    try {
      await this.request({url: location, method: 'PUT', timeout: 15 * 60 * 1000,
        headers: {'Content-Type': mimeType, 'Content-Length': String(sizeBytes)}, data: createReadStream(path)});
    } catch {
      // A lost response may follow a successful commit. Verify the preallocated
      // file rather than retrying a POST and creating an untracked duplicate.
    }
    const uploaded = await this.checkPrivate(driveId, id);
    if (Number(uploaded.size) !== sizeBytes || uploaded.md5Checksum !== md5 || !uploaded.parents?.includes(folder)) {
      throw new Error('Drive upload incomplete');
    }
  }
  async download(record) {
    const stored = await this.checkPrivate(record.driveId, record.id);
    if (Number(stored.size) !== record.sizeBytes || stored.md5Checksum !== record.md5) throw new Error('Drive file mismatch');
    const {data} = await this.request({url: `${API}/files/${record.driveId}`, params: {alt: 'media'}, responseType: 'stream', timeout: 15 * 60 * 1000});
    return data;
  }
  async remove(record) {
    if (!record.driveId) return;
    try {
      await this.checkPrivate(record.driveId, record.id);
      await this.request({url: `${API}/files/${record.driveId}`, method: 'DELETE'});
    } catch (error) {
      // Only this app's preallocated and tagged file may be removed. Never
      // empty Trash or traverse somebody's existing Drive documents.
      if (error.response?.status !== 404) throw error;
    }
  }
}
