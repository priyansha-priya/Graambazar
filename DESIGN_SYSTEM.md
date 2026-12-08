# Tazgo — Dual-Mode Design System

The single source of truth for colours is `src/styles/tokens.css`. Use the **semantic** Tailwind
colours below in components, never hex values. `src/config/theme.ts` mirrors the same values for
code that needs them in JavaScript (charts, canvas, inline styles).

---

## 1. Colour

### 1.1 Brand palette

| Name | Value | Role |
| :--- | :--- | :--- |
| Tazgo Tangerine | `#FF5A1F` (`tangerine-500`, full 50–950 scale) | Food and every non-quick shop section |
| Taaza Emerald | `#00B16A` (`taaza-500`, full 50–950 scale) | Quick commerce / grocery |
| Turmeric Gold | `#FFB800` (`turmeric-500`) | Promos, ratings, highlights |
| Roasted Charcoal | `#181A1F` (`charcoal`) | Text in light mode, base background in dark mode |
| Warm Alabaster | `#F8F9FA` (`alabaster`) / `#FFFFFF` | Page background / elevated cards in light mode |

Brand scale utilities (`bg-tangerine-100`, `text-taaza-700`, …) exist for illustrations and
one-off moments. Everyday UI uses the semantic tokens so it follows the section and the scheme.

### 1.2 Section modes

`data-mode` on `<html>` (set by `ThemeProvider`) or on any subtree (`<ThemeScope>`) decides what
`brand*` resolves to:

| Mode | Used for | `brand` (fills) | `brand-ink` light / dark |
| :--- | :--- | :--- | :--- |
| `food` (default) | Food, Apparel, Furniture, every STORES section, the seller and admin portals | `tangerine-700` | `tangerine-700` / `tangerine-400` |
| `quick` | The QUICK section | `taaza-700` | `taaza-700` / `taaza-400` |

**Why 700 and not the pure brand colour?** White text on `#FF5A1F` is 3.1:1 and on `#00B16A`
2.8:1, below WCAG AA (4.5:1). The 700 steps give 5.5:1 and 5.9:1. The pure colour is
`brand-vivid`, for icons, illustrations, large display text and decorative fills only.

### 1.3 Semantic tokens

| Token (spec name) | Tailwind colour | Light | Dark |
| :--- | :--- | :--- | :--- |
| `background` | `page` / `background` | `#F8F9FA` | `#181A1F` |
| `surface` | `surface` | `#FFFFFF` | `#20232A` |
| `surfaceElevated` | `card` / `surface-elevated` | `#FFFFFF` | `#282C34` |
| — | `surface-muted` | `#F1F3F5` | `#2E323B` |
| `textPrimary` | `ink` | `#181A1F` | `#F1F3F5` |
| `textSecondary` | `ink-muted` | `#5F6672` | `#A4ABB8` |
| — | `ink-subtle` (placeholders, disabled) | `#8A919C` | `#7C8493` |
| `border` | `line` / `line-strong` | `#E4E6EA` / `#CDD1D7` | `#353A44` / `#4A505C` |
| `brandPrimary` | `brand` (+ `text-on-brand`) | per mode, 700 step | same |
| `brandPrimaryHover` | `brand-hover` | per mode, 800 step | same |
| `brandSoftBg` | `brand-soft` (+ `brand-soft-line`) | per mode, 50 step | brand at 16% |
| — | `brand-ink` (brand text and icons) | per mode, 700 step | per mode, 400 step |
| `accent` | `accent` (+ `text-on-accent`, `accent-ink`, `accent-soft`) | `#FFB800` | `#FFB800` |
| `success` | `success`, `success-ink`, `success-soft`, `success-line`, `success-fill` | `#15803D` | `#4ADE80` |
| `warning` | `warning`, `warning-ink`, `warning-soft`, `warning-line`, `warning-fill` | `#B45309` | `#FBBF24` |
| `error` | `error`, `error-ink`, `error-soft`, `error-line`, `error-fill` | `#DC2626` | `#F87171` |
| — | `info` (same set) | `#2563EB` | `#60A5FA` |
| — | `inverse` + `on-inverse` (toasts, cart bar) | `#181A1F` | `#3A3F4A` |
| — | `overlay` (modal backdrops) | charcoal 60% | black 70% |

