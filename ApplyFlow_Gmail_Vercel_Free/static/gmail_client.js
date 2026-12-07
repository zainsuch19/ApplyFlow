/* Google Identity Services OAuth token model + Gmail REST calls.
   Access tokens are held in JS memory only. No Gmail API proxy or server-side storage. */
(() => {
  'use strict';
  const SCOPE='https://www.googleapis.com/auth/gmail.readonly';
  const BASE='https://gmail.googleapis.com/gmail/v1/users/me';
  let accessToken=null, expiresAt=0, email=null;
  const configured=()=>/^[\w.-]+\.apps\.googleusercontent\.com$/.test(window.APPLYFLOW_CONFIG?.GOOGLE_CLIENT_ID||'') &&
    !window.APPLYFLOW_CONFIG.GOOGLE_CLIENT_ID.startsWith('PASTE_');
  const connected=()=>Boolean(accessToken&&email&&Date.now()<expiresAt-60000);
  const getEmail=()=>email;
  function requestToken(){
    if(!configured())throw new Error('Paste your Web OAuth client ID into static/config.js and redeploy.');
    if(!window.google?.accounts?.oauth2?.initTokenClient)throw new Error('Google sign-in has not loaded yet. Check your internet connection and try again.');
    return new Promise((resolve,reject)=>{
      const client=google.accounts.oauth2.initTokenClient({
        client_id:window.APPLYFLOW_CONFIG.GOOGLE_CLIENT_ID,
        scope:SCOPE,
        callback:result=>{
          if(result.error||!result.access_token){reject(new Error(result.error_description||result.error||'Google sign-in was cancelled.'));return;}
          accessToken=result.access_token;
          expiresAt=Date.now()+Math.max(300,Number(result.expires_in)||3600)*1000;
          resolve();
        },
        error_callback:err=>reject(new Error(err?.type==='popup_closed'?'Google sign-in window was closed.':'Google sign-in failed: '+(err?.type||'unknown error')))
      });
      client.requestAccessToken({prompt:'select_account consent'});
    });
  }
  async function googleGet(path,params){
    if(!connected() && path!=='/profile')throw new Error('Your Google session expired. Click Connect Gmail again to continue syncing.');
    const url=new URL(BASE+path);
    for(const [k,v] of Object.entries(params||{}))if(v!==undefined&&v!==null&&v!=='')url.searchParams.set(k,String(v));
    let response;
    try{response=await fetch(url.toString(),{headers:{Authorization:'Bearer '+accessToken,Accept:'application/json'},cache:'no-store'});}
    catch{throw new Error('Could not reach Gmail. Check your internet connection.');}
    if(!response.ok){
      let details;try{details=await response.json();}catch{}
      if(response.status===401){accessToken=null;expiresAt=0;throw new Error('Google access expired. Reconnect Gmail and retry.');}
      if(response.status===403)throw new Error('Gmail API access denied. Check that Gmail API is enabled and your Gmail is a Google OAuth test user.');
      if(response.status===429)throw new Error('Gmail request quota reached. Try again later.');
      throw new Error(details?.error?.message||'Gmail API error ('+response.status+').');
    }
    return response.json();
  }
  async function connect(){
    // This function must be called directly from a click: popup browsers block delayed OAuth calls.
    await requestToken();
    try{
      const profile=await googleGet('/profile');
      if(!profile?.emailAddress)throw new Error('Google did not return your Gmail address.');
      email=profile.emailAddress.toLowerCase();
      window.ApplyFlowStore.switchAccount(email);
      return email;
    }catch(err){accessToken=null;expiresAt=0;email=null;throw err;}
  }
  async function disconnect(){
    const old=accessToken;
    accessToken=null;expiresAt=0;email=null;
    window.ApplyFlowStore.switchAccount(null);
    // Revocation is best-effort; the user can always revoke on Google Account permissions.
    try{if(old&&window.google?.accounts?.oauth2?.revoke)google.accounts.oauth2.revoke(old,()=>{});}catch{}
  }
  function decodeB64(input){
    if(!input)return '';
    try{
      const raw=atob(input.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-input.length%4)%4));
      const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
      return new TextDecoder('utf-8',{fatal:false}).decode(bytes);
    }catch{return '';}
  }
  function plainBody(payload){
    const texts=[];
    function visit(item){
      if(!item||item.filename)return;
      const mime=(item.mimeType||'').toLowerCase();
      if(item.body?.data && (mime==='text/plain'||mime==='text/html'))texts.push([mime,decodeB64(item.body.data)]);
      for(const part of item.parts||[])visit(part);
    }
    visit(payload);
    let raw=texts.filter(x=>x[0]==='text/plain').map(x=>x[1]).join(' ');
    if(!raw){
      const html=texts.filter(x=>x[0]==='text/html').map(x=>x[1]).join(' ');
      if(html){
        const doc=new DOMParser().parseFromString(html,'text/html');
        doc.querySelectorAll('script,style,noscript').forEach(node=>node.remove());
        raw=doc.body?.textContent||'';
      }
    }
    return raw.replace(/\s+/g,' ').trim().slice(0,10000);
  }
  function parseMessage(message){
    const headers=Object.fromEntries((message.payload?.headers||[]).map(h=>[(h.name||'').toLowerCase(),h.value||'']));
    return {message_key:'gmail:'+message.id,thread_id:message.threadId||'',
      subject:headers.subject||'',sender:headers.from||'',body:plainBody(message.payload),
      snippet:message.snippet||'',received_at:new Date(Number(message.internalDate)||Date.now()).toISOString()};
  }
  async function sync(limit=100,months=12){
    if(!connected())throw new Error('Connect Gmail to scan your inbox.');
    if(![50,100,200,400].includes(Number(limit))||![3,6,12,18,24].includes(Number(months)))throw new Error('Invalid sync range.');
    const q=`newer_than:${months}m -in:sent {application applied interview assessment candidacy "coding challenge" "not moving forward" "offer of employment"}`;
    const known=window.ApplyFlowStore.knownKeys();
    const ids=[];
    let pageToken='';
    while(ids.length<limit){
      const listing=await googleGet('/messages',{q,maxResults:Math.min(100,limit-ids.length),pageToken});
      for(const item of listing.messages||[])ids.push(item.id);
      pageToken=listing.nextPageToken||'';
      if(!pageToken||!(listing.messages||[]).length)break;
    }
    const counts={checked:0,created:0,updated:0,duplicate:0,skipped:0};
    // Fetch a few messages concurrently to stay responsive and within Gmail API quotas.
    for(let start=0;start<ids.length;start+=5){
      const batch=ids.slice(start,start+5);
      const results=await Promise.all(batch.map(async id=>{
        const key='gmail:'+id;
        if(known.has(key))return {result:'duplicate'};
        const msg=await googleGet('/messages/'+encodeURIComponent(id),{format:'full'});
        return window.ApplyFlowStore.ingestGmail(parseMessage(msg));
      }));
      for(const r of results){counts.checked++;counts[r.result]++;}
    }
    return counts;
  }
  window.ApplyFlowGmail={isConfigured:configured,isConnected:connected,getEmail,connect,disconnect,sync,
    // test-only non-sensitive helpers, not exposing tokens
    _parseMessage:parseMessage};
})();
