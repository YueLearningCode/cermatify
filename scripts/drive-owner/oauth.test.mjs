import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OWNER_EMAIL,REDIRECT_URI,DRIVE_SCOPE,SetupError,readClient,oauthClient,authorization,checkState,connectOwner} from './oauth.mjs';
import {protect,unprotect} from './vault.mjs';

const config={clientId:'123-local.apps.googleusercontent.com',clientSecret:'synthetic-client-secret'};
function fakeClient({email=OWNER_EMAIL,verified=true,driveEmail=OWNER_EMAIL,scope=DRIVE_SCOPE,refresh='synthetic-refresh-token'}={}) {
  let calls=0;
  return {get calls(){return calls;},async getToken(options){calls++;assert.equal(options.codeVerifier,'pkce-verifier');
    assert.equal(options.redirect_uri,REDIRECT_URI);return {tokens:{refresh_token:refresh,id_token:'synthetic-id-token',scope}};},
    async verifyIdToken(options){assert.equal(options.audience,config.clientId);
      return {getPayload:()=>({email,email_verified:verified})};},setCredentials(){},
    async request(options){assert.equal(options.url,'https://www.googleapis.com/drive/v3/about');
      assert.equal(options.timeout,15000);return {data:{user:{emailAddress:driveEmail}}};},
  };
}
const complete=client=>connectOwner({client,config,code:'authorization-code',state:'expected-state',
  expectedState:'expected-state',codeVerifier:'pkce-verifier'});

test('client configuration requires Web type and the exact local callback',()=>{
  assert.deepEqual(readClient({web:{client_id:config.clientId,client_secret:config.clientSecret,redirect_uris:[REDIRECT_URI]}}),config);
  for(const input of [{installed:{}},{web:{client_id:config.clientId,client_secret:config.clientSecret,
    redirect_uris:['https://cermatify.com/']}},{web:{client_id:'invalid',client_secret:'secret',redirect_uris:[REDIRECT_URI]}}])
    assert.throws(()=>readClient(input),SetupError);
});
test('authorization uses minimal Drive scope, offline access, account hint, random state and S256 PKCE',async()=>{
  const client=oauthClient(config),first=await authorization(client),second=await authorization(client);
  const url=new URL(first.url);
  assert.equal(url.origin,'https://accounts.google.com');
  assert.equal(url.searchParams.get('redirect_uri'),REDIRECT_URI);
  assert.equal(url.searchParams.get('access_type'),'offline');
  assert.equal(url.searchParams.get('login_hint'),OWNER_EMAIL);
  assert.equal(url.searchParams.get('code_challenge_method'),'S256');
  assert.equal(url.searchParams.get('state'),first.state);
  assert(url.searchParams.get('scope').split(' ').includes(DRIVE_SCOPE));
  assert(!url.searchParams.get('scope').split(' ').includes('https://www.googleapis.com/auth/drive'));
  assert(!url.toString().includes(config.clientSecret));
  assert.notEqual(first.state,second.state);
  assert.notEqual(first.codeVerifier,second.codeVerifier);
});
test('invalid state is rejected before any token exchange',async()=>{
  for(const state of [null,'','wrong-state']) assert.throws(()=>checkState(state,'expected-state'),SetupError);
  const client=fakeClient();
  await assert.rejects(connectOwner({client,config,code:'code',state:'wrong-state',expectedState:'expected-state'}),SetupError);
  assert.equal(client.calls,0);
});
test('only a verified ID token and matching Drive owner can create the owner envelope',async()=>{
  const result=await complete(fakeClient());
  assert.equal(result.ownerEmail,OWNER_EMAIL);
  assert.equal(result.refreshToken,'synthetic-refresh-token');
  assert.equal(Object.hasOwn(result,'accessToken'),false);
  assert.equal(Object.hasOwn(result,'idToken'),false);
});
test('wrong email, unverified email, or mismatched Drive identity are denied',async()=>{
  for(const overrides of [{email:'another@example.com'},{verified:false},{driveEmail:'another@example.com'}])
    await assert.rejects(complete(fakeClient(overrides)),SetupError);
});
test('missing refresh token or declined Drive scope cannot be saved as a connection',async()=>{
  for(const overrides of [{refresh:''},{scope:'openid email'}])
    await assert.rejects(complete(fakeClient(overrides)),SetupError);
});
test('Windows DPAPI encrypts a synthetic credential envelope and decrypts for this user',
  {skip:process.platform!=='win32'},()=>{
    const original={ownerEmail:OWNER_EMAIL,refreshToken:'synthetic-private-refresh-token',clientSecret:'synthetic-private-secret'};
    const encrypted=protect(original);
    assert(!encrypted.includes(original.refreshToken));
    assert(!encrypted.includes(original.clientSecret));
    assert.deepEqual(unprotect(encrypted),original);
  });
