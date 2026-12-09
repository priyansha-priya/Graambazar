# Tazgo UI/UX Audit Report (Phase 1, read-only)

Date: 2026-12-07 · Repo: `frontend/` (branch `development`) · Scope: the Customer, Partner and Admin portals.
No source or config file was changed for this audit. The only files written are this report and the four QA files.

How the evidence was gathered:
- **Code** means the finding comes from reading the source.
- **Browser** means it was seen in the running app: `localhost:3000` against the local backend on Neon `dev`, signed in as a super admin, with Chrome viewport emulation.
- Emulation is not a real phone. Touch, safe-area and keyboard behaviour still need real hardware.

---

## Status update (2026-12-09)

Checked against the code on `development` on 2026-12-09 (code only; no QA case was rerun).

| Finding | Status | Evidence |
|---|---|---|
| F-A1 Admin first load blocked by 13 queries | Fixed | `AdminContext.tsx:438` gates the frame on `rbac.isPending` only; backend list batching and `GET /api/admin/summary` deployed. Load time not re-measured |
| F-A2 Generic skeleton shape | Likely fixed | Per-screen skeletons in `Skeletons.tsx` (`LiveOrdersSkeleton`, `OrderListSkeleton`, `QuickHomeSkeleton`…); retest |
| F-A3 Duplicate KYC tiles | Fixed | `dashboardHelpers.ts:488-503`: each tile has its own description and target |
| F-A4 Huge screen files | Open | `AdminPayoutsView` 2138 lines, `SellerSafetyQualityView` 1377, `App.tsx` 1264 (grew) |
| F-A5 Progress bars animate layout | Open | `transition-all` still on bars: `AdminAnalyticsView.tsx:226`, `DashboardTrendsSection.tsx:226,330` (14 uses overall, was 26) |
| F-P1 Partner live orders slow, two stages | Partly fixed | Admin skeleton no longer shown first; load time not re-measured |
| F-P2 Partner tabs cut at 390 px | Fixed | Label "Ready & sent"; tab row scrolls with an edge fade (`SellerOrdersTerminal.tsx:185`) |
| F-P3 Safety screen size | Open | 1377 lines |
| F-C1 Location gate dead end | Fixed | `CustomerHome.tsx` `WelcomePanel`: what you can order, plus Set delivery location |
| F-C2 No bottom navigation | Fixed | `components/layout/CustomerBottomNav.tsx` |
| F-C3 No filters or sort | Open | |
| F-C4 Search has no help states | Open | |
| F-C5 Checkout single column on desktop | Open | |
| F-S1 Safe areas do nothing | Fixed | `viewport-fit=cover` in `index.html`; still to check on an iPhone |
| F-S2 No `theme-color` | Fixed | `index.html` (light and dark) |
| F-S3 Toasts cut each other short | Fixed | On `development` |
| F-S4 Tap delay | Open | 2 `touch-action` rules |
| F-S5 Loading time | Re-measure | On the deployed Render + Neon build |

Also still true: `@google/genai` is in `package.json` and not imported anywhere in `src/`.

---

## 1. Executive summary

Tazgo is not a template app that needs a full rebuild. The customer refresh, the partner and admin refresh, and the login redesign (Dec 2026) already gave it:
- one token system (`src/styles/tokens.css`) with food and quick colour modes and a dark theme;
- shared sheets, drawers and modals;
- 44 px touch targets on customer screens and 12 px minimum text;
- reduced-motion support and motion tokens.

The biggest problems now are **structure and speed, not looks**:

1. **The admin portal waits for 13 API lists before it draws anything** (`AdminContext.tsx:447`, `App.tsx:929`).
   - In the browser, every full load of an admin page showed only skeletons for more than 10 s.
   - The dashboard appeared somewhere between 10 and 35 s after a reload.
   - A super admin opening a partner page sees the same admin-shaped skeleton first.
   - This is the top issue (P0 for admin).
2. **The customer portal has no bottom navigation.** Orders, profile and the other sections live only in the header drawer. The phone home is gated behind "Choose your delivery location", with nothing to browse before that.
3. **Very large screen files**, which make any redesign risky:
   - `AdminPayoutsView` 2143 lines, `SellerSafetyQualityView` 1380, `App.tsx` 1188, `AdminProductsView` 1138, `AdminSellerDirectoryView` 1043.
   - `App.tsx` also holds the toast, the portal header pills and every admin screen switch.
4. **Mobile platform gaps:**
   - no `viewport-fit=cover`, so the 8 `env(safe-area-inset-*)` paddings resolve to 0;
   - no `theme-color`;
   - only 1 `touch-action` rule.
5. **Motion is mostly sound, with a few faults:**
   - 26 `transition-all` uses, some animating width on progress bars;
   - two keyframe classes on plain `ease-out` instead of the token curve;
   - 500–700 ms durations on finance and order trackers;
   - toasts that clip each other.

