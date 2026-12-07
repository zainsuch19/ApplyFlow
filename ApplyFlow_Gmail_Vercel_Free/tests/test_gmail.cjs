const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const messages=[{id:'m1'},{id:'m2'}];
let activeEmail=null,stored=[],profileCalls=0;
const parsed=(id,body)=>({id,threadId:'t1',internalDate:'1793527200000',snippet:'Recruitment message',payload:{headers:[{name:'From',value:'"Acme Recruiting" <jobs@acme.com>'},{name:'Subject',value:id==='m1'?'Application for Software Engineer Intern at Acme received':'Interview invitation — Software Engineer Intern'}],mimeType:'text/plain',body:{data:Buffer.from(body).toString('base64url')}}});
const context={window:{APPLYFLOW_CONFIG:{GOOGLE_CLIENT_ID:'1234-abc.apps.googleusercontent.com'},ApplyFlowStore:{switchAccount:e=>{activeEmail=e},knownKeys:()=>new Set(stored.map(x=>x.message_key)),ingestGmail:m=>{stored.push(m);return {result:'created'}}}},
  Date,URL,TextDecoder,Uint8Array,atob:globalThis.atob,DOMParser:function(){},Set,Map,Promise,Error,Number,Object};
context.window.google={accounts:{oauth2:{initTokenClient:options=>({requestAccessToken:()=>options.callback({access_token:'fake',expires_in:3600})})}}};
context.google=context.window.google;
context.fetch=async u=>{
 const url=new URL(u);
 const body=url.pathname.endsWith('/profile')?{emailAddress:'user@gmail.com'}:
   url.pathname.endsWith('/messages')?{messages}:
   parsed(url.pathname.endsWith('/m1')?'m1':'m2',url.pathname.endsWith('/m1')?'Thank you for applying for the Software Engineer Intern position. We have received your application.':'We invite you to interview for the Software Engineer Intern position.');
 return {ok:true,status:200,json:async()=>body};
};
vm.createContext(context);
vm.runInContext(fs.readFileSync('static/gmail_client.js','utf8'),context);
(async()=>{
 const gmail=context.window.ApplyFlowGmail;
 assert.equal(gmail.isConfigured(),true);
 assert.equal(gmail.isConnected(),false);
 assert.equal(await gmail.connect(),'user@gmail.com');
 assert.equal(activeEmail,'user@gmail.com');
 assert.equal(gmail.isConnected(),true);
 const result=await gmail.sync(50,12);
 assert.equal(result.checked,2);assert.equal(result.created,2);assert.equal(stored.length,2);
 assert.equal(stored[0].body.includes('Thank you'),true);
 assert.equal(stored[0].subject.includes('Application'),true);
 assert.equal(stored[0].message_key,'gmail:m1');
 await gmail.disconnect();assert.equal(activeEmail,null);assert.equal(gmail.isConnected(),false);
 console.log('Simulated OAuth, Gmail profile, REST sync and disconnect passed');
})().catch(e=>{console.error(e);process.exit(1)});
