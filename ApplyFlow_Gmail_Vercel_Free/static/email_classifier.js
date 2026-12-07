/* Lightweight, explainable, browser-only job email classifier.
   No email text is sent to an ApplyFlow server. */
(() => {
  'use strict';
  const trim=(x,n=250)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);
  const normalize=x=>trim(x).toLowerCase().replace(/[^a-z0-9]/g,'');
  const ATS=['greenhouse.io','lever.co','ashbyhq.com','workday.com','myworkdayjobs.com','icims.com','smartrecruiters.com','jobvite.com','workablemail.com','successfactors.com','eightfold.ai','linkedin.com','indeed.com','handshake.com','teamtailor.com'];
  const GENERIC=new Set(['gmail.com','yahoo.com','outlook.com','hotmail.com','icloud.com','proton.me','msn.com']);
  const BAD_SUBJECT=/\b(newsletter|job alerts?|recommended jobs?|weekly digest|webinar|workshop|interview (training|tips|prep|skills)|how to (ace|prepare|write|land))\b/i;
  const RULES=[
    ['Rejected', [/unfortunately.{0,100}(not selected|not moving forward|unable to move forward|other candidates)/i,/regret to inform/i,/not moving forward with your (application|candidacy)/i,/decided to (pursue|move forward with) other candidates/i,/we will not be proceeding/i,/your application (?:has been|was) unsuccessful/i]],
    ['Offer', [/pleased to (offer|extend)/i,/offer of employment/i,/job offer for/i,/congratulations.{0,90}\b(offer|offering)\b/i,/we would like to offer you/i]],
    ['Interview', [/interview invitation/i,/invite you to (an? )?interview/i,/schedule (your|an?) interview/i,/interview availability/i,/interview (request|scheduled|confirmation)/i,/next step.{0,120}interview/i,/meeting with (the )?(hiring manager|interview team)/i]],
    ['Assessment', [/coding (challenge|assessment|test)/i,/technical assessment/i,/online assessment/i,/take.home (assignment|challenge|test)/i,/hackerrank/i,/codesignal/i,/codility/i,/complete (the|your|an?) (assessment|test)/i]],
    ['Applied', [/thank(s| you) for applying/i,/application (has been |was )?(received|submitted|confirmed)/i,/we (have )?received your application/i,/successfully applied/i,/confirmation of your application/i,/your application (to|for|at)/i,/update (on|regarding) your application/i,/thank you for your interest in/i]]
  ];
  const JOB_CONTEXT=/\b(application|applied|candidate|candidacy|position|job|role|recruit|hiring|interview|assessment|offer)\b/i;
  const COMPANIES_GENERIC=new Set(['greenhouse','lever','ashby','workday','smartrecruiters','jobvite','icims','linkedin','indeed','handshake','teamtailor','hr','recruiter','candidate','automated','thankyou']);
  function getSender(sender){
    const raw=trim(sender,250);
    const email=(raw.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)||[])[0]||'';
    const display=trim(raw.replace(/<[^>]+>/g,'').replace(/\s+(via|through)\s+(greenhouse|lever|ashby).*$/i,'')
      .replace(/\b(careers?|recruiting|recruitment|talent acquisition|talent team|hiring team|jobs?|notifications?|no.?reply|team)\b/gi,'').replace(/["'<>|,:-]/g,' '),65);
    const domain=email.toLowerCase().split('@')[1]||'';
    return {display,domain};
  }
  function companyName(subject,sender,body){
    const {display,domain}=getSender(sender);
    const ats=ATS.some(x=>domain===x||domain.endsWith('.'+x));
    let brand='';
    if(domain&&!GENERIC.has(domain)&&!ats){
      const segments=domain.split('.');
      brand=(segments.length>1?segments[segments.length-2]:'').replace(/-/g,' ');
      if(/^(mail|email|jobs|careers|notifications|reply)$/.test(brand))brand=segments[0];
      brand=brand.replace(/\b\w/g,x=>x.toUpperCase());
    }
    if(brand)return display&&!COMPANIES_GENERIC.has(normalize(display))?display:brand;
    if(display&&display.length>=2&&!COMPANIES_GENERIC.has(normalize(display)))return display;
    for(const part of [subject,body.slice(0,2500)]){
      for(const rex of [/(?:application|candidacy)\s+(?:to|at|with)\s+([A-Z][\w&.-]*(?:\s+[A-Z][\w&.-]*){0,3})/,
                         /(?:applying|applied)\s+(?:to|at)\s+([A-Z][\w&.-]*(?:\s+[A-Z][\w&.-]*){0,3})/,
                         /\bat\s+([A-Z][\w&.-]*(?:\s+[A-Z][\w&.-]*){0,3})/]){
        const m=part.match(rex);if(m&&m[1]&&!/^(The|Your|Our|This|Company|Position)$/i.test(m[1]))return trim(m[1],65);
      }
    }
    return 'Company to review';
  }
  function roleName(subject,body){
    const patterns=[
      /(?:application|applying|applied)\s+(?:for|to)\s+(?:the\s+)?(.{5,85}?)(?=\s+(?:position|role|job)\b|\s+(?:at|with)\s+[A-Z]|\s+[-–]\s+(?:application|interview|confirmation)\b|[.!\n]|$)/i,
      /(?:position|role|job title)\s*(?:of|:|–|-)\s*(.{5,85}?)(?=\s+(?:at|with)\s+[A-Z]|[.!\n]|$)/i,
      /interview\s+(?:invitation|request)\s*[-:–]\s*(.{5,85}?)(?=\s+(?:at|with)\s+[A-Z]|[.!\n]|$)/i,
      /^\s*(.{5,70}?)\s*[-:|–]\s*(?:application received|application update|interview invitation|application confirmation)\b/im,
      /\bfor\s+(?:the\s+)?([A-Z][\w /()+&-]{4,70}?)\s+(?:position|role)\b/
    ];
    for(const part of [subject,body.slice(0,2500)])for(const pattern of patterns){
      const match=part.match(pattern);if(!match)continue;
      const role=trim(match[1],85).replace(/^(a|an|the)\s+/i,'').replace(/[,:.\s-]+$/,'');
      if(role.length>=4&&role.split(/\s+/).length<=12&&!/^(your|this|our|us|next steps|an update|more information)$/i.test(role)
        &&!/\b(applying|application|candidacy|interest|opportunity|team|company)\b/i.test(role))return role;
    }
    return 'Role to review';
  }
  function classifyEmail(subject,sender,body){
    subject=trim(subject,250);sender=trim(sender,250);body=String(body??'').slice(0,10000);
    if(!subject||!sender||BAD_SUBJECT.test(subject))return null;
    const text=(subject+' '+body.slice(0,5000));
    for(const [status,patterns] of RULES){
      const matched=patterns.some(r=>r.test(text));if(!matched)continue;
      if(status==='Applied'&&/thank you for your interest in/i.test(text)&&!JOB_CONTEXT.test(text))return null;
      if(status!=='Applied'&&!JOB_CONTEXT.test(text))return null;
      const company=companyName(subject,sender,body),role=roleName(subject,body);
      const needs_review=company==='Company to review'||role==='Role to review';
      const confidence=needs_review?(company==='Company to review'?0.56:0.70):0.94;
      return {event_type:status,company,role,needs_review,confidence,explanation:'Recruiting email language detected using transparent rules'};
    }
    return null;
  }
  window.ApplyFlowClassifier={classifyEmail};
})();