The visual direction should be kept, not replaced: warm, local, quick, with a clear Hindi/English pairing. The work ahead is a **refinement** under one design direction.

### Actual screen counts

Counted from `src/routing/routes.ts` and `App.tsx`.
- Customer quick pages, item sheet and auth screens each have their own URL, so each counts as one screen.
- The admin access gate is a state, not a route, so it is not counted.
- Legacy redirects (`/seller/…`, `/admin/sellers`) are not counted.

| Portal | Total | Mobile-first | Desktop-first | Hybrid |
|---|---|---|---|---|
| Customer (incl. 5 auth screens) | 18 | 18 | 0 | 0 |
| Admin | 30 | 0 | 30 | 0 |
| Partner | 9 | 0 | 0 | 9 |
| Shared (Not Found) | 1 | 0 | 0 | 1 |
| **Total** | **58** | **18** | **30** | **10** |

---

## 2. Application architecture

| Area | What is there |
|---|---|
| Stack | React 19, Vite 8, Tailwind 4 (`@tailwindcss/vite`, no `tailwind.config`), TypeScript, react-router-dom 7 (`BrowserRouter` in `main.tsx`) |
| Server state | TanStack Query v5 (`src/lib/queryClient.ts`, keys in `src/lib/queryKeys.ts`, `apiGet` / `apiSend` in `src/lib/api.ts`) |
| Client state | Contexts in `src/contexts/`: Auth, Cart, Location, Order (demo), Seller, SellerOrders, Safety, Theme, Udhari, Admin (identity, permissions, badges, error banner) |
| Auth | Better Auth react client (`src/lib/authClient.ts`), session cookie through the Vite `/api` proxy |
| Portal separation | `src/routing/routes.ts` (`parseRoute`, `portalOf`) plus `src/routing/access.ts` (`accountKindOf`, `mayOpen`). Each account kind opens one area; only `SUPER_ADMIN` opens all three, through the view switch in each side menu |
| Layout | `App.tsx` renders the header, the portal frame and the active screen. Admin and partner use `PortalSidebarFrame` (`AdminSidebar`, `SellerSidebar`, `PortalViewSwitch`) with `PageHeader` and `Breadcrumbs`. Customer uses `DeliveryHeader`, `VerticalTabs`, `CustomerDrawer` and `CartBar` |
| Shared UI | `components/ui` (Button, Badge, Drawer, Input, Modal with `mobileSheet`, Select, Sheet, Tabs, BackLink); `components/data-display` (DataTable, MasterDataTable, KPICard, Pagination); `components/feedback` (ConfirmDialog, EmptyState, Loader, Skeletons) |
| Tokens | `src/styles/tokens.css`: semantic colours (`bg-page`, `bg-card`, `text-ink`, `border-line`, `bg-brand`…), `data-mode` `food` (tangerine) or `quick` (taaza), dark mode, motion tokens (`--tz-ease-out`, `--tz-dur-fast` 120 ms, `--tz-dur-base` 200 ms, `--tz-dur-sheet` 280 ms) |
| Motion | CSS keyframes in `src/index.css` (fadeIn, sheetUp, slideRight, slideUp, popoverIn, orderArrive, drawerInRight, drawerInUp, shimmer) with a full reduced-motion block; `motion` is used only in `PartnerSubmittedCelebration.tsx` |
| Code splitting | Admin screens are behind `Suspense` (lazy) in `App.tsx` |
| Dependencies | `@google/genai` is in `package.json` and looks unused (not checked in depth) |

---

## 3. Screen inventory

Quality key:
- **Good**: no structural issue found.
- **Needs improvement**: works, but has clear UX or code-size issues.
- **Critical**: blocks or badly slows the main task.

Ratings marked **(B)** were seen in the browser. All others come from code.

### Customer (mobile-first, 18)

