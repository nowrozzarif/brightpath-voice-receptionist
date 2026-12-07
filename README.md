# BrightPath AI Voice Receptionist Backend

Node.js and Express backend for the BrightPath Chiropractic & Physiotherapy voice receptionist (`Riley` in Vapi).

## What It Does
- **Availability Tool (`/api/vapi/tools`):** Handles `check_clinic_availability` requests from Vapi and checks slot availability via `services/calendlyService.js`.
- **End-of-Call Webhook (`/api/vapi/webhook`):** Receives `end-of-call-report` payloads verified with `x-vapi-secret`, uploads call transcripts to Google Drive (`services/googleWorkspaceService.js`), logs call data to Airtable (`services/airtableService.js`), sends confirmation emails (`services/googleWorkspaceService.js`), and posts call summaries to Slack (`services/slackService.js`).

## Project Files
- `server.js` — Express server, `/health` check, `/api/vapi/tools`, and `/api/vapi/webhook`
- `services/airtableService.js` — Logs call records to Airtable
- `services/calendlyService.js` — Checks clinic slot availability
- `services/googleWorkspaceService.js` — Uploads transcripts to Google Drive and sends emails
- `services/slackService.js` — Sends call summary alerts to Slack
- `package.json` & `package-lock.json` — Node.js dependencies
- `.gitignore` — Excludes `.env`, `google-credentials.json`, and `node_modules/`
- `README.md` — Project overview and setup notes

## Setup & Run
1. Run `npm install` in the project folder.
2. Add your API keys and `VAPI_WEBHOOK_SECRET` to `.env`, and place `google-credentials.json` in the project root. Do not upload `.env`, `google-credentials.json`, or `node_modules/` to GitHub.
3. Run `node server.js` and verify `http://localhost:3000/health`.
4. Run `ngrok http 3000` to expose port `3000` over HTTPS.
5. Set your Vapi tool URL to `<your-ngrok-url>/api/vapi/tools` and your assistant webhook URL to `<your-ngrok-url>/api/vapi/webhook`, then publish `Riley`.