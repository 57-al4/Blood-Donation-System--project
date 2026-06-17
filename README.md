# Easy Blood — Web-Based Blood Donation & Emergency Management System

A Node.js + Express + EJS scaffold implementing the requested modules with a maroon/cream palette.

## Quick start

1. Copy `.env.example` to `.env` and adjust MySQL settings.
2. Install dependencies:
   
   ```bash
   npm install
   ```
3. Initialize database schema:
   
   ```bash
   npm run db:init
   ```
4. Start the app:
   
   ```bash
   npm run start
   ```

Note: In this environment the default port may be managed by the host. If a port is in use, run with `PORT=0 node src/server.js` to let the OS choose a free port.

## Modules
- Donor, Receiver, Hospital, Admin: routes and EJS views under `src/routes` and `views/`.
- Notifications: email/SMS stubs in `src/utils/notify.js` and views at `/notifications`.
- Reports: Chart.js examples at `/reports` and admin analytics.
- Gamification: badges and leaderboard at `/gamification`.
- Multilingual: English/Urdu via cookies, texts in `locales/`.
- Payments: UI stub at `/payments`.
- Backup: `npm run backup` dumps DB using `mysqldump`.
- Events: basic pages at `/events`.
- Chatbot: simple rule-based assistant at `/chatbot`.

## Theme
Colors from the provided palette are applied in `public/css/theme.css`.
