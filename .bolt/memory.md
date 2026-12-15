# Project memory

## Product intent & audience

- Production/order system for a butcher shop managing live Christmas orders alongside standard orders.
- Audience: shop staff; butchers primarily need a daily production list of total quantities, not per-customer detail.
- Critical priority: live Christmas orders must never be lost, altered, or re-synced while in season.
- Devices in use: phones, shop iPad/tablet, laptops, large desktop monitors — responsive behaviour matters.

## Brand personality & voice

- Trustworthy, practical, shop-floor friendly; tooling should feel safe and dependable, not experimental.

## Visual design & UX direction

- Vite + React, Tailwind CSS, lucide-react icons (per `.bolt/prompt`; no extra UI packages unless requested).
- Production view: read-only, print-friendly, large readable text, usable on shop tablet and desktop.
- Prefer clear labelling, "last updated" indicators, explicit refresh buttons, printable checklists with paper-only tick boxes.
- Orders tab: orders list should show many orders at once — sized to available screen height (no short fixed-height box); sticky heading with order count / select-all; bottom nav must not cover the last item; prefer natural page scroll on phones.

## Decisions, constraints & rationale

- Separate, read-only "Production List" view — no edits, deletes, re-numbering, re-saving, or Sheets synchronisation. No new tables; no moving of live orders.
- Christmas and regular orders combined in one list (explicit user request).
- Status inclusion resolved: include confirmed **and** prepared orders; exclude cancelled, pending, collected (explicit user request).
- Prepared orders remain visible but distinguishable: prepared quantity shown alongside remaining total; fully prepared items ticked/faded; prepared amounts marked on printouts.
- Different units always stay on separate lines (explicit user request).
- Item name handling: merge only capitals/spacing automatically. Hand-typed variants use staff-managed groupings stored separately from orders. Similar-names panel suggests groupings; any staff member may group or mark as genuinely different. Groupings viewable/renamed/undoable; grouped totals expandable. Optional post-Christmas typeahead for order entry.
- Default Production range: today plus the next two days, with option to pick any other day or range (user confirmed).
- Feature details: per-day sections, alphabetical sort, aggregate quantities, order count behind each total, special instructions under item totals, anomaly warnings (missing dates/items/zero quantities); printing never changes order status.
- "Production" in main menu alongside Orders and Calendar.
- Rollout: additive; validate totals against current Christmas order list before relying on it; defer prepared-marking workflow/export.
- Google Sheets remains a separate backup/reporting feature, not part of live production workflow.
- Orders list height fix is layout-only: order cards, filters, selection, editing/saving unchanged; staff comments box inside cards keeps its size.
- Authentication requirements exist; never store passwords, PINs, tokens, or recovery codes in memory.

## Open questions & assumptions

- Unresolved: on phones, whether the orders list should scroll with the whole page (suggested) or keep an internal scrolling box.
- Unresolved: orientation the shop iPad is mostly used in (portrait vs landscape) — layout to suit.
- Assumption: typeahead suggestions for order entry deferred until after Christmas to avoid changing entry workflow in season.
- Assumption: prepared-marking workflow may be requested later for authorised staff — kept out of initial version.