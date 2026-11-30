# Verification results — 26 November 2026

Production build: PASS (`npm run build`, Vite 7.3.8).

Browser checks were run using Playwright against Chromium, with desktop 1440×1000 and mobile 390×844 viewports.

| Check | Result |
| --- | --- |
| Initial JSON loading, six sample records | PASS |
| Search by name | PASS |
| Filter by pizza size | PASS |
| Empty-name and empty-price validation | PASS |
| Add a pizza and navigate to menu | PASS |
| Shared dashboard count updates to seven | PASS |
| Edit form is pre-populated | PASS |
| Updated price appears in the menu | PASS |
| Cancel deletion preserves the record | PASS |
| Confirm deletion removes the record | PASS |
| Missing record and unmatched route messages | PASS |
| Mobile viewport has no horizontal overflow | PASS |
| Failed JSON request displays error; Retry recovers | PASS |
| Uncaught browser page errors | NONE |

Desktop dashboard and mobile menu screenshots were visually inspected. Production deployment, the user's Codespace and LMS submission have not been tested. This is an in-memory frontend; sample data resets on refresh by design.

The original database-assessment visual design was adapted into React, and the production build and browser checks above were rerun successfully. Desktop dashboard and form screenshots were visually inspected after the redesign.

Food-brand palette and original pizza banner added. Production build and browser CRUD checks passed again; banner and badge image decoding were also verified. Desktop and mobile layout screenshots were inspected.

## Customer flow verification — 30 November 2026

Production build passed. Browser checks passed for customer search and size filters, details quantity, cart additions and quantity updates, a limit of 10, delivery and collection totals, required-name/phone/address validation, confirmation and cart clearing, shared staff creation and editing, staff deletion removing a cart item, empty checkout and missing-page guards, and 390-pixel layouts. No uncaught browser page errors occurred. Illustrative totals checked: three S$15.90 pizzas = S$47.70; delivery = S$52.70; one pizza collected = S$15.90.

## Single-page ordering update — 30 November 2026

Production build passed. Browser checks passed for multiple additions on the menu without navigation, shared header counts, inline quantity changes and removal, the ten-per-pizza limit, filtering while retaining the order, mobile review navigation, checkout access, and a 390px viewport without horizontal overflow. No uncaught browser errors were observed. Desktop and mobile layouts were visually reviewed.
