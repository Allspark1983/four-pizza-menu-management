PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pizzas (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
 description TEXT NOT NULL DEFAULT '',
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
);
CREATE TABLE IF NOT EXISTS pizza_prices (
 pizza_id TEXT NOT NULL REFERENCES pizzas(id),
 size INTEGER NOT NULL CHECK(size IN (8,10,14)),
 price_cents INTEGER NOT NULL CHECK(price_cents BETWEEN 1 AND 999999),
 PRIMARY KEY(pizza_id,size)
);
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY,
 request_key TEXT NOT NULL UNIQUE,
 request_hash TEXT NOT NULL,
 customer_name TEXT NOT NULL,
 phone TEXT NOT NULL,
 address TEXT NOT NULL DEFAULT '',
 notes TEXT NOT NULL DEFAULT '',
 method TEXT NOT NULL CHECK(method IN ('delivery','collection')),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','preparing','ready','out_for_delivery','completed','rejected')),
 subtotal_cents INTEGER NOT NULL CHECK(subtotal_cents>=0),
 delivery_cents INTEGER NOT NULL CHECK(delivery_cents>=0),
 total_cents INTEGER NOT NULL CHECK(total_cents=subtotal_cents+delivery_cents),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS order_items (
 id INTEGER PRIMARY KEY,
 order_id TEXT NOT NULL REFERENCES orders(id),
 pizza_id TEXT NOT NULL REFERENCES pizzas(id),
 pizza_name TEXT NOT NULL,
 size INTEGER NOT NULL CHECK(size IN (8,10,14)),
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 10),
 unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents>0),
 UNIQUE(order_id,pizza_id,size)
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at);

CREATE TABLE IF NOT EXISTS staff_users (
 id TEXT PRIMARY KEY,
 username TEXT NOT NULL UNIQUE,
 salt TEXT NOT NULL,
 password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_sessions (
 token_hash TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS staff_session_expiry_idx ON staff_sessions(expires_at);