| # | Screen | Route | Component | Layout | Quality | Priority | Affected files | Recommendations |
|---|---|---|---|---|---|---|---|---|
| C1 | Home: quick store | `/`, `/t/quick` | `QuickCommerceView` (page `home`) in `CustomerHome` | Header + tabs + rails, `CartBar` | Needs improvement | P1 | `features/verticals/CustomerHome.tsx`, `features/quick/QuickCommerceView.tsx` | Browsable state before a pincode is chosen; bottom nav |
| C2 | Home: shop list (Food, Apparel…) | `/t/:vertical` | `VerticalShopList` | Header + tabs + list | Needs improvement (B) | P1 | `features/verticals/VerticalShopList.tsx`, `DeliveryHeader.tsx`, `VerticalTabs.tsx` | Location gate is a dead end at 390 px; add filters/sort (only text search today) |
| C3 | Shop menu | `/t/:vertical/shop/:shop` | `ShopMenuView` + `ItemOptionsSheet` | Sticky chips, item list, `CartBar` | Good | P2 | `features/verticals/ShopMenuView.tsx`, `ItemOptionsSheet.tsx` | Veg/price filter chips; search inside menu |
| C4 | Quick category | `/t/quick/c/:category` | `QuickCommerceView` (page `category`) | Grid + `CartBar` | Good | P2 | `features/quick/QuickCommerceView.tsx`, `components/QuickItemCard.tsx` | Sort and filter sheet |
| C5 | Quick search | `/t/quick/search?q=` | `QuickCommerceView` (page `search`) | Search field + grid | Needs improvement | P1 | same | Recent and suggested searches, empty-result help |
| C6 | Item sheet | `?item=:id` | `Sheet` in `QuickCommerceView` | Bottom sheet | Good | P3 | same, `components/ui/Sheet.tsx` | Drag-to-dismiss (`emil:gestures`) |
| C7 | Cart | `/cart`, `/cart/:vertical` | `CartView` | Page + `PayBar` | Good | P2 | `features/cart/CartView.tsx`, `useCartQuote.ts` | Quantity change feedback (see motion) |
| C8 | Checkout | `/checkout`, `/checkout/:vertical` | `CheckoutView` | Page + `PayBar`, address sheet | Good | P2 | `features/checkout/CheckoutView.tsx` | Two columns at ≥1024 px (summary sticky right) |
| C9 | Order history | `/orders` | `OrderHistoryView` | List | Good | P2 | `features/orders/OrderHistoryView.tsx` | Reorder action |
| C10 | Order tracking | `/orders/:orderNumber` | `OrderTrackingView` | Status band + steps | Needs improvement | P2 | `features/orders/OrderTrackingView.tsx`, `components/GranularOrderStatusTracker` | 500–700 ms transitions → 200–280 ms |
| C11 | My Udhar | `/udhar` | `CustomerUdharView` | Page | Not rated (Udhari skipped by owner) | — | `features/udhari/CustomerUdharView.tsx` | Out of scope |
| C12 | Profile | `/profile` | `ProfileScreen` | Page | Needs improvement | P2 | `features/profile/ProfileScreen.tsx` (691 lines) | Split into section components before restyling |
| C13 | Become a partner | `/become-a-partner` | `BecomePartnerScreen` + `PartnerChecklist` | Page + steps | Good | P3 | `features/partnerSignup/BecomePartnerScreen.tsx` | Keep |
| C14 | Login | `/login` | `LoginScreen` (in `AuthExperience`) | Auth shell | Good | P3 | `features/auth/LoginScreen.tsx` | Redesigned Dec 2026, keep |
| C15 | Sign up | `/signup` | `SignUpScreen` | Auth shell | Good | P3 | `features/auth/SignUpScreen.tsx` | Keep |
| C16 | Forgot password | `/forgot-password` | `ForgotPasswordScreen` | Auth shell | Good | P3 | `features/auth/ForgotPasswordScreen.tsx` | Keep |
| C17 | Reset password | `/reset-password` | `ResetPasswordScreen` | Auth shell | Good | P3 | `features/auth/ResetPasswordScreen.tsx` | Keep |
| C18 | Verify phone | `/verify-phone` | `VerifyPhoneScreen` (redirects while phone OTP is off) | Auth shell | Good | P3 | `features/auth/VerifyPhoneScreen.tsx` | Keep |

### Partner (hybrid, 9)

The partner phone bar (`PartnerPhoneBar`: Orders, Stock, Today, Open switch) shows under 768 px.

| # | Screen | Route | Component | Layout | Quality | Priority | Affected files | Recommendations |
|---|---|---|---|---|---|---|---|---|
| P1 | Dashboard | `/partner` | `SellerDashboardView` | Sidebar frame | Good | P2 | `features/seller/SellerDashboardView.tsx` | Keep store header and pause |
| P2 | Store analytics | `/partner/analytics` | `SellerAnalyticsView` | Sidebar frame | Needs improvement | P2 | `features/seller/SellerAnalyticsView.tsx` (550) | Desktop-oriented; simple "today" figures on phone |
| P3 | Live orders | `/partner/orders` | `SellerOrdersTerminal` | Sidebar frame / phone bar | Needs improvement (B) | P1 | `features/seller/SellerOrdersTerminal.tsx`, `App.tsx` | Two-stage loading (generic skeleton, then order skeleton); still loading after 16 s in test. Status tabs cut at 390 px ("Ready / on the w…"): needs a scroll fade or a shorter label |
| P4 | Dispatch / runners | `/partner/runners` | `SellerDispatchView` | Sidebar frame | Good | P2 | `features/seller/SellerDispatchView.tsx` | Keep |
| P5 | Menu & products | `/partner/products` | `SellerStoreProductsView` (CATALOG) | Sidebar frame | Good | P2 | `features/seller/catalog/SellerStoreProductsView.tsx` | Bulk edit stays desktop |
| P6 | Inventory & stock | `/partner/stock` | `SellerStoreProductsView` (INVENTORY) | Sidebar frame | Good | P1 | same | Fast availability toggles on phone (main phone task) |
| P7 | Udhari | `/partner/udhari` | `SellerUdhariView` | — | Not rated (skipped) | — | `features/udhari/SellerUdhariView.tsx` | Out of scope |
| P8 | Safety & quality | `/partner/safety` | `SellerSafetyQualityView` | Sidebar frame | Needs improvement | P2 | `features/seller/SellerSafetyQualityView.tsx` (1380) | Split by tab before any redesign |
| P9 | Store settings | `/partner/settings` | `SellerSettingsView` | Sidebar frame | Good | P3 | `features/seller/SellerSettingsView.tsx` | Keep |

