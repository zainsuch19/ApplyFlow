/** Browser-only ApplyFlow store; no application or Gmail message data is sent to this site server. */
(() => {
  'use strict';
  const GUEST_KEY = 'applyflow-guest-demo-v1';
  let key = GUEST_KEY;
  let email = null;
  const statuses = ['Applied','Assessment','Interview','Offer','Rejected','Withdrawn'];
  const weight = {Applied:1,Assessment:2,Interview:3,Offer:4,Rejected:5,Withdrawn:5};
  const originalFetch = window.fetch.bind(window);
  let memory = null;
  const now = () => new Date().toISOString();
  const before = days => new Date(Date.now() - days * 86400000).toISOString();
  const trim = (x,n=250) => String(x ?? '').replace(/\s+/g,' ').trim().slice(0,n);
  const normalize = x => trim(x).toLowerCase().replace(/[^a-z0-9]/g,'');
  const clone = x => JSON.parse(JSON.stringify(x));
  function seed(){
    const values = [
      ['Nvidia','Embedded Software Intern','Santa Clara, CA','Applied',2,'Applied through careers portal.'],
      ['Tesla','Controls Engineering Intern','Fremont, CA','Interview',11,'Preparing for first-round interview.'],
      ['Stripe','Software Engineering Intern','Remote','Assessment',9,'Assessment link received.'],
      ['Figma','Product Engineering Intern','New York, NY','Rejected',24,'Continuing the search.'],
      ['Notion','Frontend Engineering Intern','San Francisco, CA','Offer',19,'Reviewing the offer details.'],
      ['Duolingo','Machine Learning Intern','Pittsburgh, PA','Applied',5,'Waiting for an update.']
    ];
    const apps = values.map((v,i) => ({
      id:i+1,company:v[0],role:v[1],location:v[2],status:v[3],source:'demo',
      applied_at:before(v[4]),last_activity_at:before(Math.max(0,v[4] - (v[3]==='Applied'?0:3))),
      notes:v[5],confidence:1,needs_review:false,status_locked:false,
      created_at:before(v[4]),updated_at:before(Math.max(0,v[4]-3))
    }));
    const evt = (app,event_type,subject,days) => ({
      id:0,application_id:app.id,message_key:'demo:'+app.id+':'+event_type,
      thread_id:'',event_type,subject,sender:`${app.company} Recruiting <recruiting@example.com>`,
      snippet:`Fictional example email: ${subject}. This is a sample used for the ApplyFlow presentation.`,
      received_at:before(days),source:'demo'
    });
    const events = [
      evt(apps[1],'Applied','Application received — Controls Engineering Intern',11),
      evt(apps[1],'Interview','Interview invitation — Controls Engineering Intern',8),
      evt(apps[2],'Assessment','Complete your Software Engineering assessment',6),
      evt(apps[3],'Rejected','Update on your Product Engineering application',21),
      evt(apps[4],'Offer','Offer of employment — Frontend Engineering Intern',16)
    ].map((e,i)=>({...e,id:i+1}));
    return {nextApp:7,nextEvent:6,apps,events};
  }
  function load(){
    if(memory) return memory;
    try{
      const raw=localStorage.getItem(key);
      if(raw){const obj=JSON.parse(raw);if(obj&&Array.isArray(obj.apps)&&Array.isArray(obj.events)&&Number.isInteger(obj.nextApp)){memory=obj;return obj;}}
    }catch{}
    memory=email?{nextApp:1,nextEvent:1,apps:[],events:[]}:seed();save();return memory;
  }
  function save(){try{localStorage.setItem(key,JSON.stringify(memory));}catch{throw new Error('Browser storage is full or unavailable. Export your data, then free storage space.');}}
  function switchAccount(address){
    email = address ? String(address).toLowerCase().trim() : null;
    key = email ? `applyflow-account-v1:${email}` : GUEST_KEY;
    memory=null;
    load();
  }
  function eraseCurrent(){memory={nextApp:1,nextEvent:1,apps:[],events:[]};save();}
  function knownKeys(){return new Set(load().events.filter(e=>e.source==='gmail').map(e=>e.message_key));}
  function ingest(message,source='gmail'){
    const db=load(),subject=trim(message.subject,250),sender=trim(message.sender,250);
    const message_key=trim(message.message_key,200);
    if(!message_key)throw new Error('Email message ID missing.');
    if(db.events.some(e=>e.message_key===message_key))return {result:'duplicate'};
    const p=window.ApplyFlowClassifier.classifyEmail(subject,sender,message.body||'');
    if(!p)return {result:'skipped'};
    const t=now(),timestamp=trim(message.received_at,64)||t;
    const role=normalize(p.role),company=normalize(p.company);
    const candidates=db.apps.filter(a=>a.source!=='demo');
    let a=(message.thread_id&&source==='gmail')?db.events.filter(e=>e.thread_id===message.thread_id&&e.source==='gmail')
      .map(e=>db.apps.find(x=>x.id===e.application_id)).find(Boolean):null;
    if(!a && p.company!=='Company to review')a=candidates.find(x=>normalize(x.company)===company&&normalize(x.role)===role);
    if(!a && p.company!=='Company to review' && (p.role==='Role to review'||role)){
      const same=candidates.filter(x=>normalize(x.company)===company);
      if(same.length===1&&(p.role==='Role to review'||same[0].role==='Role to review'))a=same[0];
    }
    const result=a?'updated':'created';
    if(a){
      const oldTime=a.last_activity_at;
      if(a.role==='Role to review'&&p.role!=='Role to review')a.role=p.role;
      if(!a.status_locked && timestamp>=oldTime && (weight[p.event_type]>=weight[a.status]||['Offer','Rejected'].includes(p.event_type)))a.status=p.event_type;
      a.needs_review=Boolean(p.needs_review&&a.role==='Role to review');
      if(timestamp>oldTime)a.last_activity_at=timestamp;
      a.updated_at=t;
    }else{
      a={id:db.nextApp++,company:p.company,role:p.role,location:'',status:p.event_type,source,
        applied_at:timestamp,last_activity_at:timestamp,notes:'',confidence:p.confidence,needs_review:Boolean(p.needs_review),
        status_locked:false,created_at:t,updated_at:t};
      db.apps.push(a);
    }
    const id=db.nextEvent++;
    db.events.push({id,application_id:a.id,message_key,thread_id:trim(message.thread_id,100),
      event_type:p.event_type,subject,sender,snippet:trim(message.snippet||'',220),received_at:timestamp,source});
    save();return {result,application_id:a.id,prediction:p};
  }
  function fail(message,code=400){return {status:code,body:{error:message}};}
  function detail(db,a){
    const events=db.events.filter(e=>e.application_id===a.id).sort((x,y)=>y.received_at.localeCompare(x.received_at));
    return {...clone(a),event_count:events.length,events:clone(events)};
  }
  function list(db){return db.apps.slice().sort((a,b)=>b.last_activity_at.localeCompare(a.last_activity_at)||b.id-a.id).map(a=>{
    const x=detail(db,a);delete x.events;return x;
  });}
  function metrics(db){
    const counts=Object.fromEntries(statuses.map(s=>[s,0]));
    for(const a of db.apps){counts[a.status]=(counts[a.status]||0)+1;}
    const total=db.apps.length;
    return {total,active:counts.Applied+counts.Assessment+counts.Interview,interviews:counts.Interview,
      offers:counts.Offer,response_rate:total?Math.round(100*(total-counts.Applied)/total):0,
      by_status:counts,email_events:db.events.length,review_count:db.apps.filter(a=>a.needs_review).length};
  }
  function valid(data){
    const company=trim(data?.company,90),role=trim(data?.role,120);
    if(!company || !role)throw new Error('Company and role are required.');
    const status=data.status || 'Applied';
    if(!statuses.includes(status))throw new Error('Choose a valid application status.');
    const applied_at=trim(data.applied_at,64)||now();
    if(Number.isNaN(Date.parse(applied_at)))throw new Error('Invalid application date.');
    return {company,role,status,location:trim(data.location,100),notes:trim(data.notes,2000),applied_at};
  }
  async function process(path,method,data){
    const db=load();
    const detailMatch=path.match(/^\/api\/applications\/(\d+)$/);
    if(path==='/api/bootstrap'&&method==='GET')return {body:{stats:metrics(db),gmail_connected:!!window.ApplyFlowGmail?.isConnected(),gmail_configured:!!window.ApplyFlowGmail?.isConfigured(),statuses}};
    if(path==='/api/applications'&&method==='GET')return {body:{applications:list(db)}};
    if(detailMatch){
      const app=db.apps.find(a=>a.id===Number(detailMatch[1]));
      if(!app)return fail('Application not found.',404);
      if(method==='GET')return {body:{application:detail(db,app)}};
      if(method==='PUT'){
        try{Object.assign(app,valid(data));}catch(e){return fail(e.message);}
        app.needs_review=false;app.status_locked=Boolean(data.status_locked);app.updated_at=now();
        save();return {body:{ok:true}};
      }
      if(method==='DELETE'){
        db.apps=db.apps.filter(a=>a.id!==app.id);
        db.events=db.events.filter(e=>e.application_id!==app.id);
        save();return {body:{ok:true}};
      }
    }
    if(path==='/api/applications'&&method==='POST'){
      let values;try{values=valid(data);}catch(e){return fail(e.message);}
      const t=now();const id=db.nextApp++;
      db.apps.push({id,...values,source:'manual',last_activity_at:values.applied_at,
        confidence:1,needs_review:false,status_locked:true,created_at:t,updated_at:t});
      save();return {status:201,body:{id}};
    }
    if(path==='/api/activity'&&method==='GET'){
      const events=db.events.slice().sort((a,b)=>b.received_at.localeCompare(a.received_at)).slice(0,75)
        .map(e=>{const a=db.apps.find(a=>a.id===e.application_id);return {...e,company:a?.company||'',role:a?.role||''};});
      return {body:{events}};
    }
    if(path==='/api/demo'&&method==='POST'){
      if(db.apps.some(a=>a.source==='demo'))return {body:{added:0,message:'Demo applications are already loaded.'}};
      const records=seed();const idmap=new Map();
      for(const a of records.apps){const id=db.nextApp++;idmap.set(a.id,id);db.apps.push({...a,id});}
      for(const e of records.events){db.events.push({...e,id:db.nextEvent++,application_id:idmap.get(e.application_id),message_key:`demo:${db.nextEvent}:${e.event_type}`});}
      save();return {body:{added:records.apps.length,message:`${records.apps.length} sample applications loaded.`}};
    }
    if(path==='/api/demo'&&method==='DELETE'){
      const removed=db.apps.filter(a=>a.source==='demo');const ids=new Set(removed.map(a=>a.id));
      db.apps=db.apps.filter(a=>!ids.has(a.id));db.events=db.events.filter(e=>!ids.has(e.application_id));
      save();return {body:{deleted:removed.length}};
    }
    if(path==='/api/preview'&&method==='POST'){
      if(!trim(data?.subject)||!trim(data?.sender))return fail('Enter an email subject and sender.');
      return {body:{prediction:window.ApplyFlowClassifier.classifyEmail(data.subject,data.sender,data.body||'')}};
    }
    if(path==='/api/import-email'&&method==='POST'){
      if(!trim(data?.subject)||!trim(data?.sender))return fail('Enter an email subject and sender.');
      const result=ingest({message_key:'pasted:'+crypto.randomUUID(),sender:data.sender,subject:data.subject,
        body:String(data.body||'').slice(0,10000),snippet:trim(data.body,220),received_at:now()},'pasted');
      if(result.result==='skipped')return fail('No application update detected. Try a clearer example.',422);
      return {body:{result}};
    }
    if(path==='/api/disconnect'&&method==='POST')return fail('Use the Disconnect Gmail button.',400);
    return fail('Unsupported demo action.',404);
  }
  window.ApplyFlowStore={switchAccount,eraseCurrent,knownKeys,ingestGmail:message=>ingest(message,'gmail'),getAccount:()=>email};
  window.applyflowDemoExport=()=>{
    const cols=['company','role','location','status','source','applied_at','last_activity_at','notes','needs_review'];
    const safe=v=>{let str=String(v??'');if(/^[=+\-@\t\r\n]/.test(str))str="'"+str;return '"'+str.replace(/"/g,'""')+'"';};
    const rows=[cols,...list(load()).map(a=>cols.map(k=>a[k]))];
    const csv=rows.map(row=>row.map(safe).join(',')).join('\r\n');
    const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download='applyflow-applications.csv';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  window.fetch=async (resource,options={})=>{
    const url=typeof resource==='string'?resource:(resource?.url||'');
    const parsed=new URL(url,window.location.origin);
    if(parsed.origin!==window.location.origin || !parsed.pathname.startsWith('/api/'))
      return originalFetch(resource,options);
    const method=(options.method||'GET').toUpperCase();let payload;
    if(options.body){try{payload=JSON.parse(options.body);}catch{payload={};}}
    try{
      const result=await process(parsed.pathname,method,payload);
      return new Response(JSON.stringify(result.body),{status:result.status||200,headers:{'Content-Type':'application/json'}});
    }catch(err){return new Response(JSON.stringify({error:err.message||'Could not save data in this browser.'}),{status:500,headers:{'Content-Type':'application/json'}});}
  };
})();
