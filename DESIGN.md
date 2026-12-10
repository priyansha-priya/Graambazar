# Tazgo – design system

How the customer screens look and behave after the 2026-12 UI refresh. Tokens live in
`src/styles/tokens.css`, global rules in `src/index.css`. Product context: `PRODUCT.md`.
The partner and admin portals use the same tokens and rules, plus the "Portals" section at the end
(being applied by the portal refresh, `plans/partner-admin-ui-refresh.md`).

## Colour
Three layers (see the comment at the top of `tokens.css`):
1. Brand scales: `indigo` (the brand, 950 = Deep Indigo #1E1B4B) and `saffron` (accent,
   500 = Saffron Gold #FFB703), one brand for every section and portal; `turmeric` (ratings),
   `charcoal`, `alabaster`. `tangerine` and `taaza` stay only as section markers (admin Food /
   Grocery badges). Illustrations and one-off moments only.
2. Runtime variables `--tz-*`, switched by `.dark`.
3. Semantic Tailwind colours used by components: `bg-page`, `bg-card`, `bg-surface-muted`,
   `text-ink`, `text-ink-muted`, `text-ink-subtle`, `border-line`, `bg-brand`, `text-brand-ink`,
   `text-on-brand`, `bg-brand-soft`, `success / warning / error / info` (each with `-ink`, `-soft`,
   `-line`, `-fill`).
- Components use only layer 3: no raw hex, no `bg-white`, no `text-gray-*`, no `bg-red-600`.
- Brand colour marks actions and the current state. Status words use status colours: "Delivers to
  you" and "Free" are success; a paused shop is neutral muted; problems are error.
- Light: filled brand = indigo-950 with white text; brand text and the current state =
  indigo-700, so they read apart from body text. Dark: the brand turns saffron and text on a fill
  turns indigo. So text on a brand fill is always `text-on-brand` (tints: `bg-on-brand/15`), never
  `text-white`. Saffron on white is for accents and icon details only, never for text.
- Icons: the Tazgo two-colour set (`Tz.*` from `components/ui/TzIcon.tsx`), Lucide where it has none.

## Type
- Inter for body and UI, Montserrat (700–900) for page headings (h1, `.font-display`, `.auth-display`); card/modal/sidebar titles (h2, h3) use Inter. Tabular digits app-wide.
- Scale: 12 / 14 / 16 / 18 / 20 / 24 px (`text-xs` … `text-2xl`). Nothing under 12 px on customer
  screens (the header's count dots are the only exception).
- Prices: `formatPrice()` hides `.00` on whole rupees in browse screens (₹26, ₹26.50); bills and
  totals use `formatINR()` with paise. All values come from the server in paise.
- `body` has `overflow-wrap: break-word`: a long server word (shop, product) breaks instead of
  widening the page. Inside a flex row use `[overflow-wrap:anywhere]` (break-word does not shrink a
  flex item). Product names clamp to two lines (`line-clamp-2`, never together with `block`/`flex`,
  which override its `display`).

## Shape and depth
- Radius: `rounded-2xl` (16) for cards, sheets and banners; `rounded-xl` (12) for buttons, inputs,
  rows and steppers (`rounded-lg`, 8, on buttons 32 px tall or less, such as `Button size="sm"`);
  `rounded-full` only for filter chips, segmented switches, badges, avatars and round icon buttons.
  Links styled as buttons (Call, Retry) take the button shape.
- Shadows: `shadow-xs` on resting cards, `shadow-lg` on sheets and popovers.

## Touch
- Every control outside running text is at least 44 × 44 px (`min-h-11`, `h-11 w-11`; `Button`
  `sm` adds an invisible hit area). Steppers are `h-11` with 44 px step buttons.
- Hover styles apply on hover-capable devices only (Tailwind 4 `hover:`).
- No tap highlight; buttons and tabs don't start a text selection; inputs are 16 px under 640 px
  so phones don't zoom; flex inputs need `min-w-0`.
- Bottom bars and sheets add `env(safe-area-inset-bottom)`.

## Motion
- Tokens: `--tz-ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--tz-dur-fast: 120ms`,
  `--tz-dur-base: 200ms`, `--tz-dur-sheet: 280ms`. Use `duration-[var(--tz-dur-fast)]
  ease-[var(--tz-ease-out)]`.
- Only transform, opacity and colour animate. Tailwind 4 `scale-*` / `translate-*` are the CSS
  `scale` / `translate` properties: list them in `transition-[…]`.
- Press: `active:scale-[0.97]` (buttons), `0.98`–`0.99` (cards, tabs). Linked cards lift 2 px on
  hover and product photos zoom 1.03 inside their frame, both `motion-safe:` only.
- Sheets slide up on phones (`.sheet-panel`), fade in from 640 px. Overlays render in a portal on
  `document.body`: a transformed ancestor must never hold a `position: fixed` child.
- Nothing animates on scroll or on keyboard actions; quantity taps are instant. No carousels, tilt
  or timed tabs.
- `prefers-reduced-motion: reduce`: keyframes off, pulse/ping off, every transition 0 s, no smooth
  scrolling. State still changes, it just doesn't move.

## Shared parts (use these, don't rebuild them)
- `components/ui/Button`: primary, secondary, outline, ghost, destructive. 12 px corners
  (8 px on `sm`), like the shop menu's Add button.
- `components/ui/BackLink`: the "← Back to …" link above a page title.
- `components/ui/Sheet`: bottom sheet / dialog with focus trap, Escape and focus return.
- `components/ui/Modal` with `mobileSheet`: a dialog that is a bottom sheet on phones.
- `features/cart/CartBar`: the fixed "N items · View cart" bar on browse screens (no total).
- `features/cart/CartView` exports `PayBar` (sticky "To pay ₹X" + main action), `QuoteSummary`
  (server bill, free-delivery progress from `freeDeliveryRemainingPaise`), `StoreChangedNotice`,
  `FulfilmentChooser`.
- Product image frame: square, `bg-surface-muted`, `object-contain`; no photo = a calm neutral tile
  with an icon, never a gradient or "Image coming soon".
- Card: `rounded-2xl border border-line bg-card shadow-xs`. Never a card inside a card.

## Portals (partner and admin)
Everything above applies. These rules add what working screens need.

### Laptop first, a few phone tasks
Both portals are designed for a laptop or desktop (1280 px and wider); most of the work happens
there. Only the quick "check and act" tasks below get a designed phone layout. Every other screen
must still work on a phone (no sideways scroll, nothing cut off, 12 px floor) but is not tuned
for it.

| Portal | Phone tasks (designed for 360–767 px) |
|---|---|
| Partner | Live Orders (accept / reject before the countdown, mark ready, hand over; buzzer); pause or resume the store; mark an item out of stock / back in stock; today at a glance (orders, sales, cash on delivery to collect) |
| Admin | "Needs attention" counts on the dashboard; find an order (TZ- code or customer phone) and act on it (cancel, refund, call); find a partner store and pause / resume or call it; KYC decision (approve / request changes, documents full screen); support cases (reply, close); find a customer by phone (recent orders, block); hide a product |

Laptop only (basic on a phone): analytics and charts, adding and editing products, stock bulk edits,
masters, coverage, settings, audit logs, payouts and finance (view only on a phone, no approvals),
broadcasts, safety and quality management, runners, partner KYC documents upload, full profiles.

### Density
- Laptop: table rows 40 px with a fine pointer (`@media (pointer: fine)`), controls 36–40 px; 12 px
  is the smallest text anywhere, table captions and meta lines included (no `text-[10px]` /
  `text-[11px]`).
- Phone tasks: 44 px controls, the main action full width, two figure tiles per row.
- Touch screens (`pointer: coarse`) get 44 px rows and controls on every screen.
- Hindi labels stay; in sidebars they are 12 px under the English label.

### Page structure
- One breadcrumb trail per page, then `PageHeader`: title, optional Hindi subtitle, one primary
  action on the right (below the title on phones). The store or record name appears once.
- Order on a page: what needs action → figures → the list or table → secondary detail. A dashboard
  leads with its attention list, not with charts.
- Figure tiles (`components/data-display/KPICard`): label, value in tabular digits, one supporting line, optional link to the
  list it counts. The skeleton has the tile's exact size. Don't repeat the same counts as tiles and as
  filter chips: pick one.

### Lists and tables
- Admin tables fit a 1280 px laptop without a sideways scroll: the actions column is never cut off.
  Numbers right-aligned, status as a `Badge`, row actions as one "⋯" menu or a labelled button
  (icon-only buttons carry an `aria-label` and a tooltip).
- Under 768 px, the tables of the phone tasks (orders, partners, customers, support, KYC) become
  stacked cards (one card per row, the key fields first). Other tables keep scrolling sideways
  inside their card, with a visible edge fade.
- Filters: search plus the two most used filters inline; the rest in a "Filters" panel (a sheet on
  phones), with a count of active filters and "Clear". On phones the results come before any filter
  beyond search.
- Long lists page (25 rows by default). Empty, loading and error states are rows inside the table
  area, with a retry.

### Records and actions
- Record panels (order, partner, customer, finance) open in the shared `Drawer`: sticky header with
  the record's code and status, sticky footer with the actions, full-screen sheet on phones.
- Actions come from the server where it decides them (`nextActions`, permissions); never show a
  button the server would refuse. Destructive actions ask for confirmation with the reason field
  when the server needs one.

### Status colour
- One mapping per status family (order, payment, KYC, payout, moderation), shared by every screen.
  Success = done or approved, warning = waiting on someone, error = failed or rejected, neutral =
  cancelled, closed or not applicable. Progress bars use brand or success, never error.

### Shared portal parts
- `layout/PortalSidebarFrame` (`SidebarItem`, `SidebarGroupLabel`): the partner and admin side menus.
- `data-display/MasterDataTable` (masters), `data-display/Pagination` (`inCard` for the bottom row of a
  table card), `data-display/KPICard`, `ui/Drawer`, `ui/Badge`.
- `.scroll-shadow-x` on a table's `overflow-x-auto` box; `.popover-in` on header popovers.

### Navigation
- Sidebars use the same semantic tokens as the rest of the app and follow light and dark mode.
  On phones they open as a portal drawer with a visible close button.
- Partner phones get a small bottom bar for the phone tasks: Orders (with the new-order count),
  Stock, Today, and a store open / paused switch; everything else stays in the menu. Desktop keeps
  the sidebar.
- Admin phones: the dashboard opens on the "Needs attention" counts and a search for order,
  partner or customer; no bottom bar.

### Motion in the portals
- Drawers and phone sidebars slide from their edge with a transition (not a keyframe), 280 ms
  `var(--tz-ease-out)`; popovers scale from their trigger, 150 ms; buttons press at 0.97.
- A new order arriving while Live Orders is open may slide in once (200 ms). Nothing else moves:
  no motion on tables, filters, sorting, tabs, charts or keyboard actions, no endless bounce or pulse.