### Admin (desktop-first, 30)

All admin screens sit in `PortalSidebarFrame` + `AdminSidebar` with `PageHeader`, and all are gated by `isAdminDataLoading` (`App.tsx:929`). For that reason every admin screen carries the shared **P0 first-load issue** (see F-A1) on top of the rating below.

| # | Screen | Route | Component (file under `src/features/admin/`) | Lines | Quality | Priority | Recommendations |
|---|---|---|---|---|---|---|---|
| A1 | Dashboard | `/admin` | `AdminDashboardView.tsx` | 785 | Needs improvement (B) | P0 | Progressive load; merge the two KYC tiles |
| A2 | Analytics | `/admin/analytics` | `AdminAnalyticsView.tsx` | 342 | Needs improvement | P2 | `transition-all` on bars → `transform: scaleX` |
| A3 | Verticals | `/admin/verticals` | `AdminVerticalsView.tsx` | 463 | Good | P3 | — |
| A4 | Categories master | `/admin/masters/categories` | `masters/CategorySubcategoryMasterView.tsx` | 584 | Good | P3 | Shared master layout |
| A5 | Brands master | `/admin/masters/brands` | `masters/BrandMasterView.tsx` | 485 | Good | P3 | same |
| A6 | Units master | `/admin/masters/units` | `masters/UnitMeasurementMasterView.tsx` | 596 | Good | P3 | same |
| A7 | Attributes master | `/admin/masters/attributes` | `masters/ProductAttributeMasterView.tsx` | 638 | Good | P3 | same |
| A8 | Variants master | `/admin/masters/variants` | `masters/ProductVariantSizeMasterView.tsx` | 525 | Good | P3 | same |
| A9 | Add-ons master | `/admin/masters/addons` | `masters/AddonsCustomizationMasterView.tsx` | 666 | Good | P3 | same |
| A10 | Availability master | `/admin/masters/availability` | `masters/AvailabilityStockConfigMasterView.tsx` | 779 | Needs improvement | P3 | Split |
| A11 | Products | `/admin/products` | `AdminProductsView.tsx` | 1138 | Needs improvement | P1 | Split; bulk actions; saved filters |
| A12 | Partner KYC applications | `/admin/applications` | `AdminSellerApplicationsView.tsx` | 752 | Good | P1 | Keep doc preview flow |
| A13 | Partners | `/admin/partners` | `AdminSellerDirectoryView.tsx` | 1043 | Needs improvement | P1 | Split Partner 360 drawer out |
| A14 | Safety | `/admin/safety` | `AdminSafetyQualityView.tsx` | 606 | Needs improvement (B) | P2 | Food shop with no profile shows "Grocery" (known) |
| A15 | Coverage | `/admin/coverage` | `AdminSellerCoverageView.tsx` | 394 | Good | P3 | — |
| A16 | Orders | `/admin/orders` | `AdminOrdersView.tsx` | 902 | Needs improvement (B) | P0 | Skeleton >10 s on load; split |
| A17 | Customers | `/admin/customers` | `AdminCustomersView.tsx` | 531 | Good | P2 | — |
| A18 | Delivery fleet | `/admin/fleet` | `AdminDeliveryFleetView.tsx` | 385 | Good | P3 | — |
| A19 | Offers | `/admin/offers` | `AdminOffersView.tsx` | 469 | Good | P3 | — |
| A20 | Banners | `/admin/banners` | `AdminCmsBannersView.tsx` | 531 | Good | P3 | Image preview at real customer size |
| A21 | Broadcasts | `/admin/broadcasts` | `AdminBroadcastsView.tsx` | 292 | Needs improvement | P3 | Targeting blocked by backend enum mismatch (known) |
| A22 | Reviews | `/admin/reviews` | `AdminReviewsView.tsx` | 251 | Good | P3 | — |
| A23 | Fee rules | `/admin/fee-rules` | `AdminFeeRulesView.tsx` | 341 | Good | P3 | — |
| A24 | Payouts | `/admin/payouts` | `AdminPayoutsView.tsx` | 2143 | Critical (maintainability) | P1 | Split by tab before any visual work |
| A25 | Tax policies | `/admin/tax-policies` | `AdminTaxPoliciesView.tsx` | 509 | Good | P3 | — |
| A26 | Udhari | `/admin/udhari` | `AdminUdhariView.tsx` | 261 | Not rated (skipped) | — | Out of scope |
| A27 | Support | `/admin/support` | `AdminSupportView.tsx` | 509 | Good | P2 | — |
| A28 | Roles | `/admin/roles` | `AdminRolesView.tsx` | 475 | Good | P2 | Keyboard check of the permission matrix |
| A29 | Settings | `/admin/settings` | `AdminSettingsView.tsx` | 284 | Good | P3 | — |
| A30 | Audit logs | `/admin/audit-logs` | `AdminAuditLogsView.tsx` | 398 | Good | P2 | Its list is one of the 13 that block the whole portal |

