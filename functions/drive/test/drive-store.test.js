import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DriveStore} from '../drive-store.js';

test('foreign or publicly shared Drive files are never downloaded or deleted',async()=>{
  for(const changes of [{appProperties:{cermatifyNamespace:'someone-else'}},
    {permissions:[{type:'user',role:'owner'},{type:'anyone',role:'reader'}]},
    {appProperties:{cermatifyNamespace:'test-local',cermatifyRecord:'wrong-record'}}]) {
    const calls=[];
    const client={request:async options=>{calls.push(options);return {data:{id:'synthetic',size:'10',md5Checksum:'checksum',
      permissions:[{type:'user',role:'owner'}],appProperties:{cermatifyNamespace:'test-local',cermatifyRecord:'record'},...changes}};}};
    const store=new DriveStore(client,'test-local');
    await assert.rejects(store.remove({driveId:'synthetic',id:'record'}),error=>error.code==='drive-not-private');
    await assert.rejects(store.download({driveId:'synthetic',id:'record',sizeBytes:10,md5:'checksum'}),error=>error.code==='drive-not-private');
    assert.equal(calls.some(call=>call.method==='DELETE'||call.params?.alt==='media'),false);
  }
});
test('already missing files count as deleted without issuing a delete against another file',async()=>{
  let count=0;
  const store=new DriveStore({request:async()=>{count++;throw {response:{status:404}};}},'test-local');
  await store.remove({driveId:'synthetic',id:'record'});
  assert.equal(count,1);
});
test('a mismatched stored checksum blocks the media request',async()=>{
  const calls=[];
  const store=new DriveStore({request:async options=>{calls.push(options);return {data:{size:'10',md5Checksum:'modified',
    appProperties:{cermatifyNamespace:'test-local',cermatifyRecord:'record'},permissions:[{role:'owner'}]}};}},'test-local');
  await assert.rejects(store.download({driveId:'synthetic',id:'record',sizeBytes:10,md5:'original'}));
  assert.equal(calls.some(call=>call.params?.alt==='media'),false);
});
test('OAuth upload sessions cannot redirect the owner token to a foreign host',async()=>{
  const calls=[];
  const store=new DriveStore({request:async options=>{calls.push(options);return {headers:new Headers({location:'https://foreign.invalid/upload'})};}},'test-local');
  store.privateFolder=async()=>'synthetic-owned-folder';
  await assert.rejects(store.put({driveId:'synthetic',id:'record',name:'draft.pdf',mimeType:'application/pdf',sizeBytes:10,path:'unused'}));
  assert.equal(calls.length,1);assert.equal(calls[0].method,'POST');
});