Rules:
- Text or an icon on a surface: `text-ink`, `text-ink-muted`, `text-brand-ink`, `text-error`, …
- A filled button or chip with white text: `bg-brand text-on-brand`, `bg-error-fill text-white`.
- Turmeric is too light for text on white (1.7:1): use `bg-accent text-on-accent` or `text-accent-ink`.
- Status tints: `bg-success-soft text-success-ink border-success-line` (same pattern for the others).
- Old names (`primary`, `primary-dark`, `primary-light`, `main`, `secondary`, `border`) still work
  as aliases of the new tokens. Don't use them in new code.

### 1.4 Using the modes in code

```tsx
// App.tsx already does this: Quick tab → quick, any other tab and seller/admin → food.
const { setMode, colorScheme, setColorScheme, resolvedColorScheme } = useTheme();

// A part of the page in another section's colours (e.g. a Quick rail on the Food tab):
<ThemeScope mode="quick"><QuickRail /></ThemeScope>

// The section for a vertical from GET /api/catalog/verticals:
brandModeForVertical(vertical.id, vertical.kind); // 'quick' | 'food'
```

Light / dark / system is chosen by the customer in the drawer (**Appearance**) and saved as
`tazgo.colorScheme`. `index.html` applies it before React starts, so there is no light flash.
The seller and admin portals follow the same choice. The Udhari screens are still on hardcoded hex,
so `App.tsx` forces light while one of them is open (`setLightOnly`).

### 1.5 Portal conventions

- **Status means status, not brand.** Delivered, approved, paid, active, "saved" toasts:
  `success-*`. `brand` is for actions, selection and identity (buttons, active tabs, the logo).
- **Vertical identity** (vertical badges, per-vertical revenue): Food uses the Tangerine scale and
  Grocery the Taaza scale (`bg-tangerine-50 text-tangerine-800 dark:bg-tangerine-500/15 …`),
  so they don't change with the section mode.
- **Sidebars and dark hero panels are dark in both schemes.** Use fixed colours there
  (`bg-gray-900`, `slate-*` text, `text-brand-vivid` for brand accents), never `text-ink` or `bg-card`.
- **Categorical colours without a token** (order-status dots, purple / indigo / teal / rose tags):
  Tailwind palette plus a `dark:` companion, e.g. `bg-purple-100 dark:bg-purple-500/15`.
- **Checkbox and radio colour:** `accent-brand` (the `accent-*` utility sets `accent-color`;
  `accent-accent` would be Turmeric).
- **Banner colours are data**: defaults come from `brandScales` in `src/config/theme.ts` (700 steps,
  so white banner text passes AA).

---

## 2. Typography Hierarchy