### Shared (1)

| # | Screen | Route | Component | Quality | Priority | Notes |
|---|---|---|---|---|---|---|
| S1 | Page not found | any unknown path (per portal) | `routing/NotFoundScreen.tsx` | Good (B) | P3 | Seen at `/admin/dashboard`; offers a link to the portal home |

States that are not screens:
- `AdminAccessGate` ("Admins only");
- the no-store partner state;
- the not-serviceable customer state.

---

## 4. Route inventory

| Portal | Path | Notes |
|---|---|---|
| Customer | `/` | Remembered tab (`grambazaar_vertical`) |
| Customer | `/t/:vertical` | ids lower-cased, `_` → `-` |
| Customer | `/t/:vertical/shop/:shopSlug` | A slug not in this location shows "not available here" |
| Customer | `/t/quick/c/:category`, `/t/quick/search?q=` | Quick store pages |
| Customer | `?item=:id` | Item sheet on any quick page |
| Customer | `/cart`, `/cart/:vertical`, `/checkout`, `/checkout/:vertical` | One cart per vertical |
| Customer | `/orders`, `/orders/:orderNumber` | |
| Customer | `/udhar` | Udhari, switched off |
| Customer | `/profile`, `/become-a-partner` | Profile is opened from every portal |
| Auth | `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-phone` | Back goes to `state.from` |
| Partner | `/partner` + `analytics`, `orders`, `runners`, `products`, `stock`, `udhari`, `safety`, `settings` | `/seller/…` redirects |
| Admin | `/admin` + the 29 segments in `ADMIN_SEGMENTS` (`routes.ts:27-58`) | Dashboard is `/admin`, not `/admin/dashboard`; `/admin/sellers` redirects to `/admin/partners` |
| Shared | anything else | `NotFoundScreen` |

Access rules (`access.ts`):
- guest and customer: shopping pages only;
- partner (an account with a store): `/partner/…` only;
- admin: `/admin/…` only;
- `SUPER_ADMIN`: every area.

A guest opening a partner or admin page signs in first.

---

## 5. Responsive classification

| Portal | Policy | Desktop | Tablet (768–1023) | Mobile (<768) | Desktop-only by design |
|---|---|---|---|---|---|
| Customer | Mobile-first | Same single column, centred; checkout could use two columns | Same as phone, wider grids | Primary target: 44 px targets, sheets, `CartBar`, `PayBar` | None |
| Partner | Hybrid | Sidebar + tables | Sidebar collapses to the header drawer | `PartnerPhoneBar` (Orders, Stock, Today, Open switch), cards with Call buttons | Analytics deep dive, bulk product edits, Safety exam authoring |
| Admin | Desktop-first | Sidebar + tables that fit 1280 with no sideways scroll | Header drawer, tables stay | Dashboard tiles, search and phone cards for lists (seen at 390 px) | Finance decisions (hidden on phones), masters CRUD, roles matrix, payouts |

Verified in the browser at 390 px: admin dashboard, partner orders and customer Food tab. At 1440 px: admin dashboard and orders, still loading. Other widths are not tested.

---

## 6. Findings by portal

Format for each finding: current state → problem → direction · component / file · priority · risk.

### Admin

- **F-A1 First load is blocked by 13 queries (Browser + Code)**
  - Current: `isInitialLoading = listStatuses.some(q => q.isPending)` (`AdminContext.tsx:447`). `App.tsx:929` renders `PortalPageSkeleton` instead of any admin screen until all 13 lists arrive.
  - Problem:
    - every admin page waits for the slowest list (orders, products, sellers, applications, customers, finance, masters, categories, engagement, coverage, fleet, audit logs, rbac);
    - in this test that took more than 10 s on every hard load, while a single direct `GET /api/admin/audit-logs` answered in 1.8 s;
    - a super admin on `/partner/orders` also gets the admin skeleton first.
  - Direction: each screen waits only for its own queries. Gate the frame on identity and rbac only, and let screens use their own `isPending` with matching skeletons.
  - Files: `contexts/AdminContext.tsx`, `App.tsx`. **P0**.
  - Risk: medium. Screens that read lists assume the data is loaded, so each needs a loading guard.
  - Not proven: the exact cause of the slowness (Neon cold start, sequential requests or a refetch). `audit-logs` was requested 3 times in one load.
