# Four Pizza local backend — foundation

This phase adds Express and a persistent SQLite database. It does not yet connect the React checkout or staff UI: those still use browser memory. Keep this branch separate from the React assessment.

## Run

From the project folder, run `npm install`, `npm run api:test`, then `npm run server`.
The server listens only on `127.0.0.1:3001`, on this laptop. Health: `http://127.0.0.1:3001/api/health`. Menu: `http://127.0.0.1:3001/api/pizzas`.
A second terminal can run `npm run db:inspect`. This shows menu prices and order count, without customer contact details.

Database: `data/fourpizza.sqlite`. It is created and seeded from `public/json/pizzas.json` on first server start only. Restarting the server does not overwrite prices or orders. Deleting pizzas deactivates them; past orders keep their name and price snapshots. Values are stored in integer cents.

The initial SQLite schema is in `server/schema.sql`: pizzas -> pizza_prices; orders -> order_items -> pizzas. A transaction saves an order and all its items together. Tests use a separate temporary database, clean it up afterward, and verify persistence after reopening it.

## API

- GET /api/health — database connection status.
- GET /api/pizzas — public menu, same six-flavour prices structure used by React.
- POST /api/pizzas — staff; name, description, prices for 8/10/14.
- PUT /api/pizzas/:id — staff; full flavour and all three prices.
- DELETE /api/pizzas/:id — staff; deactivate a flavour.
- POST /api/orders — customer; items and customer details, Idempotency-Key header required.
- GET /api/orders — staff; newest 200 orders, including contact details.
- GET /api/orders/:id — staff; one order.
- PATCH /api/orders/:id/status — staff; JSON {"status":"accepted"}, etc.

Staff operations require `Authorization: Bearer <STAFF_API_TOKEN>` from the local `.env` file. The installer generates it without displaying it. Never put this token in React/VITE_ environment variables or share your .env file. This is a local development access mechanism; a proper staff login is required before store deployment.

Example order body (synthetic test details):

```json
{
  "customer":{"name":"Test Customer","phone":"81234567","method":"collection","notes":"Local test only"},
  "items":[{"pizzaId":"pizza-1","size":10,"quantity":1}]
}
```

Send a unique Idempotency-Key (16–100 characters) for each new order; reuse it for a network retry of the same order. The backend recomputes totals from its own price table. A repeated identical request returns the saved order without creating another; reusing a key with different data returns HTTP 409. It also validates required fields, quantities, selected sizes and availability.

Order statuses: pending -> accepted -> preparing -> ready -> out_for_delivery -> completed (delivery); ready -> completed (collection). A pending order may be rejected. API confirmation means saved and pending, not accepted by staff or paid. This phase does not process payments, print tickets, send notifications or contact the actual shop.

## Local operations

Stop the server before copying `data/fourpizza.sqlite` for a manual backup. The database, `.env` and `local-backups` are ignored by Git. Do not delete the database to refresh the menu: that would delete orders too. JSON menu edits after the first seed do not change the database; use the staff API, and later the connected staff screen.

References: https://nodejs.org/docs/latest-v24.x/api/sqlite.html and https://expressjs.com/en/starter/installing/
