const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const context={window:{}};
vm.createContext(context);
vm.runInContext(fs.readFileSync('static/email_classifier.js','utf8'),context);
const detect=context.window.ApplyFlowClassifier.classifyEmail;
const cases=[
  ['application','Applied','Application for Software Engineer Intern at Acme received','"Acme Recruiting" <jobs@acme.com>','We have received your application for the Software Engineer Intern position at Acme.'],
  ['interview','Interview','Interview invitation — Controls Engineering Intern','"Tesla Recruiting" <careers@tesla.com>','We invite you to interview for the Controls Engineering Intern role at Tesla.'],
  ['assessment','Assessment','Your coding assessment for Product Engineer Intern','"Stripe" <jobs@stripe.com>','Please complete the coding assessment for the Product Engineer Intern position.'],
  ['rejection','Rejected','Update on your application','"Company Recruiting" <careers@examplecorp.com>','Unfortunately we are not moving forward with your application for Software Engineer Intern role.'],
  ['offer','Offer','Offer of employment for Software Engineer Intern','"Acme" <hiring@acme.com>','We are pleased to offer you the Software Engineer Intern position at Acme.'],
];
for(const [name,status,subject,sender,body] of cases){
  const result=detect(subject,sender,body);
  assert.equal(result?.event_type,status,name+' status');
  if(name==='application'){assert.equal(result.company,'Acme');assert.equal(result.role,'Software Engineer Intern');}
}
assert.equal(detect('Weekly job alerts','Hiring <alerts@indeed.com>','Recommended jobs to apply for'),null);
assert.equal(detect('Your receipt','Shop <shop@store.com>','Your order shipped'),null);
console.log('Classifier passed 7 scenarios');