- **F-A2 Generic skeleton shape (Browser)**
  - Current: the same KPI-plus-table skeleton shows for every screen, including partner orders, which then swaps to a second, different skeleton.
  - Problem: it causes layout jump and looks wrong on non-table screens.
  - Direction: a skeleton per screen type (list, form, dashboard) that matches the final layout.
  - Files: `components/feedback/Skeletons.tsx`, `App.tsx`. **P1**. Risk: low.
- **F-A3 Duplicate KYC tiles (Browser)**
  - Current: the dashboard shows "Partner KYC pending 3" and "KYC applications to review 1" side by side.
  - Problem: two numbers with near-identical names; the admin cannot tell which queue to open.
  - Direction: one tile with a clear definition, or rename both to say what differs (store documents vs new applications).
  - File: `AdminDashboardView.tsx`. **P1**. Risk: low (copy and data mapping).
- **F-A4 Huge screen files (Code)**
  - Current: Payouts 2143, Products 1138, Partners 1043, Orders 902, Dashboard 785 lines.
  - Problem: a redesign touches many concerns at once and review is hard.
  - Direction: split by tab or section first, with no visual change, then restyle.
  - **P1**. Risk: medium (pure refactor, must keep behaviour).
- **F-A5 Progress bars animate layout (Code)**
  - Current: `transition-all` on width (`AdminDashboardView.tsx:702`, `AdminAnalyticsView.tsx:226`).
  - Direction: `transform: scaleX()` with `transform-origin: left`, or no transition.
  - **P3**.

### Partner

- **F-P1 Live orders loads slowly in two stages (Browser)**
  - Current: the generic skeleton, then the order skeleton; orders were still loading 16 s after opening.
  - Problem: this is the partner's main phone task, and new orders have an acceptance countdown.
  - Direction: show the store header and tabs at once; skeleton only the list; consider an offline/slow banner.
  - Files: `SellerOrdersTerminal.tsx`, `App.tsx`. **P1**. Risk: low to medium.
- **F-P2 Status tabs cut off at 390 px (Browser)**
  - Current: the third tab reads "Ready / on the w…" at the edge.
  - Direction: horizontal scroll with an edge fade (`.scroll-shadow-x` already exists in `index.css`) or a shorter label ("Ready").
  - **P2**. Risk: low.
- **F-P3 Safety screen size (Code)**: 1380 lines. Split before redesign. **P2**.

### Customer

- **F-C1 Location gate dead end (Browser)**
  - Current: the Food tab at 390 px shows only "Choose your delivery location" and a button.
  - Problem: a first visit shows nothing of the product.
  - Direction: show sample categories and shops with a "set location to see what delivers to you" banner, or open the location sheet at once.
  - Files: `VerticalShopList.tsx`, `QuickCommerceView.tsx`. **P1**.
  - Risk: low (no data rules change; the API still needs a pincode for real lists).
- **F-C2 No bottom navigation (Code)**
  - Current: the header drawer (`CustomerDrawer`) and `CartBar` only.
  - Problem: Orders and Profile are two taps away and hidden on phones.
  - Direction: a 4-item bottom bar (Home, Search, Orders, Account), with `CartBar` stacked above it.
  - Files: new component plus `CustomerHome.tsx` and `CartBar.tsx`. **P1**.
  - Risk: medium (fixed-bar stacking, safe area).
- **F-C3 No filters or sort (Code)**
  - Current: `VerticalShopList` has text search only; the quick category has no sort.
  - Direction: a filter sheet using the existing `Sheet`.
  - **P2**. Risk: low. May need backend parameters; check before building.
- **F-C4 Search has no help states (Code)**: add recent searches and a no-result suggestion. **P2**.
- **F-C5 Checkout on desktop (Code)**: single column at 1440. A sticky summary on the right at ≥1024 would help. **P3**.

### Shared

- **F-S1 Safe areas do nothing (Code)**: `index.html:5` has no `viewport-fit=cover`, so the 8 `env(safe-area-inset-*)` uses (CartBar, PartnerPhoneBar, Sheet, Modal, Drawer, CustomerDrawer, PortalSidebarFrame, CartView) are 0. Add `viewport-fit=cover`. **P2**. Risk: low, but must be checked on an iPhone.
- **F-S2 No `theme-color` (Code)**: the status bar does not match the header in light or dark mode. **P3**.
- **F-S3 Toasts cut each other short (Code)**: `App.tsx:463` `showToast` starts a `setTimeout` without clearing the previous one, so a second toast is hidden by the first one's timer. Keep one timer ref and clear it. **P2**. Risk: low.
- **F-S4 Tap delay (Code)**: only 1 `touch-action` rule. Add `touch-action: manipulation` on buttons and links in the base layer. **P3**.
- **F-S5 Loading time (Browser)**: the local dev backend was slow on many requests during the test. Some slowness may be the environment; re-measure on the deployed Render + Neon build before tuning.

