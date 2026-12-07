const state = {
  autoSync: (()=>{try{return localStorage.getItem('applyflow-auto-sync') !== 'off';}catch{return true;}})(),
  syncMonths: (()=>{try{const n=Number(localStorage.getItem('applyflow-sync-months'));return [3,6,12,18,24].includes(n)?n:12;}catch{return 12;}})(),
  syncLimit: (()=>{try{const n=Number(localStorage.getItem('applyflow-sync-limit'));return [50,100,200,400].includes(n)?n:200;}catch{return 200;}})(),
  view: 'dashboard', apps: [], events: [], stats: null,
  connected: false, configured: false, search: '', filter: 'All', busy: false
};
const STATUS = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
const ICONS = {
  'layout-dashboard':'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  'briefcase-business':'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c4 3 14 3 18 0"/>',
  activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  settings:'<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19.4 15 .1.1 1.3 1-.9 1.8-1.6-.4a8 8 0 0 1-1.4.8l-.4 1.6h-2l-.5-1.6a8 8 0 0 1-1.6-.1l-1.2 1.2-1.7-1-.1-1.7a8 8 0 0 1-1.1-1.2l-1.6.3-.9-1.8 1.3-1a8 8 0 0 1 0-1.7l-1.3-1 .9-1.8 1.6.3a8 8 0 0 1 1.1-1.1l.1-1.7 1.7-1 1.2 1.2a8 8 0 0 1 1.6-.1l.5-1.6h2l.4 1.6a8 8 0 0 1 1.4.8l1.6-.4.9 1.8-1.3 1a8 8 0 0 1 .3 1.7Z" transform="translate(-1,0) scale(.95)"/>',
  sparkles:'<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM19 17l.7 2.3L22 20l-2.3.7L19 23l-.7-2.3L16 20l2.3-.7L19 17Z"/>',
  'shield-check':'<path d="m12 22 7-4V6l-7-3-7 3v12l7 4Z"/><path d="m9 12 2 2 4-4"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  sync:'<path d="M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  'check-circle':'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  'calendar-days':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/>',
  'trending-up':'<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
  'eye':'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  pencil:'<path d="m3 21 4.5-1 12-12-3.5-3.5L4 16.5 3 21ZM14 6l3.5 3.5"/>',
  x:'<path d="M5 5 19 19M19 5 5 19"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  inbox:'<path d="M4 4h16l2 11v5H2v-5L4 4Z"/><path d="M2 15h6l1 3h6l1-3h6"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6"/>',
  link:'<path d="M9 15 15 9M11 7l2-2a4 4 0 0 1 6 6l-2 2M13 17l-2 2a4 4 0 0 1-6-6l2-2"/>',
  'file-text':'<path d="M6 3h8l4 4v14H6V3ZM14 3v5h4M9 12h6M9 16h6"/>',
  alert:'<path d="m12 3 10 18H2L12 3ZM12 9v5M12 18h.01"/>',
  'arrow-up-right':'<path d="M7 17 17 7M7 7h10v10"/>',
  filter:'<path d="M4 7h16M7 12h10M10 17h4"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
};
const ico = (name, size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS['check-circle']}</svg>`;
function setIcons(root=document){root.querySelectorAll('[data-icon]').forEach(node => {node.innerHTML=ico(node.dataset.icon);});}
const h = val => String(val ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const formatDate = (val, options={month:'short',day:'numeric',year:'numeric'}) => {
  if (!val) return '—';
  const d = new Date(val.length === 10 ? `${val}T12:00:00` : val);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, options);
};
const relative = val => {
  if(!val) return '—'; const n=new Date(val.length===10?`${val}T12:00:00`:val).getTime(); if(!Number.isFinite(n))return '—';
  const d=Math.max(0,Math.floor((Date.now()-n)/86400000));
  return d===0?'Today':d===1?'Yesterday':d<7?`${d} days ago`:formatDate(val,{month:'short',day:'numeric'});
};
const logoClass = name => `tone${Math.abs([...name].reduce((a,c)=>a+c.charCodeAt(0),0))%5}`;
const initials = name => (name||'?').split(/[\s\-]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('').slice(0,2);
const badge = status => `<span class="status-badge status-${h(status)}">${h(status)}</span>`;
const sourceName = source => source === 'gmail'?'Gmail':source==='pasted'?'Email paste':source==='demo'?'Demo':'Manual';
const statusOptions = (value) => STATUS.map(s=>`<option value="${s}" ${value===s?'selected':''}>${s}</option>`).join('');
function toast(msg, error=false) {
  const root=document.querySelector('#toast-root');const el=document.createElement('div');el.className=`toast ${error?'error':''}`;el.textContent=msg;root.appendChild(el);
  setTimeout(()=>el.remove(),4700);
}
async function api(path, method='GET', data) {
  const opts={method,headers:{}};
  if(data!==undefined){opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(data);}
  let res;
  try{res=await fetch(path,opts);}catch(err){throw new Error('Cannot reach the email-classification service. Try again shortly.');}
  let json={};try{json=await res.json();}catch{}
  if(!res.ok)throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}
async function refresh(){
  const [a,e,b]=await Promise.all([api('/api/applications'),api('/api/activity'),api('/api/bootstrap')]);
  state.apps=a.applications;state.events=e.events;state.stats=b.stats;state.connected=b.gmail_connected;state.configured=b.gmail_configured;
  document.querySelector('#sidebar-count').textContent=state.apps.length;
  const chip=document.querySelector('#gmail-chip');chip.classList.remove('connected');
  if(state.connected)chip.classList.add('connected');
  chip.innerHTML='<span class="status-dot"></span> '+(state.connected?'Gmail: '+h(window.ApplyFlowGmail.getEmail()):'Gmail not connected');
  render();
}
const heading = (eyebrow,title,desc,actions='') => `<div class="page-header"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p>${desc}</p></div><div class="header-actions">${actions}</div></div>`;
const addBtn = `<button class="btn btn-primary" data-action="open-add">${ico('plus')} Add application</button>`;
const syncBtn = `<button class="btn btn-secondary" data-action="sync">${ico('sync')} Sync Gmail</button>`;
const empty = (filtered=false) => `<div class="empty-state"><span class="empty-icon">${ico(filtered?'search':'inbox',26)}</span><h3>${filtered?'No matching applications':'Your applications will appear here'}</h3><p>${filtered?'Try another search or status filter.':'Start by adding an application, connecting Gmail, or loading sample data to explore the dashboard.'}</p><div class="empty-actions">${filtered?'<button class="btn btn-secondary btn-sm" data-action="clear-filters">Clear filters</button>':`<button class="btn btn-primary btn-sm" data-action="open-add">${ico('plus',14)} Add application</button><button class="btn btn-secondary btn-sm" data-action="demo">Explore with demo data</button>`}</div></div>`;
function statCard(title,value,caption,icon,featured=false){return `<article class="stat-card ${featured?'featured':''}"><p class="stat-title">${title}${ico(icon,18)}</p><div class="stat-value">${value}</div><p class="stat-caption">${caption}</p></article>`;}
function pipeline(){
  const s=state.stats||{by_status:{},total:0};
  return `<section class="panel"><div class="panel-title-row"><div><h2>Application pipeline</h2><p class="panel-sub">Where things stand across your search</p></div>${ico('trending-up',19)}</div>${STATUS.map(x=>{
    const n=s.by_status[x]||0; const pct=s.total?100*n/s.total:0;
    return `<div class="pipeline-line"><span class="pipeline-label">${x}</span><span class="bar-track"><span class="bar-fill palette-${x}" style="width:${pct}%"></span></span><span class="pipeline-number">${n}</span></div>`;
  }).join('')}<p class="pipeline-foot">${s.total?s.total+' tracked opportunities':'Add an application to see your pipeline'} · Correct any email prediction from the application details.</p></section>`;
}
function activityPreview(limit=4){
  const list=state.events.slice(0,limit);
  return `<section class="panel"><div class="panel-title-row"><div><h2>Recent email activity</h2><p class="panel-sub">Updates found in your inbox</p></div><button class="text-link" data-nav="activity">View all →</button></div><div class="activity-list">${list.length?list.map(e=>`<div class="activity-item"><span class="activity-symbol">${ico(e.event_type==='Interview'?'calendar-days':e.event_type==='Rejected'?'alert':'mail',16)}</span><div><strong>${h(e.company)} · ${h(e.event_type)}</strong><p>${h(e.subject)}</p></div><time>${relative(e.received_at)}</time></div>`).join(''):`<div class="empty-state" style="padding:29px 10px"><span class="empty-icon">${ico('mail')}</span><h3>No email activity yet</h3><p>Gmail updates and emails you paste will show up here.</p></div>`}</div></section>`;
}
function filteredApps(limit=Infinity){return state.apps.filter(a=>{
  const q=state.search.toLowerCase(); return (state.filter==='All'||a.status===state.filter||state.filter==='Needs review'&&a.needs_review)
    &&[a.company,a.role,a.location,a.status].some(v=>String(v||'').toLowerCase().includes(q));
}).slice(0,limit);}
function rows(apps){return apps.map(a=>`<tr>
  <td><div class="cell-company"><span class="company-logo ${logoClass(a.company)}">${h(initials(a.company))}</span><span class="company-details"><strong>${h(a.role)}${a.needs_review?'<span class="review-dot" title="Needs review"> ✦</span>':''}</strong><small>${h(a.company)}</small></span></div></td>
  <td>${badge(a.status)}</td><td><span class="source-badge">${sourceName(a.source)}</span></td><td>${formatDate(a.applied_at,{month:'short',day:'numeric',year:'numeric'})}</td><td>${relative(a.last_activity_at)}</td>
  <td><div class="table-actions"><button class="table-action" title="View details" aria-label="View application details" data-action="detail" data-id="${a.id}">${ico('eye',15)}</button><button class="table-action" title="Edit" aria-label="Edit application" data-action="edit" data-id="${a.id}">${ico('pencil',15)}</button></div></td></tr>`).join('');}
function appTable(apps){return `<div class="table-scroll"><table><thead><tr><th>Position / company</th><th>Status</th><th>Source</th><th>Applied on</th><th>Last activity</th><th></th></tr></thead><tbody data-app-body>${apps.length?rows(apps):''}</tbody></table></div>${apps.length?'':empty(state.search!==''||state.filter!=='All')}`;}
function overview(){
  const s=state.stats||{total:0,active:0,interviews:0,offers:0,response_rate:0};
  return heading('YOUR WORKSPACE','Your next chapter, organized.','One place to keep track of every opportunity and every next step.',addBtn)+
    `<div class="hero-banner"><div><h2>Make every application count ${ico('sparkles',19)}</h2><p>Stop digging through confirmation emails. Your applications, updates, and progress stay together in one simple workspace.</p></div><button class="btn" data-action="${state.connected?'sync':'settings'}">${ico(state.connected?'sync':'mail')} ${state.connected?'Sync your inbox':'Connect Gmail'}</button></div>`+
    `<div class="stat-grid">${statCard('Total applications',s.total,'Every opportunity, one view','briefcase-business',true)}${statCard('Active applications',s.active,'Still in the running','activity')}${statCard('Interviews',s.interviews,'Currently at interview stage','calendar-days')}${statCard('Offers received',s.offers,'Your wins so far','check-circle')}</div>`+
    `<div class="dashboard-grid">${pipeline()}${activityPreview()}</div>`+
    `<div class="section-head"><div><h2>Latest applications</h2><p>Your most recently updated opportunities</p></div><button class="text-link" data-nav="applications">View all applications →</button></div><section class="panel table-panel">${appTable(state.apps.slice(0,5))}</section>`;
}
function applicationsPage(){
  return heading('APPLICATION MANAGER','All applications','Search, filter, and manage every opportunity without a spreadsheet.',`<button class="btn btn-secondary" data-action="export">${ico('download')} Export CSV</button>${addBtn}`)+
    `<section class="panel table-panel"><div class="table-tools"><div class="search-wrap">${ico('search')}<input id="application-search" class="search-input" type="search" placeholder="Search companies or roles..." value="${h(state.search)}" autocomplete="off" aria-label="Search applications" /></div><div class="header-actions"><span id="filtered-count" class="small-note">${filteredApps().length} applications</span><select id="status-filter" class="filter-select" aria-label="Filter by status"><option value="All">All statuses</option><option value="Needs review" ${state.filter==='Needs review'?'selected':''}>Needs review</option>${STATUS.map(s=>`<option value="${s}" ${state.filter===s?'selected':''}>${s}</option>`).join('')}</select></div></div><div id="app-table-container">${appTable(filteredApps())}</div></section>`;
}
function renderAppRows(){
  const container=document.getElementById('app-table-container');if(!container)return;
  const current=filteredApps(); container.innerHTML=appTable(current);
  const count=document.getElementById('filtered-count');if(count)count.textContent=`${current.length} application${current.length===1?'':'s'}`;
}
function activityPage(){
  return heading('YOUR INBOX, SIMPLIFIED','Email activity','See which recruiting emails were recognized and linked to applications.',`<button class="btn btn-secondary" data-nav="settings">${ico('mail')} Email detector</button>`)+
    `<section class="panel"><div class="panel-title-row"><div><h2>Recognized updates</h2><p class="panel-sub">${state.events.length} recent events · Email bodies are not saved</p></div>${ico('activity',20)}</div>${state.events.length?state.events.map(e=>`<div class="activity-item" style="padding:17px 0"><span class="activity-symbol">${ico(e.event_type==='Interview'?'calendar-days':e.event_type==='Offer'?'check-circle':'mail')}</span><div style="flex:1;min-width:0"><strong>${h(e.company)} · ${h(e.role)} ${badge(e.event_type)}</strong><p>${h(e.subject)}</p><p>From: ${h(e.sender)}</p><button class="text-link" data-action="detail" data-id="${e.application_id}">View application ${ico('arrow-up-right',12)}</button></div><time>${formatDate(e.received_at,{month:'short',day:'numeric'})}</time></div>`).join(''):empty()}</section>`;
}
function settingsPage(){
  const email=window.ApplyFlowGmail.getEmail();
  const googleActions=state.connected
    ? `<button class="btn btn-primary" data-action="sync">${ico('sync')} Sync Gmail now</button><button class="btn btn-secondary" data-action="disconnect">Disconnect Gmail</button>`
    : `<button class="btn btn-primary" data-action="connect">${ico('mail')} Connect my Gmail</button>`;
  const configHelp=state.configured?'':`<div class="callout">Gmail setup is not complete. In <code>static/config.js</code>, enter your public Google OAuth Web Client ID, redeploy, and add this website's full origin to Google Cloud → Clients → Authorized JavaScript origins.</div>`;
  return heading('GMAIL & CLASSIFICATION','Connect your inbox','Read-only Gmail syncing directly in your browser, with no cloud database.',`<button class="btn btn-secondary" data-action="export">${ico('download')} Export CSV</button>`)+
  `<div class="settings-grid"><div class="panel settings-card"><div class="settings-heading"><span class="settings-icon">${ico('mail',22)}</span><div><h2>Google Gmail</h2><p>${state.connected?'Connected as '+h(email):'Not connected'}</p></div></div>
    ${configHelp}
    <div class="callout">${state.connected?'Your Gmail is connected in this browser tab. Press Sync Gmail to import recognized job and internship updates.':'Connect Gmail to scan application confirmations, interview invitations, assessments, offers, and rejections. Your inbox is not uploaded to an ApplyFlow backend.'}</div>
    <div class="settings-actions">${googleActions}</div>
    <div class="divider"></div><div class="settings-heading"><span class="settings-icon">${ico('sync',20)}</span><div><h2>Inbox scanning</h2><p>Automatically checks while this tab is open</p></div></div>
    <div class="check-row"><input type="checkbox" id="auto-sync" ${state.autoSync?'checked':''}><label for="auto-sync">Recheck Gmail every 15 minutes while the website is open and my Google access token is valid</label></div>
    <div class="field"><label for="sync-months">Search period</label><select class="select" id="sync-months">${[3,6,12,18,24].map(n=>`<option value="${n}" ${state.syncMonths===n?'selected':''}>Past ${n} months</option>`).join('')}</select></div>
    <div class="field"><label for="sync-limit">Maximum candidate emails per sync</label><select class="select" id="sync-limit">${[50,100,200,400].map(n=>`<option value="${n}" ${state.syncLimit===n?'selected':''}>${n} emails</option>`).join('')}</select></div>
    <div class="divider"></div><div class="settings-heading"><span class="settings-icon">${ico('lock',20)}</span><div><h2>Privacy and storage</h2><p>Stored on this browser, separated by Gmail address</p></div></div>
    <p class="help-text">Google access tokens stay in memory and expire. ApplyFlow saves only application details, recruiting email subjects, senders, short snippets, and message IDs in this browser's local storage. Email bodies are processed in your browser and not saved. Clearing browser data deletes your tracker; export a CSV first. No device-to-device sync or background email monitoring is provided.</p>
    <p class="small-note">Your Gmail permission is read-only. Revoking permission: <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google Account connections</a>. Google OAuth Testing access is limited to approved test users. Public use requires Google's restricted-scope verification.</p>
    <div class="settings-actions"><button class="btn btn-danger" data-action="erase-workspace">Erase this workspace's browser data</button></div>
    </div><div class="panel settings-card"><div class="settings-heading"><span class="settings-icon">${ico('sparkles',21)}</span><div><h2>Test the email detector</h2><p>Rule-based classification, entirely in your browser</p></div></div>
    <p class="help-text">You can also paste a sample email below to see the detection logic without connecting Gmail.</p>
    <div class="field"><label for="preview-sender">From</label><input id="preview-sender" class="input" value='"Acme Recruiting" &lt;jobs@acme.com&gt;' maxlength="250"></div>
    <div class="field"><label for="preview-subject">Subject</label><input id="preview-subject" class="input" value="Application for Software Engineer Intern at Acme received" maxlength="250"></div>
    <div class="field"><label for="preview-body">Email text</label><textarea id="preview-body" class="textarea" maxlength="10000">Hi! Thank you for applying for the Software Engineer Intern position at Acme. We have received your application and will be in touch soon.</textarea></div>
    <div class="settings-actions"><button class="btn btn-primary" data-action="preview">${ico('sparkles')} Analyze email</button><button class="btn btn-secondary" data-action="paste-import">${ico('plus')} Import this email</button></div><div id="preview-results"></div>
    <div class="divider"></div><div class="settings-heading"><span class="settings-icon">${ico('briefcase-business',20)}</span><div><h2>Presentation data</h2><p>Optional fictional applications for showing the dashboard</p></div></div>
    <div class="settings-actions"><button class="btn btn-secondary" data-action="demo">Load fictional applications</button><button class="btn btn-danger" data-action="clear-demo">Remove fictional applications</button></div>
    </div></div>`;
}
function render(){
  document.querySelectorAll('[data-nav]').forEach(n=>n.classList.toggle('active',n.dataset.nav===state.view));
  const labels={dashboard:'Overview',applications:'Applications',activity:'Email activity',settings:'Settings & Gmail'};
  document.getElementById('current-page').textContent=labels[state.view];
  document.getElementById('main-content').innerHTML=state.view==='dashboard'?overview():state.view==='applications'?applicationsPage():state.view==='activity'?activityPage():settingsPage();
}
function modal(title,sub,body,actions){
  document.getElementById('overlay-root').innerHTML=`<div class="modal-backdrop" data-backdrop><div class="modal" role="dialog" aria-modal="true" aria-label="${h(title)}"><div class="modal-head"><div><h2>${h(title)}</h2><p class="modal-sub">${h(sub)}</p></div><button class="icon-only" data-action="close" aria-label="Close">${ico('x')}</button></div>${body}${actions}</div></div>`;
}
function close(){document.getElementById('overlay-root').innerHTML='';}
function appForm(a=null){
  const values=a||{company:'',role:'',location:'',status:'Applied',applied_at:new Date().toISOString().slice(0,10),notes:'',status_locked:true};
  modal(a?'Edit application':'Add an application',a?'Keep your details and status up to date.':'Track an opportunity manually in a few seconds.',
  `<form id="application-form" data-id="${a?a.id:''}"><div class="form-row"><div class="field"><label for="company">Company *</label><input class="input" name="company" id="company" value="${h(values.company)}" maxlength="90" required placeholder="e.g. Tesla"></div><div class="field"><label for="role">Position *</label><input class="input" name="role" id="role" value="${h(values.role)}" maxlength="120" required placeholder="e.g. Software Engineer Intern"></div></div>
  <div class="form-row"><div class="field"><label for="location">Location</label><input class="input" name="location" id="location" maxlength="100" value="${h(values.location)}" placeholder="e.g. Remote"></div><div class="field"><label for="status">Current status</label><select class="select" name="status" id="status">${statusOptions(values.status)}</select></div></div>
  <div class="field"><label for="applied_at">Application date</label><input class="input" name="applied_at" id="applied_at" type="date" value="${h(values.applied_at.slice(0,10))}" required></div>
  <div class="field"><label for="notes">Notes</label><textarea class="textarea" name="notes" id="notes" maxlength="2000" placeholder="Recruiter, deadlines, interview prep, follow-up reminders...">${h(values.notes)}</textarea></div>
  ${a?`<div class="check-row"><input type="checkbox" id="status_locked" name="status_locked" ${a.status_locked?'checked':''}><label for="status_locked">Keep my manually chosen status (Gmail sync won't change it). Uncheck to allow future email updates to change it.</label></div>`:''}
  <div class="modal-actions">${a?`<button type="button" class="btn btn-danger" data-action="delete" data-id="${a.id}" style="margin-right:auto">${ico('trash')} Delete</button>`:''}<button type="button" class="btn btn-secondary" data-action="close">Cancel</button><button type="submit" class="btn btn-primary">${a?'Save changes':'Add application'}</button></div></form>`,'');
  setTimeout(()=>document.getElementById('company')?.focus(),30);
}
async function detail(id){
  try{
    const {application:a}=await api(`/api/applications/${id}`);
    const timeline=a.events.length?a.events.map(e=>{
      const link=e.source==='gmail'&&/^[\w-]+$/.test(e.thread_id)?`<a href="https://mail.google.com/mail/u/0/#all/${encodeURIComponent(e.thread_id)}" target="_blank" rel="noopener noreferrer">Open thread in Gmail ${ico('arrow-up-right',12)}</a>`:'';
      return `<div class="timeline-event"><h4>${h(e.event_type)} · ${h(e.subject)}</h4><time>${formatDate(e.received_at)}</time><p>${h(e.snippet)}</p>${link}</div>`;
    }).join(''):`<p class="small-note">No linked emails yet. Manual and demo applications may not have an email history.</p>`;
    document.getElementById('overlay-root').innerHTML=`<div class="detail-overlay" data-backdrop><aside class="detail-drawer" role="dialog" aria-modal="true" aria-label="Application details"><div class="detail-top"><span class="eyebrow" style="margin:0">APPLICATION DETAILS</span><button class="icon-only" data-action="close" aria-label="Close">${ico('x')}</button></div><div class="detail-identity"><span class="company-logo ${logoClass(a.company)}">${h(initials(a.company))}</span><div><h2>${h(a.role)}</h2><p>${h(a.company)}${a.location?' · '+h(a.location):''}</p></div></div>${badge(a.status)}${a.needs_review?`<div class="review-label">${ico('alert',15)} We couldn't fully identify the company or role. Please edit to confirm.</div>`:''}
      <div class="detail-meta"><div class="meta-block"><small>Applied on</small><strong>${formatDate(a.applied_at)}</strong></div><div class="meta-block"><small>Source</small><strong>${sourceName(a.source)}</strong></div><div class="meta-block"><small>Last update</small><strong>${relative(a.last_activity_at)}</strong></div><div class="meta-block"><small>Email updates</small><strong>${a.event_count}</strong></div></div>
      <button class="btn btn-primary" data-action="edit" data-id="${a.id}">${ico('pencil')} Edit application</button>
      <section class="detail-section"><h3>Your notes</h3><p class="detail-note">${h(a.notes||'No notes yet. Use Edit application to add your interview prep, reminders, and other details.')}</p>${a.status_locked?'<p class="small-note">Status is manually locked. You can unlock it when editing.</p>':''}</section>
      <section class="detail-section"><h3>Email timeline</h3><div class="timeline">${timeline}</div></section></aside></div>`;
  }catch(err){toast(err.message,true);}
}
async function runSync(){
  if(!window.ApplyFlowGmail.isConnected()){state.view='settings';await refresh();toast('Connect Gmail in Settings to start or resume syncing.');return;}
  if(state.busy)return;state.busy=true;
  const limit=state.syncLimit,months=state.syncMonths;
  toast(`Checking up to ${limit} matching emails...`);
  try{
    const c=await window.ApplyFlowGmail.sync(limit,months);
    await refresh();
    toast(`Sync complete: ${c.created} new, ${c.updated} updated, ${c.duplicate} already tracked, ${c.skipped} unrelated. (${c.checked} checked)`);
  }catch(err){await refresh();toast(err.message,true);}finally{state.busy=false;}
}
async function actionClick(event){
  const nav=event.target.closest('[data-nav]');
  if(nav){state.view=nav.dataset.nav;state.search='';state.filter='All';close();document.getElementById('sidebar').classList.remove('open');render();window.scrollTo(0,0);return;}
  const btn=event.target.closest('[data-action]');if(!btn)return;
  const action=btn.dataset.action,id=Number(btn.dataset.id);
  if(action==='open-add')appForm();
  else if(action==='close')close();
  else if(action==='detail')await detail(id);
  else if(action==='edit'){
    const app=state.apps.find(a=>a.id===id);if(app)appForm(app);
  }
  else if(action==='delete'){
    if(!confirm('Delete this application and its saved email history from ApplyFlow? This will not delete Gmail emails.'))return;
    try{await api(`/api/applications/${id}`,'DELETE',{});close();await refresh();toast('Application deleted.');}catch(err){toast(err.message,true);}
  }
  else if(action==='demo'){
    try{const result=await api('/api/demo','POST',{});await refresh();toast(result.message);}catch(err){toast(err.message,true);}
  }
  else if(action==='clear-demo'){
    if(!confirm('Remove all demo applications? Real data will not be affected.'))return;
    try{const result=await api('/api/demo','DELETE',{});await refresh();toast(`${result.deleted} demo applications removed.`);}catch(err){toast(err.message,true);}
  }
  else if(action==='clear-filters'){state.search='';state.filter='All';render();}
  else if(action==='settings'){state.view='settings';render();}
  else if(action==='connect'){try{const email=await window.ApplyFlowGmail.connect();await refresh();toast('Gmail connected: '+email);if(state.autoSync)await runSync();}catch(err){toast(err.message,true);}}
  else if(action==='disconnect'){
    if(!confirm('Disconnect Gmail? Imported applications remain in this browser under the connected account.'))return;
    try{await window.ApplyFlowGmail.disconnect();await refresh();toast('Gmail disconnected. Demo workspace is now shown.');}catch(err){toast(err.message,true);}
  }
  else if(action==='sync')await runSync();
  else if(action==='erase-workspace'){
    if(!confirm('Permanently erase all applications and email history stored for this workspace in this browser? Gmail itself will not be changed.'))return;
    try{window.ApplyFlowStore.eraseCurrent();await refresh();toast('Browser workspace erased.');}catch(err){toast(err.message,true);}
  }
  else if(action==='export')window.applyflowDemoExport();
  else if(action==='preview'||action==='paste-import'){
    const sender=document.getElementById('preview-sender')?.value||'',subject=document.getElementById('preview-subject')?.value||'',body=document.getElementById('preview-body')?.value||'';
    try{
      if(action==='preview'){
        const result=await api('/api/preview','POST',{sender,subject,body});
        document.getElementById('preview-results').innerHTML=result.prediction?
        `<div class="preview-result"><h4>Detection result ${badge(result.prediction.event_type)}</h4><div class="preview-grid"><div class="preview-cell"><label>Company</label><strong>${h(result.prediction.company)}</strong></div><div class="preview-cell"><label>Position</label><strong>${h(result.prediction.role)}</strong></div><div class="preview-cell"><label>Confidence (heuristic)</label><strong>${Math.round(result.prediction.confidence*100)}%</strong></div><div class="preview-cell"><label>Review needed</label><strong>${result.prediction.needs_review?'Yes':'No'}</strong></div></div><p class="small-note">${h(result.prediction.explanation)}. The confidence is a rule-based indicator, not a statistical probability.</p></div>`:
        `<div class="preview-result"><h4>No application update found</h4><p class="small-note">This message doesn't contain a supported recruiting signal. Try a more explicit confirmation, interview, assessment, offer, or rejection email.</p></div>`;
      }else{
        const result=await api('/api/import-email','POST',{sender,subject,body});await refresh();toast(`Email imported: application ${result.result.result}.`);
      }
    }catch(err){toast(err.message,true);}
  }
}
async function appSubmit(event){
  if(event.target?.id!=='application-form')return;event.preventDefault();
  const form=event.target;const id=form.dataset.id;
  const fd=new FormData(form), values=Object.fromEntries(fd.entries());
  values.status_locked=Boolean(form.querySelector('#status_locked')?.checked);
  try{
    await api(id?`/api/applications/${id}`:'/api/applications',id?'PUT':'POST',values);
    close();await refresh();toast(id?'Application updated.':'Application added.');
  }catch(err){toast(err.message,true);}
}
document.addEventListener('click',actionClick);
document.addEventListener('submit',appSubmit);
document.addEventListener('input',e=>{if(e.target.id==='application-search'){state.search=e.target.value;renderAppRows();}});
document.addEventListener('change',e=>{if(e.target.id==='status-filter'){state.filter=e.target.value;renderAppRows();}else if(e.target.id==='auto-sync'){state.autoSync=e.target.checked;try{localStorage.setItem('applyflow-auto-sync',state.autoSync?'on':'off');}catch{}toast(state.autoSync?'Automatic sync enabled.':'Automatic sync paused.');}else if(e.target.id==='sync-months'){state.syncMonths=Number(e.target.value);try{localStorage.setItem('applyflow-sync-months',String(state.syncMonths));}catch{}}else if(e.target.id==='sync-limit'){state.syncLimit=Number(e.target.value);try{localStorage.setItem('applyflow-sync-limit',String(state.syncLimit));}catch{}}});
document.addEventListener('click',e=>{if(e.target.hasAttribute('data-backdrop')&&e.target===e.target.closest('[data-backdrop]'))close();});
document.getElementById('mobile-menu').addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();document.getElementById('sidebar').classList.remove('open');}});
setIcons();
refresh().catch(err=>{
  document.getElementById('main-content').innerHTML=`<div class="empty-state"><h3>Unable to load ApplyFlow</h3><p>${h(err.message)}</p><p>Check that local browser storage is enabled, then reload this page.</p></div>`;
});

// Gmail scanning runs only while the website is open and the token remains valid.
setInterval(()=>{if(state.autoSync&&state.connected&&!state.busy&&!document.hidden)runSync();},15*60*1000);

