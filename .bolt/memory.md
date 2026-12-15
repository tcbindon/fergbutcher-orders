# Project memory

## Product intent & audience

- Production/order system for a butcher shop managing live Christmas orders alongside standard orders.
- Audience: shop staff; butchers primarily need a daily production list of total quantities, not per-customer detail.
- Critical priority: live Christmas orders must never be lost, altered, or re-synced while in season.

## Brand personality & voice

- Trustworthy, practical, shop-floor friendly; tooling should feel safe and dependable, not experimental.

## Visual design & UX direction

- Vite + React, Tailwind CSS, lucide-react icons (per `.bolt/prompt`; no extra UI packages unless requested).
- Production view: read-only, print-friendly, large readable text, usable on shop tablet and desktop.
- Prefer clear labelling, "last updated" indicators, explicit refresh buttons, printable checklists with paper-only tick boxes.

## Decisions, constraints & rationale

- Separate, read-only "Production List" view that only displays orders — no edits, deletes, re-numbering, re-saving, or Sheets synchronisation. No new tables; no moving of live orders.
- Christmas and regular orders combined in one list (explicit user request).
- Status inclusion resolved: include confirmed **and** prepared orders; exclude cancelled, pending, collected (explicit user request).
- Prepared orders remain visible but clearly distinguishable: prepared quantity shown alongside remaining total; fully prepared items ticked/faded; prepared amounts marked on printed sheets too.
- Different units always stay on separate lines (explicit user request).
- Item name handling: merge only capitals/spacing automatically. For hand-typed variants (e.g. "beef sausages" vs "traditional beef sausages"), avoid auto-merging by shared words (risky, e.g. "pork and beef sausages"); instead staff-managed name groupings stored separately from orders. Similar-names panel suggests groupings; staff can group, or mark as genuinely different; groupings viewable/renamed/undoable; grouped totals expandable to show source names. Optional post-Christmas: typeahead suggestions from previously used names during order entry.
- Feature details: filter by single collection day or date range (defaulting from today); aggregate quantities across orders; alphabetical sort; order count behind each total; per-day totals for ranges; flag anomalous orders (missing dates/items/zero quantities); special instructions under item totals; printing never changes order status.
- "Production" in main menu alongside Orders and Calendar.
- Rollout: additive feature; validate totals against current Christmas order list before relying on it; defer "prepared marking" workflow/export.
- Google Sheets remains a separate backup/reporting feature, not part of live production workflow.
- Authentication requirements exist; never store passwords, PINs, tokens, or recovery codes in memory.

## Open questions & assumptions

- Unresolved: who may create item name groupings — any staff or restricted roles?
- Unresolved: should Production open on today only, or today plus following days?
- Assumption: typeahead suggestions for order entry deferred until after Christmas to avoid changing entry workflow in season.
- Assumption: prepared-marking workflow may be requested later for authorised staff — kept out of initial version.