---

## 7. Shared design system recommendations

These are recommendations only. Per the brief, no `DESIGN.md`, `CUSTOMER_DESIGN.md`, `ADMIN_DESIGN.md` or `PARTNER_DESIGN.md` was written; the existing `DESIGN.md` stays as is.

| Part | Keep | Change |
|---|---|---|
| Colour | Semantic tokens, food/quick modes, dark mode | One status map for all portals (`BADGE_TONES` exists, so extend it to customer order states) |
| Typography | Current scale; 12 px minimum; Hindi pairing | Tabular numbers (`tabular-nums`) on all money, counts and countdowns |
| Spacing / radius / shadow | Token values | Document card radius per portal (customer softer, admin tighter) |
| Buttons, inputs | `Button`, `Input`, 16 px inputs on phones, 44 px targets | `:active` press state on Button (scale 0.97, 100–160 ms) |
| Cards | KPICard, product cards | One card shell with portal variants |
| Tables | `DataTable`, `MasterDataTable`, `Pagination inCard` | Move the remaining hand-written `<table>` screens (30 files have tables, 10 use DataTable) to DataTable |
| Modals, drawers, sheets | `Modal mobileSheet`, `Drawer`, `Sheet` with focus handling | Drag-to-dismiss on `Sheet` |
| Toasts | — | One toast component with a queue (fixes F-S3); Sonner is an option but adds a dependency |
| Skeletons | `Skeletons.tsx` | Per-layout skeletons (F-A2) |
| Empty / error states | `EmptyState`, admin error banner | One error block with retry for every query screen |
| Icons | lucide-react | Keep; one stroke width |

Suggested docs after approval: extend `DESIGN.md` (shared), plus short portal notes in `CUSTOMER_DESIGN.md`, `ADMIN_DESIGN.md` and `PARTNER_DESIGN.md`.

---

## 8. Taste visual direction

**Personality:** "the town's fastest shop counter". Warm, direct, trustworthy, local; not a glossy metro app.

- **Customer:** food mode (tangerine) and quick mode (taaza) stay as the two moods. Real product photos at a fixed square ratio; bold prices; Hindi as a second line, not a translation table.
- **Partner:** the same palette, quieter. Large status colour blocks for order state, so a busy shop owner reads the state from across the counter.
- **Admin:** neutral surfaces, colour only for status and alerts; dense but calm tables.
- **Avoid:** gradient hero banners, glass effects, decorative icons in every card header, emoji as UI.

The design-taste skill targets marketing sites; per `AGENTS.md` it is used here only for direction, not for the working screens.

---

## 9. Impeccable UX recommendations

Mode: **Operate** for all three portals. Precision and known patterns come first.

1. **Hierarchy:** one primary action per screen. Partner order cards show the server's `nextActions` and nothing louder.
2. **Feedback:** every write shows pending → done or an error in place (admin uses `optimisticWrite` / `adminWrite`; mirror the pattern in customer cart steppers).
3. **States:** loading per section, not per portal (F-A1); empty states with a next step; `serviceable: false` keeps the API's reason.
4. **Accessibility:** about 366 `aria-` attributes are present and there is a global focus-visible outline. Not tested: keyboard order in drawers, screen reader names in the roles matrix, colour contrast in dark mode.
5. **Copy:** merge or rename the duplicate KYC tiles; shorten tab labels that cut off at 390 px.
6. **Harden:** run `break-ui` worst-case data on the admin lists and partner order cards (long shop names, 1,000+ rows).

---

## 10. Emil motion audit

**What is good:**
- motion tokens exist;
- the reduced-motion block turns off keyframes and transitions;
- sheets and drawers use token curves;
- `motion` (the library) is limited to one celebration screen.

| Portal | Finding | Fix | Priority |
|---|---|---|---|
| All | `animate-slide-right` (0.22 s) and `animate-slide-up` (0.2 s) use plain `ease-out` (`index.css`) | Use `var(--tz-ease-out)` | P3 |
| All | 26 `transition-all` uses | Name the properties (`transition-colors`, `transition-transform`) | P2 |
| All | `animate-fade-in` used 43 times, some on whole pages | Keep it on overlays, drop it on page swaps and lists that update often | P3 |
| Customer | Quantity stepper change has no feedback beyond the number | Small number tick (translateY 4 px, 120 ms); no animation on repeat taps | P2 |
| Customer | `CartBar` appears without motion | Slide up 280 ms with the sheet curve, once per session | P3 |
| Customer | Item sheet: no drag-to-dismiss | `emil:gestures` (follow the finger, flick to close) | P3 |
| Customer | Order tracking: `duration-500` / `duration-700` (`GranularOrderStatusTracker`) | 200–280 ms | P2 |
| Admin | Progress bars animate width (`AdminDashboardView.tsx:702`, `AdminAnalyticsView.tsx:226`) | `scaleX` or none | P3 |
| Admin | Portal header pills `transition-all` (`App.tsx:733-787`) | `transition-colors` | P3 |
| Admin | Finance summary `duration-500` (`FinanceRevenueSummaryTab`) | 200 ms or none | P3 |
| Partner | New order arrival uses `orderArrive` keyframes | Keep; check it does not replay on every 15 s refresh (not tested) | P2 |
| Partner | Pause / Open switch | Instant state, a 120 ms colour change only | P3 |
| All | `hover:scale-105` ×1 | Tailwind 4 already gates `hover:` to hover devices; fine | — |

