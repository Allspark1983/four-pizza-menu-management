# Local checkout connection

Run `npm run server` in terminal 1 and `npm run dev` in terminal 2. Open http://127.0.0.1:5173. The Vite dev proxy forwards /api to the Express server at 127.0.0.1:3001. This development setup does not configure production hosting or npm run preview.

The customer menu now loads from /api/pizzas. Checkout sends flavour ID, size, quantity, customer details, expected total and an idempotency key to /api/orders. Prices are calculated by the server. A stale expected total returns 409 without saving an order; return to the menu, refresh and review the new prices. Confirmation uses the order returned by the database, with status pending. Pending means received, not accepted by staff or paid.

During saving, submit and form controls are disabled. A network/5xx failure keeps the cart and offers a retry of the same request/key. On an uncertain response, do not refresh, change the order, navigate away or create another order: retry on the current page. Request keys are kept in this open page session, not across a reload. The confirmation display and cart are still held in React memory; orders themselves survive refresh and server restart in SQLite.

Staff CRUD screens are still labelled local previews until staff authentication and persistent editing are connected. Their preview edits do not write to SQLite. Orders use database prices, so preview price changes cannot silently change an order total. Do not use staff previews to manage the real menu yet.

Manual check: add a pizza, select collection/delivery, use synthetic contact details, and press Confirm test order. Look for Order received and an FP- reference. Run npm run db:inspect from another terminal: saved order count increases, and the latest order summary appears without contact details. After restarting the backend, inspect again: it is still present.

Verification: production build and backend tests passed. Browser checks passed for API menu loading, form validation, saving, backend totals, confirmation, cart clearing, a lost-response retry with one database order, and stale-price rejection. Those automated tests used a temporary database, never the user's database.

References: https://vite.dev/config/server-options.html#server-proxy and https://axios-http.com/docs/post_example
