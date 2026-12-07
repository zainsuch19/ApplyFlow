# ApplyFlow — professor demonstration plan (4–5 minutes)

### 1. The problem (40 seconds)

“I've been applying to internships myself, and one thing I noticed is how quickly the process becomes disorganized. Every company sends different confirmation emails, assessments, interview invitations and status updates. You can track it in a spreadsheet, but you still have to keep going back and filling things in yourself.”

### 2. The idea (40 seconds)

“So my idea is ApplyFlow. You give the app read-only access to Gmail, it looks for recruiting emails, and it turns recognized updates into an application dashboard. It can identify the company and role and move an application through the stages. If it gets something wrong, you can correct it.”

### 3. Show the real prototype (90 seconds)

Open the deployed site. The app can be shown with fictional data, but the stronger demo is on **your own laptop in your own browser**: Settings & Gmail → Connect my Gmail → Sync Gmail; Overview → Applications → Email activity → Edit an entry. Avoid projecting sensitive inbox messages or names from other people. If Google consent is unavailable, demonstrate the local sample email classifier and clearly say it is sample data.

### 4. Entrepreneurship (70 seconds)

“This is not just a coding project. For the Honors Option, I also want to test whether students actually find this useful. I plan to talk with students who are applying for internships, understand how they track their applications today, and have them try the prototype. Then I'll look at what works, what's confusing, and which features they would actually use.”

### 5. Next steps (30 seconds)

“The current prototype runs completely in a browser so I can host it for free. It does not send Gmail messages to a server. The main trade-off is that it syncs while the site is open, and the tracked data isn't shared across devices. A production version would require more work, including Google's verification for Gmail access.”

## Interview questions for classmates

1. How do you currently track applications? Spreadsheet, Notion, inbox, or nothing?
2. What's the most frustrating part of the process?
3. Roughly how many applications do you manage at a time?
4. Would you connect Gmail read-only to an app like this? What concerns would stop you?
5. After using the prototype, which feature saved you time? What did it get wrong?

## Measurable validation criteria

- 5–10 student interviews and at least 3 hands-on usability tests.
- Count how many sample recruiting emails the classifier correctly recognizes and how many need manual correction.
- Measure the time to track five applications manually versus importing recognized updates.
- Record whether students say they'd use it weekly and what privacy protections they expect.

**Don't claim** that the app has completed Google's verification, can track mail while closed, supports cross-device synchronization, or is an AI-trained model. The classifier is rule-based.
