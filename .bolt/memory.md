# Project memory

## Product intent & audience

- Production/order system for a butcher shop managing live Christmas orders alongside standard orders.
- Audience: shop staff; butchers primarily need a daily production list of total quantities, not per-customer detail.
- Critical priority: live Christmas orders must never be lost, altered, or re-synced while in season.

## Brand personality & voice

- Trustworthy, practical, shop-floor friendly; tooling should feel safe and dependable, not experimental.

## Visual design & UX direction

- Built with Vite + React, Tailwind CSS, lucide-react icons (per `.bolt/prompt`; no extra UI packages unless requested).
- Production view: read-only, print-friendly, large readable text, usable on shop tablet and desktop.
- Prefer clear labelling, "last updated" indicators, explicit refresh buttons, and printable checklists with paper-only tick boxes.

## Decisions, constraints & rationale

- Plan agreed: separate, read-only "Production List" view that only displays existing orders — no edits, deletes, re-numbering, re-saving, or Sheets synchronisation.
- No new database tables; no moving of live orders; do not modify order data structures.
- **Christmas and regular orders combined into one list — do not separate them (explicit user request).**
- **Exclude cancelled, pending, and collected orders from the production list (explicit user request); only confirmed/prepared orders count — status inclusion pending user confirmation.**
- **Butchers mainly need total quantities, not per-customer sheets; keep customer names/order details off the main totals list.**
- Feature details: filter by single collection day or date range (defaulting from today); aggregate item quantities across orders with distinct units kept separate (kg, each, portions, services); treat item names differing only in capitalisation/spacing as the same item; sort alphabetically; show order count behind each total; per-day totals for ranges; flag anomalous orders (missing dates/items/zero quantities); show special instructions under item totals; printing does not change order status.
- "Production" added to main menu alongside Orders and Calendar.
- Rollout: ship as additive feature; validate totals against current Christmas order list before relying on it; defer any "prepared" marking workflow or export.
- Google Sheets remains a separate backup/reporting feature, not part of live production workflow.
- Authentication requirements exist for the app but no secrets stored in memory (never store passwords, PINs, tokens, or recovery codes here).

## Open questions & assumptions

- Unresolved: whether "prepared" orders should stay in totals or only "confirmed" (i.e. what still needs making).
- Unresolved: whether same-name items with different units should always remain separate lines.
- Open from earlier: whether staff want daily totals, per-customer sheets, or both (totals-first direction now indicated).
- Assumption: "prepared" marking workflow may be requested later for authorised staff — keep separate from initial version.