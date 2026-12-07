const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const kv=new Map();const context={window:{location:{origin:'https://example.vercel.app'}},Response,URL,crypto:globalThis.crypto,
  localStorage:{getItem:k=>kv.get(k)||null,setItem:(k,v)=>kv.set(k,v)},Date,Set,Map,JSON,console};
context.window.fetch=async()=>{throw Error('No network expected')};
context.window.ApplyFlowGmail={isConnected:()=>false,isConfigured:()=>false};
vm.createContext(context);
vm.runInContext(fs.readFileSync('static/email_classifier.js','utf8'),context);
vm.runInContext(fs.readFileSync('static/local_store.js','utf8'),context);
async function api(path,method='GET',data){let result=await context.window.fetch(path,{method,body:data&&JSON.stringify(data)});return {status:result.status,body:await result.json()};}
(async()=>{
  let base=await api('/api/applications');assert.equal(base.body.applications.length,6,'demo seed');
  context.window.ApplyFlowStore.switchAccount('test@gmail.com');
  base=await api('/api/applications');assert.equal(base.body.applications.length,0,'new email starts empty');
  let result=context.window.ApplyFlowStore.ingestGmail({message_key:'gmail:mail1',thread_id:'thread1',sender:'"Acme Recruiting" <jobs@acme.com>',subject:'Application for Software Engineer Intern at Acme received',body:'Thank you for applying for the Software Engineer Intern position at Acme. We have received your application.',snippet:'We received your application',received_at:new Date('2026-11-01T10:00:00Z').toISOString()});
  assert.equal(result.result,'created');
  assert.equal(context.window.ApplyFlowStore.knownKeys().size,1);
  assert.equal(context.window.ApplyFlowStore.ingestGmail({message_key:'gmail:mail1'}).result,'duplicate');
  result=context.window.ApplyFlowStore.ingestGmail({message_key:'gmail:mail2',thread_id:'thread1',sender:'"Acme Recruiting" <jobs@acme.com>',subject:'Interview invitation — Software Engineer Intern',body:'We invite you to interview for the Software Engineer Intern position.',received_at:'2026-11-08T10:00:00Z'});
  assert.equal(result.result,'updated');
  base=await api('/api/applications');assert.equal(base.body.applications.length,1);assert.equal(base.body.applications[0].status,'Interview');
  const id=base.body.applications[0].id;
  result=await api('/api/applications/'+id,'PUT',{company:'Acme',role:'Software Engineer Intern',status:'Offer',applied_at:'2026-11-01',status_locked:true});
  assert.equal(result.status,200);
  result=context.window.ApplyFlowStore.ingestGmail({message_key:'gmail:mail3',thread_id:'thread1',sender:'"Acme" <jobs@acme.com>',subject:'We regret to inform you',body:'We regret to inform you that we will not proceed with your application for Software Engineer Intern.',received_at:'2026-11-10T10:00:00Z'});
  assert.equal(result.result,'updated');
  base=await api('/api/applications');assert.equal(base.body.applications[0].status,'Offer','manual status lock');
  context.window.ApplyFlowStore.switchAccount('different@gmail.com');base=await api('/api/applications');assert.equal(base.body.applications.length,0,'account isolation');
  context.window.ApplyFlowStore.switchAccount('test@gmail.com');base=await api('/api/applications');assert.equal(base.body.applications[0].status,'Offer','persistence');
  context.window.ApplyFlowStore.eraseCurrent();base=await api('/api/applications');assert.equal(base.body.applications.length,0,'erase');
  console.log('Store passed account isolation, dedupe, status updates, status lock, persistence and erasure');
})().catch(err=>{console.error(err);process.exit(1)});