- **Body and UI**: `Inter` (`font-sans`, the default).
- **Headings and brand display**: `Montserrat` 700–900 (`font-display`). `h1` uses it automatically; `h2`/`h3` (card, modal, sidebar titles) use Inter. Labels, nav, badges: Inter 500–600.
- **Numbers**: `tabular-nums` is on for the whole app so ₹ prices, ETAs, timers and counts don't jump.
- **Monospace (Order IDs, UTRs)**: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`

| Scale Token | Font Size | Line Height | Font Weight | Recommended Application |
| :--- | :--- | :--- | :--- | :--- |
| `text-xs` | 12px (0.75rem) | 16px | 400 / 500 | Badges, timestamps, fine print, table metadata |
| `text-sm` | 14px (0.875rem)| 20px | 400 / 500 / 600 | Form field inputs, table cell copy, secondary buttons |
| `text-base` | 16px (1.000rem)| 24px | 400 / 500 / 600 | Body copy, card titles, primary button text |
| `text-lg` | 18px (1.125rem)| 28px | 600 / 700 | Product names, section subheadings, modal titles |
| `text-xl` | 20px (1.250rem)| 28px | 600 / 700 | Storefront titles, page section headers |
| `text-2xl` | 24px (1.500rem)| 32px | 700 / 800 | Page titles, KPI card primary metrics |
| `text-3xl` | 30px (1.875rem)| 36px | 800 | Marketing banners, splash screen brand title |

---

## 3. Spacing & Grid System

All margins, paddings, and component gaps align with an **8pt geometric scale**:

- `space-1`: 4px (0.25rem) — micro gaps (icon to text)
- `space-2`: 8px (0.5rem) — chip padding, table cell vertical padding
- `space-3`: 12px (0.75rem) — card internal compact padding
- `space-4`: 16px (1.0rem) — default container padding, button horizontal padding
- `space-5`: 20px (1.25rem) — form field vertical separation
- `space-6`: 24px (1.5rem) — section separation, modal internal padding
- `space-8`: 32px (2.0rem) — page header to content block spacing
- `space-12`: 48px (3.0rem) — major dashboard module separation

---

## 4. Border Radius & Pill Standards

To satisfy enterprise UI requirements while maintaining high touch-affordability:
- **Rounded Pill (`rounded-full`)**: Exclusively reserved for interactive **Buttons** (`<Button />`), **Search Inputs**, and **Status Badges** (`<Badge />`).
- **Card & Container Radius (`rounded-xl` / 12px)**: Used for all product cards, KPI cards, table containers, and modals.
- **Micro Radius (`rounded-md` / 6px)**: Used for select dropdown menus, tooltips, and table cell image thumbnails.

---

## 5. Elevation & Shadows

- `shadow-none`: Flat elements with visible `1px border border-line`.
- `shadow-sm`: `0 1px 2px 0 rgba(0, 0, 0, 0.05)` — Cards at rest, table containers.
- `shadow-md`: `0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)` — Cards on hover, sticky headers.
- `shadow-xl`: `0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)` — Floating cart bar, drawers, modal dialogs.

---

## 6. Standard Component Dimensions

| Component | Standard Height | Minimum Width | Padding |
| :--- | :--- | :--- | :--- |
| **Pill Button (Small)** | 32px (h-8) | 72px | px-3 |
| **Pill Button (Medium / Default)** | 42px (h-[42px])| 110px | px-5 |
| **Pill Button (Large / Checkout)**| 50px (h-[50px])| 160px | px-8 |
| **Form Input / Select Field** | 44px (h-11) | Full width | px-4 |
| **Table Row Height** | 52px (h-[52px])| Full width | px-4 py-2 |
| **Desktop Sidebar Width** | 260px (w-64) | 260px (Collapsible to 72px)| p-4 |
| **Top Navigation Header** | 64px (h-16) | 100vw | px-6 |
| **Standard Modal Width** | Dynamic | Max 540px (`max-w-lg`) | p-6 |

---

## 7. Responsive Breakpoint Rules

| Breakpoint Name | Min Width | Target Devices & Screen Types | Layout Behavior |
| :--- | :--- | :--- | :--- |
| `mobile-sm` | 320px | Compact Android devices (JioPhone, entry-level) | 1 column, stacked controls, hidden non-essential icons |
| `mobile-md` | 375px | Standard smartphones (iPhone, Redmi, Samsung) | 1 column, full-width pill buttons, horizontal category scroll |
| `tablet` | 768px | iPads, Android tablets | 2-column card grid, collapsible mobile sidebar drawer |
| `desktop` | 1024px | Small laptops, 13-inch displays | Fixed 260px sidebar, 3-column store grid, 2-column checkout |
| `desktop-wide` | 1440px | Standard 24-inch enterprise monitors | Max content constraint `max-w-7xl mx-auto`, 4-column store grid |
| `ultra-wide` | 1920px–2550px | Large desktop displays | Centered bounded container, ultra-high contrast crisp layout |
