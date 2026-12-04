import {createRequire} from 'node:module';
import {randomBytes,timingSafeEqual} from 'node:crypto';
const require=createRequire(new URL('../../functions/package.json',import.meta.url));
const {OAuth2Client,CodeChallengeMethod}=require('google-auth-library');

export const OWNER_EMAIL='watashinolepdesu@gmail.com';
export const REDIRECT_URI='http://localhost:51832/oauth/google/callback';
export const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
export class SetupError extends Error {}

export function readClient(value) {
  const web=value?.web;
  if(!web || typeof web.client_id!=='string' ||
     !/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(web.client_id) ||
     typeof web.client_secret!=='string' || web.client_secret.length<8 ||
     !Array.isArray(web.redirect_uris) || !web.redirect_uris.includes(REDIRECT_URI)) {
    throw new SetupError(`Gunakan JSON OAuth Web application dengan redirect URI tepat ${REDIRECT_URI}.`);
  }
  return {clientId:web.client_id,clientSecret:web.client_secret};
}

export function oauthClient(config) {
  return new OAuth2Client({clientId:config.clientId,clientSecret:config.clientSecret,redirectUri:REDIRECT_URI});
}

export async function authorization(client) {
  const state=randomBytes(32).toString('base64url');
  const {codeVerifier,codeChallenge}=await client.generateCodeVerifierAsync();
  return {state,codeVerifier,url:client.generateAuthUrl({
    access_type:'offline',prompt:'consent select_account',login_hint:OWNER_EMAIL,
    scope:['openid','email',DRIVE_SCOPE],state,redirect_uri:REDIRECT_URI,
    code_challenge:codeChallenge,code_challenge_method:CodeChallengeMethod.S256,
  })};
}

export function checkState(received,expected) {
  if(typeof received!=='string' || typeof expected!=='string') throw new SetupError('State OAuth tidak valid.');
  const a=Buffer.from(received),b=Buffer.from(expected);
  if(a.length!==b.length || !timingSafeEqual(a,b)) throw new SetupError('State OAuth tidak valid.');
}

export async function connectOwner({client,config,code,state,expectedState,codeVerifier}) {
  checkState(state,expectedState);
  if(typeof code!=='string' || !code || code.length>2048) throw new SetupError('Kode OAuth tidak valid.');
  const {tokens}=await client.getToken({code,codeVerifier,redirect_uri:REDIRECT_URI});
  if(!tokens.refresh_token || !tokens.id_token) throw new SetupError('Izin offline belum lengkap; ulangi koneksi dan berikan izin yang diminta.');
  if(!tokens.scope?.split(' ').includes(DRIVE_SCOPE)) throw new SetupError('Izin drive.file belum diberikan.');
  const ticket=await client.verifyIdToken({idToken:tokens.id_token,audience:config.clientId});
  const identity=ticket.getPayload();
  if(identity?.email_verified!==true || identity.email?.toLowerCase()!==OWNER_EMAIL) {
    throw new SetupError(`Akun yang memberi izin harus ${OWNER_EMAIL}.`);
  }
  client.setCredentials(tokens);
  const {data}=await client.request({url:'https://www.googleapis.com/drive/v3/about',
    params:{fields:'user(emailAddress),storageQuota'},timeout:15000});
  if(data?.user?.emailAddress?.toLowerCase()!==OWNER_EMAIL) throw new SetupError('Pemilik Drive tidak sesuai akun yang ditentukan.');
  return {version:1,ownerEmail:OWNER_EMAIL,clientId:config.clientId,clientSecret:config.clientSecret,
    refreshToken:tokens.refresh_token,scope:DRIVE_SCOPE,connectedAt:new Date().toISOString()};
}