Do not animate: table row updates, refresh-driven list changes, keyboard navigation.

---

## 11. Performance recommendations

1. Per-screen loading for admin (F-A1). This is the biggest perceived-speed win.
2. Check why `/api/admin/audit-logs` was requested 3 times in one load.
3. Only load admin lists that the open screen needs, or prefetch them in the background after the first paint.
4. Measure on the deployed build (Vercel + Render) before deeper tuning. Local Neon `dev` may be cold.
5. Check whether `@google/genai` is unused and can be removed (a separate approved step).
6. Name transition properties (no `transition-all`) to avoid layout work during animation.

---

## 12. Risks

| Risk | Where | Mitigation |
|---|---|---|
| Breaking admin screens that assume all lists are loaded | F-A1 | One screen at a time, each with a loading guard; test every admin route |
| Regressions inside very large files | Payouts, Products, Partners, Safety | Split with no visual change first, then build, lint and click through |
| Fixed bottom bars overlapping (`CartBar` + new bottom nav + safe area) | Customer | Test at 360/390/430 and on a real phone |
| `viewport-fit=cover` pushes content under the notch | All portals | Check every fixed header and bar on an iPhone |
| Shared component change affects all portals | Button, Sheet, Modal, Skeletons | Check each portal after a shared change |
| Udhari screens | All | Not touched (owner rule) |

---

## 13. Roadmap (after approval)

| Phase | Scope | First items |
|---|---|---|
| 1 Shared foundation | Tokens doc, Button press state, toast queue, per-layout skeletons, `viewport-fit=cover`, `theme-color` | F-S1, F-S2, F-S3, F-A2 |
| 2 Customer | Bottom nav, location-first state, search help, filter sheet | F-C1, F-C2, F-C4, F-C3 |
| 3 Admin | Per-screen loading, KYC tile fix, split big files, DataTable everywhere | F-A1, F-A3, F-A4 |
| 4 Partner | Live orders loading, tab overflow, stock toggles on phone | F-P1, F-P2 |
| 5 Motion | Token curves, no `transition-all`, stepper feedback, sheet drag | Section 10 |
| 6 Responsive | Checkout two columns, tablet sidebar behaviour | F-C5 |
| 7 Performance and a11y | Request count, keyboard and contrast checks | Section 11, 9.4 |
| 8 QA | Run the four QA files and fill in Actual and Status | QA files |

---

## 14. Recommended first screen

**Admin first load (F-A1): the admin frame plus the Dashboard (`/admin`) and Orders (`/admin/orders`).**

Why first:
- it is the only P0;
- every one of the 30 admin screens (and the super admin's partner view) waits on it;
- the fix is mostly in two files (`AdminContext.tsx`, `App.tsx`) plus a loading guard per screen;
- it changes no visual direction, so it does not need the design foundation first.

If the owner prefers a visible customer win first, take **F-C1 + F-C2** (location-first home and bottom navigation) on the customer home.

---

## What was inspected, verified and not tested

- **Inspected (code):**
  - `package.json`, `index.html`, `vite` setup;
  - `routes.ts`, `access.ts`, the `App.tsx` screen map, the admin loading gate in `AdminContext.tsx`;
  - tokens and `index.css`;
  - the shared UI folders, layout parts, line counts of every screen file;
  - motion classes and safe-area, `touch-action` and toast code.
- **Verified (browser, emulated):**
  - customer Food tab at 390 px: location gate, no page overflow (scrollWidth 390);
  - admin dashboard at 390 px (after load) and its skeleton at 1440 px;
  - admin orders skeleton at 1440 px (more than 10 s);
  - partner live orders at 390 px (two-stage skeleton, tab cut off);
  - Not Found at `/admin/dashboard`;
  - one direct audit-logs request timed at 1.8 s.
- **Not tested:**
  - all other screens and widths;
  - real phones, keyboard and screen reader;
  - dark/light contrast;
  - reduced motion in the browser;
  - layout shift measurement;
  - cart and checkout flows;
  - partner order actions.

  Every QA row is marked Not Tested unless the row says otherwise.
