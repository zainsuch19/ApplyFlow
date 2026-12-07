# ApplyFlow — FREE Gmail-enabled Vercel prototype

**Honors Option project | ESHP 190 | December 2026**

A working static, browser-only web app for organizing internship and job applications. The dashboard is based on the original ApplyFlow interface. Each Google account can request Gmail read-only access using **Google Identity Services OAuth token model** and run Gmail API requests from that same browser. There is **no Flask backend, no database subscription, no client secret, no OAuth callback, and no token file**.

## What works

- Gmail OAuth popup for *each approved Google OAuth test user* on the deployed HTTPS origin
- Read-only Gmail search and message retrieval, one-click scan (50–400 candidate messages, 3–24 month search)
- Automatic classification of applications, assessments, interviews, offers, rejections (rule-based heuristics; review results)
- Deduplication by Gmail message ID, association by Gmail thread/normalised company+role, and chronological updates
- Per-Gmail-account browser-local workspaces, manual add/edit/delete, status lock, search, filters, CSV export, demo data, email timeline
- Optional 15-minute rescan **only while this tab is open, authorized, and Google access token valid**
- No email bodies saved; only sender/subject/snippet/message ID and extracted application fields saved to browser localStorage

## Free-plan requirements and trade-offs

- **Vercel Hobby**: free for personal/non-commercial coursework and demo use, subject to Vercel's limits/terms.
- **Gmail API**: usually no usage charge for low-volume personal/test use; Google's API quotas and OAuth policies apply.
- **Storage**: browser localStorage is free; no shared cloud DB, no backups, no multi-device sync, no always-on background sync.
- **Google OAuth Testing**: testers must be on the approved test-user list. GIS browser access tokens are temporary and are requested again after page reload or expiration; this design does not use server-side 7-day refresh tokens.
- **Public product**: `gmail.readonly` is a RESTRICTED Google scope. A publicly available version may require Google's restricted-scope verification. If your application transmits restricted Gmail data to a third-party backend or stores it on a server, an additional security assessment may be required. This code avoids that backend transmission but **does not waive verification**.
- **Security**: account data is separated by Google email address in localStorage but not protected from other users of the same browser profile. Never present real inbox data on a public/shared computer. Clear local data when done. Neither GitHub nor Vercel will have Gmail bodies or tokens from the app. The browser extension ecosystem and user device remain within the user's trust boundary.

## Start here (six steps)

1. **Use this folder, not the old Flask folder.** Do not copy `credentials.json` or your Gmail token into this project.
2. **Google Cloud → Google Auth Platform → Clients → ApplyFlow Local (Web application)**. Copy the **Client ID**, not the Client secret.
3. Open `static/config.js` in VS Code and replace `PASTE_YOUR_WEB_CLIENT_ID_HERE.apps.googleusercontent.com` with the entire OAuth Web Client ID (`12345-abc.apps.googleusercontent.com`). A Client ID is public; your Client secret must never be committed.
4. Create a new GitHub repo (e.g. `applyflow-gmail`). Upload this folder's contents — `index.html` in the root, `static/`, `vercel.json`, etc. Do not upload the legacy personal files. Do not upload `credentials.json`.
5. Import the repo in **Vercel → Add New → Project**. Choose **Other** as framework and deploy with default/no build command. You will get `https://YOUR-PROJECT.vercel.app`.
6. **Return to Google Cloud → Clients → your Web OAuth client → Authorized JavaScript origins → Add URI:** `https://YOUR-PROJECT.vercel.app` (exact domain, **without a path or trailing slash**). Save. If you use a different production domain, add that exact domain instead. The previous `http://localhost:5000/oauth/callback` may remain under Authorized redirect URIs; it is **not used by this browser-only version**. Add yourself and classmates under **Audience → Test users**, and ensure the Gmail readonly scope is on **Data Access**. Visit your Vercel URL → **Settings & Gmail → Connect my Gmail → Sync Gmail**.

### Google Cloud checklist

- Select the project containing your Gmail API and OAuth client (previously named `ApplyFlow-Honors`).
- Gmail API enabled.
- Google Auth Platform Audience = **External**, Publishing status = **Testing** for your small academic beta; your exact Gmail address appears under Test users.
- Data Access includes `https://www.googleapis.com/auth/gmail.readonly`.
- OAuth Client type = **Web application**.
- Authorized JavaScript origin = your actual deployed HTTPS origin, e.g. `https://applyflow-gmail.vercel.app`.
- `static/config.js` contains **Client ID only**.
- No API key, client secret, `credentials.json` or token needed anywhere in Vercel.
- Don't configure an OAuth callback route for this new version (popup token model).

### Troubleshooting

- **`origin_mismatch` / `The given origin is not allowed for the given client ID`**: you must add the *exact* Vercel production hostname under Google Cloud → Clients → Authorized JavaScript origins (not Authorized redirect URIs). Ensure it starts `https://`, has no path, then save. Avoid testing on random preview-deployment hostnames unless they are also allowed. Wait briefly for Google settings to propagate.
- **`Access blocked` / `Error 403: access_denied`**: ensure your account is a Google OAuth Test user and the Gmail readonly scope is configured, with Gmail API enabled. Google may require the account holder to acknowledge the unverified-app warning during testing.
- **`Google sign-in has not loaded yet`**: internet connection, blocker/extensions, or the Google Identity Services script failed to load. Try Chrome/Edge without aggressive blockers.
- **Gmail doesn't sync after refresh**: access tokens are not persisted by design. Click Connect Gmail again. Then Sync Gmail; previously imported message IDs won't duplicate.
- **Sign-in works but Gmail API gives 403**: verify the Gmail API is enabled in the same project that issued the Client ID.
- **Google Cloud rejects a Vercel subdomain during production verification**: follow Google's domain verification and policy requirements for your production domain. A personal domain may be necessary, which would not be free. Testing is a separate, restricted beta stage.
- **No applications imported**: Gmail queries retrieve only matching candidate messages, classifier rules can miss atypical emails, and the date range defaults to 12 months. Add an application manually or paste a sample. Do not treat the automatically extracted data as verified facts.
- **Browser data disappears**: private/incognito windows, clearing localStorage, browser profile switching, or quota may erase locally stored data. Export CSV as a backup.

## Test locally without OAuth

Use `python -m http.server 5500` from this folder, open `http://localhost:5500`, and try the demo data and email detector. To connect Gmail locally, add `http://localhost:5500` as an Authorized JavaScript origin (Google permits localhost HTTP for development) and configure `static/config.js`.

## Tests (requires Node.js)

```bash
node tests/test_classifier.cjs
node tests/test_store.cjs
node tests/test_gmail.cjs
```

## Honest demo claims

This is a **working, browser-only prototype**, not a verified public Gmail app. There are no persistent server user accounts, and no background tasks when the site is closed. The full Google OAuth sign-in cannot be confirmed without your own Google Cloud Client ID and your browser. The supplied tests cover classifier, storage, and simulated Gmail integration, not Google's live consent screen.

Privacy notice: `privacy.html` can be linked on the OAuth Branding page when appropriate; make sure the project owner's support contact and any claims remain accurate before distribution.
