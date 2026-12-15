# Project memory

## Product intent & audience

- Production/order system for a butcher shop managing live Christmas orders alongside standard orders.
- Audience: shop staff (butchers need a daily production list) and possibly admin staff managing orders.
- Critical priority: live Christmas orders must never be lost, altered, or re-synced while in season.

## Brand personality & voice

- Trustworthy, practical, shop-floor friendly; tooling should feel safe and dependable, not experimental.

## Visual design & UX direction

- Built with Vite + React, Tailwind CSS, lucide-react icons (per `.bolt/prompt`; no extra UI packages unless requested).
- Production view should be read-only, print-friendly, large readable text, usable on shop tablet and desktop.
- Prefer clear labelling, "last refreshed" indicators, and explicit refresh buttons.

## Decisions, constraints & rationale

- Plan agreed: add a separate, read-only "Production List" view that only displays existing orders — no edits, deletes, re-numbering, re-saving, or Sheets synchronisation.
- No new database tables; no moving of live orders; do not modify order data structures.
- Features agreed: filter by collection date/range, exclude cancelled orders by default, aggregate item quantities with distinct units (kg, each, portions, services), group by collection date, highlight customer notes/special instructions, section for anomalous orders (missing dates/customers/items), printable checklists that do not change order status.
- Rollout: ship as additive feature; validate totals against current Christmas order list before relying on it; defer any "prepared" workflow or export until read-only version proven.
- Google Sheets remains a separate backup/reporting feature, not part of live production workflow.
- No authentication requirements or secrets mentioned in project context.

## Open questions & assumptions

- Assumed: cancelled orders auto-excluded; totals combine orders per day (details unresolved).
- Unresolved: whether butchers want daily totals, per-customer sheets, or both; whether Christmas and standard orders should be separate sections.
- Assumption: "prepared" marking may be requested later for authorised staff — keep separate from initial version.