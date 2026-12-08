# Local staff order desk

Run the installer, then `npm run api:test` and `npm run build`. Stop both local servers before setup/restart so only one backend uses port 3001.

Create the initial staff account using the supplied PowerShell secure-password prompt. It passes base64-encoded UTF-8 JSON via standard input to `node server/setup-staff.js`; this encoding supports Unicode passwords and is not encryption. The password is not written into source files, arguments or logs. The database stores a random salt and scrypt hash. The setup refuses to replace an existing staff account.

Restart the backend and Vite, then open http://127.0.0.1:5173/staff/orders. Sign in with the local account. No actual shop is contacted. The existing local database and orders are preserved. Use the same hostname for the website; localhost and 127.0.0.1 have separate cookie stores.

Sign-in creates an eight-hour HttpOnly, SameSite=Strict cookie. Session token hashes are stored in SQLite, persist across backend restarts until expiry and are deleted on logout. Cookie secure=false is intentional for local HTTP development; deployment requires HTTPS and secure cookies. Staff mutations require the custom X-FourPizza-Client header and the backend origin allowlist remains enabled. Ten login attempts per 15 minutes are permitted per local IP. The old bearer token remains available for local API tooling, not React. Never expose .env or database contents publicly.

The order page checks every five seconds while open, shows the newest 200 orders, and offers Active orders and Latest 200 orders views. Pending orders come first. Errors display the last refresh failure and disable status actions until refresh succeeds. It is polling, not guaranteed background notifications. There is no sound, printing, payment processing or customer live status tracking yet.

Accept -> Start preparing -> Mark ready -> Out for delivery -> Complete (delivery). Collection skips Out for delivery. Pending orders can be rejected after confirmation. Every action is saved through the protected backend. Invalid/obsolete transitions return an error. Test orders saved earlier appear after sign-in. Staff menu screens are now behind sign-in but their edits remain local previews until menu persistence is connected.

Verified with temporary databases: backend tests for passwords, session protection, logout/expiry, request header checks and existing order lifecycle; browser tests for failed/successful login, automatic arrival of a new order, collection status changes, saved status, history, sign-out/reload and mobile overflow. Production build passed. Tests do not write to the actual local store database.

References: https://nodejs.org/docs/latest-v24.x/api/crypto.html and https://expressjs.com/en/5x/api.html
