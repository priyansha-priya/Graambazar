# Tazgo – design system (customer app)

How the customer screens look and behave after the 2026-12 UI refresh. Tokens live in
`src/styles/tokens.css`, global rules in `src/index.css`. Product context: `PRODUCT.md`.
Partner and admin portals share the tokens but were not part of the refresh.

## Colour
Three layers (see the comment at the top of `tokens.css`):
1. Brand scales: `tangerine` (food / shops, 500 = #FF5A1F), `taaza` (quick, 500 = #00B16A),
   `turmeric` (promo, ratings), `charcoal`, `alabaster`. Illustrations and one-off moments only.
2. Runtime variables `--tz-*`, switched by `[data-mode="food" | "quick"]` on `<html>` and `.dark`.
3. Semantic Tailwind colours used by components: `bg-page`, `bg-card`, `bg-surface-muted`,
   `text-ink`, `text-ink-muted`, `text-ink-subtle`, `border-line`, `bg-brand`, `text-brand-ink`,
   `text-on-brand`, `bg-brand-soft`, `success / warning / error / info` (each with `-ink`, `-soft`,
   `-line`, `-fill`).
- Components use only layer 3: no raw hex, no `bg-white`, no `text-gray-*`, no `bg-red-600`.
- Brand colour marks actions and the current state. Status words use status colours: "Delivers to
  you" and "Free" are success; a paused shop is neutral muted; problems are error.
- Filled brand buttons use the 700 step (AA with white text). Never violet.

## Type
- Inter for body and UI, Plus Jakarta Sans (600–800) for h1–h3. Tabular digits app-wide.
- Scale: 12 / 14 / 16 / 18 / 20 / 24 px (`text-xs` … `text-2xl`). Nothing under 12 px on customer
  screens (the header's count dots are the only exception).
- Prices: `formatPrice()` hides `.00` on whole rupees in browse screens (₹26, ₹26.50); bills and
  totals use `formatINR()` with paise. All values come from the server in paise.
- `body` has `overflow-wrap: break-word`: a long server word (shop, product) breaks instead of
  widening the page. Inside a flex row use `[overflow-wrap:anywhere]` (break-word does not shrink a
  flex item). Product names clamp to two lines (`line-clamp-2`, never together with `block`/`flex`,
  which override its `display`).

## Shape and depth
- Radius: `rounded-2xl` (16) for cards, sheets and banners; `rounded-xl` (12) for inputs, rows and
  steppers; `rounded-full` for buttons, pills and chips.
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
- `components/ui/Button`: primary, secondary, outline, ghost, destructive. Pill shape.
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
