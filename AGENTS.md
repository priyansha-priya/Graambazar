# Tazgo frontend – agent guide

Tazgo is a local marketplace (food, quick commerce, apparel, furniture, …) that works in any
town or village. This repo is the React app; the API lives in the separate `backend` repo
(read `../backend/AGENTS.md` for the API, data rules and backend roadmap).

## Rules (always follow)
- Work one phase/step at a time: **plan first, wait for the owner's approval, then change, then
  report and stop.** Ask permission again before the next step.
- Commit or push only when the owner asks. Never work on `main`: create a branch per phase.
- Never commit or print secrets (`.env*`).
- The backend is the source of truth: never send or trust client-side prices, roles or ownership.
  Send ids and quantities; show what the API returns.
- If a screen needs a backend change, stop and describe it. Backend work happens in the backend
  repo, with its own approval.
- Before reporting a step as done, run `npm run lint` (`tsc --noEmit`) and `npm run build`, and
  check the screen in the browser.
- Windows machine, CRLF line endings: edit files with real file edits, not shell string-replace hacks.
- Node is installed with nvm-windows. If `node` / `npm` are not found in your shell, prepend the
  real folder: `C:\Users\nisha\AppData\Local\nvm\v24.13.0`.
- Udhari screens and `UdhariContext` are skipped: don't touch them.
- **Sellers are called "Partners" in everything users see** (titles, labels, messages, URLs:
  `/partner/…`, `/admin/partners`; old `/seller/…` and `/admin/sellers` links redirect). Code,
  file names, context names and the API keep "seller" (`/api/seller/…`, `SellerContext`, `SELLER`).
- WIP commits **on the feature branch** are allowed after each working chunk. Never commit on
  `main`, never push, merge or rewrite history unless asked.

## Setup
- Customer UI: follow `DESIGN.md` (tokens, 44 px targets, motion, shared parts) and `PRODUCT.md`
  (who it is for). Reuse `BackLink`, `Sheet`, `Modal mobileSheet`, `CartBar` and `PayBar`.
- Icons: the Tazgo two-colour set first (`<Tz.Cart className="h-5 w-5" />` from
  `src/components/ui/TzIcon.tsx`; line = text colour, saffron accent; 16 px minimum). Lucide only
  where the set has no icon, and for chevrons / close / small controls. `tzIconShapes.tsx` is generated.
- Loading: the animated `FullScreenLoader` (`src/components/feedback/TazgoLoader.tsx`) is only for app-wide
  blocking waits (first code load, sign-in check in `App.tsx`). Screens and sections keep their skeletons
  (`Skeletons.tsx`); never show both for the same wait.
- React + Vite 8 + Tailwind 4. `npm run dev` serves on port 3000. Vite proxies `/api` to the
  backend at `http://localhost:4000` (override with `API_PROXY_TARGET`), so the browser sees one
  origin and the Better Auth session cookie works. Open `http://localhost:3000`, not `0.0.0.0`.
- Start the backend first (`npm run dev` in `../backend`, Neon `dev` branch).
- Auth: Better Auth react client (`src/lib/authClient.ts`, `src/contexts/AuthContext.tsx`),
  `LoginScreen`, `SignUpScreen`, `VerifyPhoneScreen`, `PhoneOtpForm`, `GoogleSignInButton`.
- Server data lives in TanStack Query (`src/lib/queryClient.ts`): every key in `src/lib/queryKeys.ts`,
  fetches through `apiGet` / `apiSend` (`src/lib/api.ts`, throwing `ApiError` with the status). Hooks:
  `useCustomerOrders`, `useStoreProducts`, and the admin ones in `src/features/admin/queries/`
  (`useAdminOrders`, `useAdminProducts`, `useAdminSellers`, `useAdminApplications`,
  `useAdminCustomers`, `useAdminFinance`, `useCatalogMasters`, `useEngagement`,
  `useAdminCoverage`, `useAdminFleet`, `useAdminAuditLogs`, `useAdminSummary`). Admin writes go through
  `optimisticWrite` (show at once, undo on a refusal) or `adminWrite` (server first) and update the
  cache; the server writes the audit log, so never add a browser audit call. New server data gets a
  key and a hook, not context state.
- Client state lives in contexts under `src/contexts/` (Auth, Cart, Location, Order (demo), Seller,
  SellerOrders, Safety, Theme, Udhari). `AdminContext` keeps only the admin's identity and
  permissions (users and the role matrix), badge counts, `isInitialLoading` and the error banner
  (`lastApiError`, `reportApiError`).
- `authUser` (memoized) changes only when the signed-in user's fields do, and `getAuthHeaders` only when
  the account or its phone verification does, so loaders may depend on them. Call protected routes only
  when signed in, `/api/admin/*` only for an admin role in `dbProfile`, and store routes only for the
  store followed from `my-stores`, or the console fills with 401s / 403s. `UdhariContext` stops calling
  the API after a 503 `UDHARI_NOT_AVAILABLE` until the page is reloaded.

## Backend APIs to use
- Home section tabs: `GET /api/catalog/verticals?pincode=&lat=&lng=` (names, Hindi names and lucide
  icon names come from the database; `kind: QUICK | STORES`; per-location `shopCount`,
  `serviceable`, `reason`). Shops of a tab: `GET /api/catalog/sellers?pincode=&deliverable=true&vertical=<id>`.
  Code: `src/features/verticals/`. Each vertical will get its own cart and checkout.
- Quick commerce: `GET /api/quick/home`, `/api/quick/categories/:slug`, `/api/quick/search?q=`,
  `/api/quick/items/:id`. All take `?pincode=&lat=&lng=` (+ optional `&state=&city=`). A reply of
  `serviceable: false` with a `reason` means no store serves the address: show that message, not an error.
- Quick checkout: `POST /api/checkout/quote`. Order items use the `productId` from the item cards.
- Shop menus and carts (Food, Apparel, …): `GET /api/catalog/sellers/:sellerCode/menu?vertical=<id>`,
  `POST /api/checkout/shop-quote` (lines by `index`, `problems`, fees, `minOrderShortfallPaise`,
  `addForFreeDeliveryPaise`, `canPlaceOrder`), then `POST /api/orders` with the same items.
- **Carts:** one cart per vertical, all through one engine. `CartContext` (`carts[verticalId]`,
  `addToCart` with a replace-cart prompt, `setQuantity`, `clearCart`, …), `features/cart/cartApi.ts`
  (`requestCartQuote` picks the quick or shop quote and returns one `CartQuote` shape;
  `placeCartOrder`), `useCartQuote`, and the shared `CartView` / `CheckoutView` (each tab's header has the Cart button), all given
  the active tab's `verticalId`. A new vertical needs no cart code. Payment is COD only; online is
  shown as "coming soon".
- **Admin dashboard:** `AdminViewGate` holds it only for `GET /api/admin/summary` (`adminSummaryQuery` /
  `useAdminSummary`, prefetched by `AdminContext` alongside the roles; admin writes invalidate it). Header, Needs
  attention, the key tiles, revenue card and section overview read only the summary; search, trends, recent orders,
  rankings, area sales, activity and the drawers are `DashboardDetails`, behind `AdminListsGate` with
  `DASHBOARD_DETAIL_LISTS` and a skeleton. Never put a full list back in front of the figures.
- **Admin:** the admin query hooks load only for an admin role (`refreshAdminData` reloads every
  admin and catalog query). Orders: `useAdminOrders` (`adminOrders`, `adminCancelOrder` /
  `recordOrderReturn` / `processOrderRefund` → `POST /api/admin/orders/:orderNumber/cancel|return|refund`,
  each reloads from the server). Coverage: `useAdminCoverage` (`sellerCoverage`, `serviceAreas`,
  `updateSellerCoverage`, `checkPincodeCoverage`). Admin screens never use the demo `OrderContext`.
- **Customer orders:** `GET /api/orders` (session cookie) through `useCustomerOrders`
  (`orders`, `activeOrders`, `pastOrders`, `refresh`, `findOrder`, `cancelOrder` →
  `PATCH /api/orders/:orderNumber/status`). Each order has `progress` (steps with labels and
  states from the server) and `canCancel`; never hard-code order steps or cancel rules. The demo
  `OrderContext` is still used by the other seller screens and the admin screens.
- **Seller orders:** `SellerOrdersContext` (`stores` from `GET /api/seller/my-stores`, the chosen
  `store`, its `orders`, `act(orderNumber, status, reason)`, `newOrderCount`,
  `setPaused(paused)` → `PATCH /api/seller/:sellerCode/pause`). Show only the
  server's `nextActions` as buttons; never hard-code seller transitions. `SellerContext` follows the
  chosen store (`followStore`) and holds no demo store: `currentSeller` is that store or `null`
  (loading, signed out, no store), and `allSellers` is just it. Screens wait for `store` and for
  `currentSeller.id === store.id` before reading store data. `activeSeller` is kept only for Udhari
  (never a demo store; a blank record with an empty id when there is none): new code uses
  `currentSeller` or `useSellerOrders().store`.
- **Profile & settings** (`src/features/profile/`, opened from the account menu in every portal):
  `GET /api/profile` (`profile` + `features.emailChange` / `features.avatarUpload`), name through
  `authClient.updateUser`, email through `authClient.changeEmail` (link to the new address, back to
  `/?profile=email-changed`), mobile through `PhoneOtpForm` (`updatePhoneNumber`), password through
  `authClient.changePassword` or `POST /api/profile/password` when there is none, photo through
  `PUT|DELETE /api/profile/avatar` (shrunk in the browser first). After a change call `reloadAccount()`.
  `PhoneOtpForm purpose="signIn"` (login screen) signs in as the number's account even when someone
  is signed in (switch account); elsewhere it adds the number to the signed-in account.
  Sign-in also takes mobile + password. Forgot Password works by mobile OTP or by email link
  (`authClient.requestPasswordReset`, back to `/?auth=reset-password&token=`, which opens
  `ResetPasswordScreen`; `authClient.resetPassword`).
- **Phone OTP switch:** there is no SMS provider yet. `AuthContext` reads `GET /api/auth/features`
  (`{ phoneOtp }`) into `phoneOtpEnabled` / `authFeaturesLoaded`; `/api/profile` has
  `features.phoneOtp` and `profile.phoneNumberVerified`. While it is off: Login offers Google and
  email only; Sign-up still asks for the mobile number and saves it without a code
  (`savePhoneNumber` → `PUT /api/profile/phone`); Forgot Password is email only; Profile saves a
  mobile number without OTP; `/verify-phone` redirects to Profile (or Login); "Add mobile number"
  prompts (pickup checkout, Become a partner, `PHONE_REQUIRED`) open Profile. With
  `PHONE_OTP_ENABLED=1` on the backend the OTP screens below come back unchanged.
- **Partner self-registration** (`src/features/partnerSignup/`, page `/become-a-partner`, opened
  from the customer drawer and the partner portal's no-store screens):
  `GET /api/seller-applications/mine` (`application | null` with `progress` steps / `nextStep` /
  `percent`, plus the `verticals` to choose from) and `POST /api/seller-applications`
  `{ businessName, verticalId, pincode, ownerName? }` (400 `{ error, field, code }`, 403
  `PHONE_VERIFICATION_REQUIRED`, 409 `APPLICATION_EXISTS` / `ALREADY_SELLER`). The phone and name come
  from the login; `ownerName` only when the account name is empty or a phone number. `/mine` also has
  `features { documentUpload, bankDetails }` (false = "not available yet" instead of that form) and the
  application `editable`, `shop`, `licences` (PAN / Aadhaar masked), `bank` (last 4 only), `documents`,
  `requiredDocuments` (which documents and numbers to ask for: never hard-code per section) and
  `sellerSlug` once approved. Steps (`PartnerChecklist` + `steps/`, forms only while `editable`):
  `PATCH …/mine/shop`, `…/mine/licences` (Aadhaar: last 4 digits only), `…/mine/bank` (number typed
  twice, sent once), `PUT|DELETE …/mine/documents/:docCode` (raw file body, JPEG / PNG / WebP / PDF ≤ 5 MB
  checked in the browser first), `POST …/mine/submit` (400 `INCOMPLETE` + `missing` steps). Every save
  returns the whole `application`; 409 `NOT_EDITABLE` reloads it read-only. `APPROVED` shows "store
  starts paused" + Open partner portal and calls `reloadStores` (`SellerOrdersContext`).
  Admin: drafts (`status: DRAFT`) show the checklist and team notes (`PATCH /api/admin/applications/:id/assist-notes`
  `{ notes }`) and can only be rejected (409 `DRAFT_NOT_SUBMITTED` otherwise); bank, address, city and
  state can be absent on a draft. Approve only for `PENDING_REVIEW`, no decisions once `APPROVED`;
  `reviewApplication` / `toggleApplicationDocVerified` are server-first and show the server's `error`
  (409 codes); approve returns `createdSeller` (store opens paused). Documents open through
  `getApplicationDocumentLink` (`GET /api/admin/applications/:id/documents/:docCode/link`, a 5-minute
  link fetched per view, never stored; `hasFile` false = demo row without a file).
  **Starting again after a rejection:** the start form is filled from the rejected application and the
  server copies its details and the documents not rejected (`previousApplicationId` on the admin side;
  documents carry `rejectionReason`). Admins reject one document with `rejectApplicationDoc`
  (`PATCH /api/admin/applications/:id/docs/:docCode/reject` `{ reason }`, from the document preview).
  Sending for review shows `PartnerSubmittedCelebration`, then goes home with a toast. The partner entry
  is only in the customer drawer (not the account menu); its label follows the registration
  (`usePartnerRegistration` + `partnerMenuEntry`).
- **Push notifications** (Firebase Cloud Messaging, only for push; login stays Better Auth):
  `src/lib/push.ts` (Firebase SDK loaded lazily), `public/firebase-messaging-sw.js` (keep its SDK version
  equal to the `firebase` package), `src/features/push/` (`usePush`, `PushPromptCard`). Off until the five
  public `VITE_FIREBASE_*` values are set and `GET /api/push/config` says `enabled`. Permission is asked only
  on a tap: the card on an active order's tracking page and on the Partner's Live Orders (owners only),
  and the Notifications row in Profile (hidden while off; iPhone needs Add to Home Screen, so there is a
  `manifest.webmanifest`). Sign-in re-registers an allowed browser (`syncPushToken`), sign-out removes it
  first. A push while Tazgo is open is a toast with View and refreshes the seller / customer order queries.
  Profile → Notifications has a per-device language (English / हिंदी, `tazgo.pushLanguage`, default from the
  browser language) sent with the token. The customer order page lists `refunds` (in progress / done / not done).
- Public catalog and orders: `src/routes/publicCatalogRoutes.ts` and `orderRoutes.ts` in the backend.
- Village endpoints were removed from the backend. Locations are now address + pincode + optional lat/lng.

## Roadmap
- [x] Better Auth login / sign-up / phone verification against the standalone backend
- [x] **Location**: replace `VillageContext` and the village endpoints with an address / pincode /
      current-location picker (saved per user), used by the storefront, checkout and orders
- [x] **Home section tabs**: vertical tabs from the API, Quick tab = quick storefront, other tabs =
      real shop lists for the location
- [x] **Per-vertical shop menus, carts and checkout**: shop menu with size / add-on picker, one cart
      per vertical (Quick included) priced by the server quotes, COD checkout (online payment
      "coming soon"). Never build customer menus from
      `/api/catalog/inventory/:sellerCode` or `/api/catalog/products`
- [x] **Quick commerce storefront UI**: home (store + ETA banner, departments, rails), category
      list, search, item page with pack sizes, a not-serviceable state, "Only N left" and the
      max-per-order limit; cart quantity steppers on cards and pack sizes, stock states, and
      search/category navigation
- [x] **Cart + checkout**: one store per order, fees from the checkout quote (delivery, handling,
      small-cart, "add ₹X for free delivery"), real `productId`s instead of the demo product ids
- [x] **Order tracking**: My Orders and tracking from `/api/orders` with the server's `progress` /
      `canCancel`, cancel with reason, acceptance countdown, 20 s refresh while active, checkout
      opens the new order
- [x] **Seller orders**: Live Orders Queue
      on `GET /api/seller/my-stores` + `/api/seller/:sellerCode/orders` (`SellerOrdersContext`,
      refresh every 60 s with push on, 15 s without, and on tab focus; a push for a Partner page
      refreshes at once), buttons from `nextActions`, reason prompt for reject / cancel. The header
      bell (`SellerOrderBell`) lists the same store's new orders with the server's accept action;
      the demo notifications are no longer shown
- [x] **Order buzzer** (`features/seller/orderBuzzer.ts`, `OrderAlertBanner`): an order that arrives
      while the portal is open rings every 3 s (sound, phone vibration, count in the tab title) until
      it is accepted / rejected (stops at the tap) or muted; "Tap to turn on order sound" while the
      browser blocks audio; the switch is saved per device (`tazgo.orderBuzzer`) with a Test button.
      Ring logic is unit-tested (`npm test`, Node's runner, `tests/*.test.mjs`)
- [x] **Seller real store**: dashboard (store header, pause / resume, figures from real orders,
      runners), sidebar store card and pause, and the seller account menu use the signed-in user's
      real store (`my-stores`); signed-out and no-store states. Every seller screen follows the one
      store choice (Analytics and Safety switchers list the real stores, shown with 2+; the safety
      track comes from the store's vertical); signing out drops it. Store Analytics uses only
      `GET /api/seller/:sellerCode/analytics` (zeros and "No orders" when there are none, no demo
      figures). Store Settings loads and saves `GET|PATCH /api/seller/:sellerCode/profile` (name, phone,
      opening hours from two time pickers as "HH:MM AM - HH:MM PM", delivery distance, minimum order,
      delivery and packaging fees in whole paise; FSSAI badge from `fssaiVerified`; no UPI, COD only).
      Dispatch lists the store's DELIVERY orders from `SellerOrdersContext` ("Ready to send" =
      `ready_for_delivery`, "Out for delivery"), assigns a runner with `POST …/orders/:orderNumber/assign-runner`
      and shows only `nextActions`. Training lessons are static content; checklist submissions,
      exam scoring, certification and Safety profiles use the real API records. No demo store is
      left: `SellerContext` starts empty, Safety & Quality has the loading / "No store yet" guard, the
      Safety track comes from the store's section (then the server profile, then grocery), the admin
      sidebar Safety badge counts the server's safety profiles, and the All Sections menu counts the
      real store's pending orders ("Set up your store" without one)
- [x] **Seller stock & menu**: Menu &
      Products and Inventory & Stock on `/api/seller/:sellerCode/products` (+ `catalog-listings` for
      quick stores) via `useStoreProducts`; edit price / MRP / stock / prep time / max per order,
      availability switch, add product (pending review), add from catalog. Sizes and add-ons are not
      editable here yet; "Product Masters" was removed from the seller portal
- [x] **Admin core** (Phase A of the admin screens): admin calls use the session cookie; Orders,
      Dashboard, Seller 360, Customer 360 and Payouts read `GET /api/admin/orders` (admins only
      cancel / return / refund; order progress stays with the seller); Seller Coverage replaces
      Villages & Routes; sellers, KYC applications, products, categories, delivery fleet, audit
      log and roles on the new shapes; admin identity comes from the signed-in user (no demo
      personas)
- [x] **Admin access gate**: the admin portal shows "Admins only" (`AdminAccessGate`) to anyone who
      is not an active admin: no sidebar, header tools or admin screens; signed-out, non-admin and
      suspended wording; the account menu keeps a non-admin's own name with no admin role
- [ ] **Admin Phase B**: B1 is done (orders read return / refund info and `refundedPaise`; fee
      rules, offers, tax slabs, cancellation rules, payouts and refunds save server-first with the
      server's ids and audit; finance screens say city, offers target a pincode). B2: masters,
      banners, broadcasts, customers, support and reviews now use the adopted server shapes, and
      admin location labels use city / pincode wording. Safety remains pending the server-authoritative
      grading work. Broadcasts: "Send now" on App push / All channels sends a real push (FCM) to all
      customers, all Partners, or customers / Partners in a pincode (AREA_* + `targetPincode`), after
      a confirm; reach / delivered counts reload a few seconds later. Scheduled broadcasts are saved
      only (no scheduler yet) and WhatsApp / SMS have no provider yet.
- [x] **Profile & settings**: account menu item and page (photo, name, mobile, email, password), no
      role label for guests, mobile + password sign-in, forgot password by mobile OTP or email link
- [x] **URL routing**: `react-router-dom` (`BrowserRouter` in `main.tsx`); every portal,
      customer screen, account screen and Profile has a path (`src/routing/routes.ts`: `/`, `/cart`,
      `/checkout`, `/orders`, `/orders/:orderNumber`, `/login`, `/signup`, `/forgot-password`,
      `/reset-password`, `/verify-phone`, `/profile`, `/partner/…`, `/admin/…`), unknown paths show
      Page not found. `App.tsx` derives the screen from the URL and its old setters navigate.
      Account screens and Profile go back to the page that opened them (`state.from`, history back);
      reset / email-change links use `/reset-password` and `/profile?email=changed` (old query links
      are rewritten in `main.tsx`). Inside the home: `/t/:vertical` (tab; ids lower-cased, `_` → `-`),
      `/t/:vertical/shop/:shopSlug` (menu; a slug not in this location's list shows "not available here"),
      quick store `/t/quick/c/:category`, `/t/quick/search?q=` and `?item=:id` for the item sheet;
      `/cart/:vertical`, `/checkout/:vertical`. `/` shows the remembered tab (`grambazaar_vertical`).
      Inner pages opened in-app pass `state.from` so their Back is a history back
- [x] **Partner self-registration, phase 1**: `/become-a-partner` (shop name, what you sell, pincode;
      owner name only when the account has none), then the setup checklist with "Coming soon" steps;
      signed-out, verify-mobile, already-a-partner and rejected ("Start again") states; entry points in
      the account menu, customer drawer and no-store screens; admin Draft filter / badge, checklist,
      team notes, reject-only for drafts
- [x] **Partner self-registration, phases 2 and 3**: checklist step forms (shop address with current
      location, licences and ID numbers, documents upload / replace / remove, bank), send for review,
      under review / changes requested / approved ("store starts paused", Open partner portal) screens;
      admin: real document preview by signed link, Approve only in review, server-first review and
      document check with the server's 409 messages, `createdSeller` added to the partners list
- [x] **Phone OTP switched off** (no SMS provider yet, `GET /api/auth/features`): email / Google
      sign-in only, mobile number saved without a code at sign-up and in Profile, no verify-mobile
      prompts; everything returns when the backend sets `PHONE_OTP_ENABLED=1`
- [x] **One area per account** (`src/routing/access.ts`, the area check in `App.tsx`): guests and
      customers see only shopping pages, partners (an account with a store) only `/partner/…`, admins
      only `/admin/…` (menus by permission); only a `SUPER_ADMIN` opens every area, through the
      Customer / Partner / Admin View switch at the bottom of each side menu (no header switcher).
      A page outside the account's area goes to its home; a guest opening a partner or admin page
      signs in first. After sign-in: back to the page it was opened from when that is in the
      account's area, else its home (Google sign-in keeps it in sessionStorage `tazgo_landing`).
      `authLoading` and `storesLoading` stay true until the new account's profile and stores arrive.
      A partner who wants to shop uses a separate customer account (different email and mobile)
- [x] **Customer UI refresh** (refinement, same tokens and API; rules in `DESIGN.md`): portal `Sheet`
      and `Modal mobileSheet` with focus handling, 44 px targets, motion tokens and reduced motion;
      browse (two-up tabs, quick category grid and rails, square product cards, sticky menu chips,
      `CartBar`); cart and checkout (`PayBar` with the server total, free-delivery progress, address
      picker as a bottom sheet); My Orders, tracking (server status band, current step) and the
      customer drawer (server labels, 12 px minimum text); worst-case long names hold at 360 px
- [x] **Partner and admin UI refresh** (refinement, same tokens; plan `../plans/partner-admin-ui-refresh.md`):
      laptop-first portals with a short list of designed phone tasks; `PageHeader`, `Drawer` footers,
      Pagination `inCard`, one status colour map (`BADGE_TONES`); every admin and partner table fits
      1280 with no sideways scroll; phone cards with Call buttons; 12 px minimum text, 40 px rows (44 px on
      touch); finance decisions hidden on phones; admin Hide / Show of a product sets `isActive`;
      support "Close case" sets `CLOSED`. Login, sign-up and password screens: slim brand bar on phones,
      Sign in above the fold at 360 x 640, no dev screen switcher
- [x] **Customer filters, search help, wide checkout**: shop lists get a Sort & filter sheet (nearest,
      top rated, lowest minimum order; taking orders, rated 4+, pickup; removable chips; in the
      browser only), search shows the last 5 searches per account (localStorage, guests share one
      key) and section tiles when nothing matches, checkout has two columns from 1024 px with the
      bill sticky; one toast timer, `theme-color` per scheme, `touch-action` on links
- [x] **Push notifications (FCM)**: service worker, manifest and icons, turn-on cards (order tracking,
      Partner Live Orders), Profile switch, foreground toasts with View, token sync on sign-in / removal on
      sign-out
- [x] **Customer receipt** (backend `GET /api/orders/:orderNumber/receipt`, PDF): `features/orders/receiptDownload.ts`
      (`receiptReady` = status `completed`, `downloadReceipt` saves `TZR-<order>.pdf`, readable errors for
      409 / 401 / 429). "Download receipt" on the order page (plus "Add an email in Profile…" when the
      account has no email), a "Receipt" link on delivered rows in My orders (the card is a stretched
      button, so the link is not nested in it) and "Download receipt" next to Print in the admin order
      drawer. The backend also emails it once on delivery when the account has an email
- [x] **Brand assets v1.1**: files in `public/assets/brand/` (paths in `src/config/brandAssets.ts`, always
      starting with `/`). `components/ui/BrandLogo.tsx`: `<BrandLogo />` wordmark (indigo in light, white in
      dark; `tone="onDark"` for photo panels), `variant="mark"` app-icon tile, `BrandGlyph.*` section icons
      via CSS mask (take the text colour). App icons swapped at the same `/icons/` paths, manifest "any" (not
      maskable). Push badge and receipt PDF unchanged. Audit: `../plans/brand-assets-audit.md`.
- [x] **Brand assets v1.2**: separate manifest `maskable` entry (`tazgo-app-icon-maskable-512.png`); push
      `badge` in `firebase-messaging-sw.js` is `push-badge/tazgo-push-badge-android-96.png` (old
      `/icons/badge-96.png` kept on disk); `og:image`/`twitter:image` in `index.html` use the full
      `https://tazgo.vercel.app/...` URL (share apps ignore relative ones; change it if the domain changes);
      `BrandGlyph.Storefront` is the section fallback. Saffron outlined wordmark and large tagline lockups
      are in `brandAssets.ts` only (not on a screen yet).
- [x] **Shop product photos** (backend `product_images`, up to 5 per product, first = cover): Partner
      edit / add dialogs show `seller/catalog/ProductPhotos.tsx` (add, remove, make cover; saves at once and
      stays live on approved products). Upload with `components/ui/FileUpload.tsx` (common picker: shrink,
      progress bar, Cancel, Retry; `lib/uploadWithProgress.ts` uses XHR for progress) after
      `lib/shrinkImage.ts` (1200 px WebP, JPEG fallback). APIs: `GET|POST /api/seller/:code/products/:id/images`
      (raw image body, 2 MB), `PATCH .../images/order` `{ imageIds }`, `DELETE .../images/:imageId`; admin
      `DELETE /api/admin/products/:id/images/:imageId`. Product lists carry `images[]` with `uploadedBy`
      `{ name, role: PARTNER|ADMIN }`; admins see it in `admin/components/AdminProductPhotos.tsx` (moderation
      modal and edit drawer). Customers get the shop photos, else the catalog photos (`imageUrls` /
      `imageUrl` are already resolved by the server); the quick item sheet swipes them (`ui/PhotoGallery.tsx`)
- [x] **Admin dashboard summary** (plan `../plans/admin-dashboard-summary.md`): the dashboard waits for one summary
      request instead of 10 full lists; figures on screen in ~4.5 s instead of ~8.3 s locally (the rest of the wait is
      the app start and the roles request); the row-based parts fill in below
- [x] **Privacy Policy and Terms & Conditions** (`src/features/legal/`): public `/privacy-policy` and
      `/terms-and-conditions` for every account (rendered before the sign-in check), contents list, section anchors,
      page title / description; links in the home footer, customer drawer, sign-in footer and sign-up checkbox (new tab).
      Business and grievance details come from `GET /api/legal/info` (`legalInfoQuery` in `legalInfo.ts`), edited in
      Admin → Settings → Legal & grievance details (saved with `updatePlatformSettings`, which refreshes the pages);
      an empty detail shows its marked placeholder. "Last updated" = the later of `LEGAL_TEXT_UPDATED` and the server's
      `legalUpdatedAt`. Keep the text true to the product: update it and `LEGAL_TEXT_UPDATED` when data use or integrations change
- [ ] Udhari screens — **skipped until the owner decides**

## Backend shape changes to adopt

- **Security fixes (backend Phase 0):** `DELETE /api/admin/audit-logs` was removed (404): drop the "Clear audit
  logs" button (`AdminAuditLogsView.tsx`, `clearAuditLogs` in `useAdminOps.ts`). A customer an admin blocked
  gets 403 `{ error, code: 'ACCOUNT_BLOCKED' }` from `POST /api/orders` and address writes: show the `error`
  text at checkout and in the address form.
- **Admin permissions (backend Phase 1a):** every `/api/admin/*` call now also needs the role's permission from
  the matrix (403 `{ error, code: 'PERMISSION_REQUIRED' }`; Super Admin always passes). `refreshAdminData` still
  loads every admin query for any admin role, so an Ops / Finance / Support admin will see 403s for lists their
  role lacks: load each admin query only when `hasPermission(module, 'view')` allows it, and treat
  `PERMISSION_REQUIRED` as "no access" rather than an error banner. Also gate the Safety & Quality inspection
  / retraining / suspension buttons (`AdminSafetyQualityView`) on `hasPermission('SAFETY_QUALITY', 'manage')`.
- **Rate limits (backend Phase 1b):** search, quick search, checkout quotes and placing an order can answer 429
  `{ code: 'RATE_LIMITED' }`. Show a calm "Too many tries, please wait a minute" message (no retry loop).
- **Errors + request ids (backend Phase 1c):** every response has an `X-Request-Id` header, and a 500 now answers
  `{ error, code: 'INTERNAL_ERROR', requestId }`. Show the first 8 characters of the id in error toasts ("Ref: 1a2b3c4d")
  so a user's report can be matched to the server log. Broken request bodies now get JSON 400 `INVALID_JSON`.
- **Finished orders (backend Phase 3.1):** `completed`, `cancelled`, `rejected`, `delivery_failed`, `returned`,
  `refunded` never change again (409). In `AdminOrdersView.tsx` / `AdminOrderDetailDrawer.tsx`: offer Cancel only
  on unfinished orders, and Return / Refund only on `completed` orders (a return on anything else is 409
  `RETURN_ORDER_NOT_COMPLETED`). `POST /api/admin/orders/:orderNumber/return` now answers the order's real status
  (stays `completed`, was `returned`); a full refund leaves `status: completed` with `paymentStatus: refunded`, so
  show "Refunded" from `paymentStatus` / `refundInfo`. The admin cancel modal (`AdminOrderActionModals.tsx`) should
  require a reason of 3+ characters (the server answers 400 below that). `useCustomerOrders.ts` should send
  `actorRole: 'CUSTOMER'` when cancelling, so an admin cancelling their own order is recorded as the customer.
- **Order expiry (backend Phase 3.2):** when `ORDER_EXPIRY_ENABLED` is on, an order the shop does not accept by
  `acceptDeadlineAt` is cancelled with `cancellation.cancelledBy: 'SYSTEM'` (add it to `CancelledByActor`). Show the
  customer "The shop didn't respond in time, so your order was cancelled" and the Partner "Missed: not accepted in
  time". The deadline now follows Admin → Settings "auto-cancel unaccepted orders after N minutes".
- **No duplicate orders (backend Phase 3.3):** checkout should send `Idempotency-Key: crypto.randomUUID()` on
  `POST /api/orders`, made once when the customer taps Place order and reused on any retry of that attempt (network
  error, timeout, double tap) with the exact same body (do not re-read GPS on retry); make a new key only after the
  customer changes the cart or address. A replay returns the order as it is now: read `order.status`. A replay returns
  201 with the same order (`Idempotent-Replayed: true`). Handle 409 `IN_PROGRESS` ("Still placing your order…",
  retry after a moment with the same key) and 409 `IDEMPOTENCY_KEY_REUSED` (should not happen; make a new key).
- **Order reads (backend Phase 3.4):** `GET /api/orders/:orderNumber` returns one order (customer or admin), so the
  tracking page can load just its order instead of the whole list. The customer, Partner and admin order lists can
  page: `?limit=20`, then `&before=<nextCursor>` until `nextCursor` is null (TanStack `useInfiniteQuery`). Without
  `limit` the lists are unchanged, so nothing breaks until a screen switches.

- **Admin write fixes (backend):** `POST/PATCH /api/admin/offers` accept `maxDiscountPaise: null` to clear
  the cap (send `null`, not `undefined`, when the field is emptied: `AdminOffersView.tsx` handleSave).
  Finance creates and updates now return 409 for duplicate coupon / cancellation rule codes and 400 with
  a readable `error` for invalid values or an unknown vertical (was 500 "Unable to …"). Masters writes
  are audited on the server, like every admin write.
- **Reverse geocoding (adopted):** `GET /api/location/reverse?lat=&lng=` returns `{ location: { pincode, city,
  state, area, latitude, longitude } }` (400 outside India, 404 no pincode, 429 too many, 502/503 unavailable;
  `error` is a message to show). Used by `lookupPlace` / `locateMe` in `src/contexts/LocationContext.tsx`: the
  picker's "Use my current location" and the address form fill empty pincode / city / state.

- **Adopted:** `GET /api/catalog/masters` returns `packagingMasters: []`; the admin packaging master is retired. `variantMasters` represents `catalog_items` (UUID `id`, schema `categoryId`/`unitId`, `family_key` in `productId`, shared catalog MRP), with per-store selling price and stock read from store products. Consumers: `src/features/admin/queries/useCatalogMasters.ts` and `src/features/admin/masters/ProductVariantSizeMasterView.tsx`.
- **Adopted (shared catalog):** `GET /api/seller/:code/catalog-suggest?q=&vertical=` feeds `CatalogNameField` in Add product (items with `alreadyListed` show "In your menu" and can't be picked); create sends `catalogItemId`. Admin approve sends `catalogAction` + `catalogItemId` (`CatalogChoice`, matches from `GET /api/admin/products/:id/catalog-matches`). `GET|POST /api/admin/catalog-groups` drives `PartnerProductGroups` on the catalog master page. `POST /api/admin/products/:id/add-to-catalog` drives the "Add to catalog" row button (approved, unlinked products; `canApprove`) in Admin → Products, behind a `ConfirmDialog`; not optimistic, the dialog shows the server's 409 message.

- **Adopted (vertical display order, backend `feat/vertical-order`):** admin vertical records carry `sortOrder`
  and every vertical list arrives in the admin's order. Admin → Verticals has "Order customers see"
  (`admin/components/VerticalOrderCard.tsx`: up / down, Save order → `reorderVerticals` in `useCatalogMasters`,
  server first, `PUT /api/admin/masters/verticals/order` `{ ids }`). Home tabs and partner signup need no change:
  they show the API's order (never re-sort them in the browser).

### Phase 6 backend shape changes to adopt

- **Adopted for engagement:** `GET /api/admin/customers` keeps `villageId` / `villageName` but returns pincode / city; banners and broadcasts keep `targetVillage` but return pincode, city, or state. Engagement record UUIDs and server-confirmed writes are consumed by `useAdminCustomers` / `useEngagement` and the customer, banner, broadcast, support and review views. Broadcast audiences are ALL_CUSTOMERS / ALL_SELLERS / AREA_CUSTOMERS / AREA_SELLERS; an AREA_* audience sends `targetPincode` (6 digits).
- Safety profile keys continue to accept legacy seller aliases such as `seller_gupta_kirana`; `sellerId` matches the requested alias or actual slug. Admin inspection outcome `WARNING` maps to schema value `WARNING_ISSUED` and back to `WARNING` in the response. `GET /api/safety/sellers/:sellerCode/assessment` provides the track, checklist and answer-key-free exam questions. Checklist submissions send only checked IDs and notes; exam submissions send answers and elapsed seconds, with scores and certificate issuance returned by the server. The exam response includes server-derived review details. Consumers: `src/contexts/SafetyContext.tsx`, `src/features/seller/SellerSafetyQualityView.tsx` and `src/features/admin/AdminSafetyQualityView.tsx`.

### Seller portal & guard backend shape changes to adopt

- `/api/seller/:sellerCode/orders` and `PATCH /api/seller/:sellerCode/orders/:orderNumber/status`: order `id` is now a UUID (replacing `ord_db_<n>`), `villageId` is removed, and records include `deliveryPincode`, `deliveryCity`, `deliveryState`, `deliveryDistanceKm`, `vertical`, `orderFlow`, `statusLabel`, `handlingFeePaise`, `smallCartFeePaise`, `taxPaise`, and `items[].id`/`selectedOptions`/`variantId`/`variantLabel`. Status transitions enforce vertical policies and `orders.seller_id = guarded store` (returning `{ order: { id, orderNumber, status, statusLabel, paymentStatus } }`). Consumers: `src/contexts/SellerContext.tsx`, `src/features/seller/SellerOrdersTerminal.tsx`.
- `/api/seller/:sellerCode/products` (`POST`, `PATCH /:id`, `PATCH /:id/inventory`, `PATCH /:id/availability`): product `id`, `unitId`, and `brandId` are schema UUIDs, `sellerId` is the store slug, `categoryId` is a category slug, and `stockQuantity` is absent when untracked. Seller creates ignore `id`/`sellerId`/`moderationStatus` and start `PENDING_REVIEW`; seller edits cannot change `sellerId` or `moderationStatus`, and wrong-store/missing product IDs return `404`. Consumers: `src/contexts/SellerContext.tsx`, `src/features/seller/SellerCatalogView.tsx`.

### Catalog lock-down (adopted in the admin query hooks / `SellerCatalogView`; keep in mind for new screens)

- `GET /api/catalog/products` now returns only active, APPROVED products of active shops and drops
  `sku`, `stockQuantity`, `lowStockThreshold`, `moderationStatus`, `moderationNotes`, `isActive`,
  `searchKeywords` (and variant `sku` / `stockQuantity`); it adds `inStock` and `onlyLeft`.
  Admin screens load `/api/admin/products` (`useAdminProducts`); never read admin-only fields from
  the public list.
- `GET /api/catalog/inventory/:sellerCode` needs the store owner or an admin (401 / 404 otherwise).
- New `GET /api/seller/:sellerCode/products`: the store's own products in every moderation state;
  the seller products and stock screens load it through `useStoreProducts`
  (`src/features/seller/catalog/`).
- `getAuthHeaders()` never returns `Authorization`: treat a non-null result as "signed in" and rely on
  the session cookie (`apiGet` / `apiSend` do). The demo `OrderContext.refreshSellerOrders` still checks
  for `Authorization` and so never runs; the real seller screens use `SellerOrdersContext`.

- **New (B1, mobile; not adopted):** `DELETE /api/profile` deletes the signed-in account (`{ deleted: true }`;
  403 `REAUTH_REQUIRED` when the sign-in is older than 24 h, 403 `ADMIN_ACCOUNT` / `ACCOUNT_BLOCKED`,
  409 `OWNS_STORE` / `PENDING_APPLICATION` / `OPEN_SUPPORT_CASE` / `OUTSTANDING_CREDIT`,
  409 `ACTIVE_ORDER`). The Play Store also wants it reachable on the web: a "Delete account" item in
  Profile is a pending frontend step. `GET /api/app/config` and bearer sessions are for the mobile apps
  only; the web keeps the session cookie.
- **New (B2, mobile; nothing to adopt on the web):** `POST /api/push/tokens` takes optional `app` (customer |
  partner | rider) and `platform` (android | ios), both or neither (400 `INVALID_APP`). The website keeps sending
  neither: browser tokens get every push for the account as before. The apps must create the Android channels
  `orders_buzzer`, `order_updates`, `delivery_offers` and `general`.
- **New (B3a, riders; admin fleet screen is frontend step 8):** `GET /api/admin/delivery-partners` records add
  `appAccountLinked`; `PATCH /api/admin/delivery-partners/:id` takes `email` (link the rider's app account, null
  unlinks; sent alone, else 400 `EMAIL_ALONE`; 404 `ACCOUNT_NOT_FOUND`, 409 `ADMIN_ACCOUNT` / `OWNS_STORE` / `ALREADY_LINKED`). New
  `POST /api/admin/orders/:orderNumber/assign-rider` `{ deliveryPartnerId | null }` (409 `NOT_DELIVERY`,
  `ORDER_FINISHED`, `RIDER_NOT_AVAILABLE`, `NO_RIDER`). Fleet status now moves to ON_DELIVERY / AVAILABLE by itself. A shop assigning its own runner now clears a platform rider. Status history
  can show `actorRole: 'RIDER'`.

When a backend shape change has been adopted in the frontend, remove it from these lists in the same commit.
When a phase is finished and approved, tick it in the roadmap in the same commit.

## Workflow for every step
The owner approves the **plan** and the **final merge**. Everything between is the agent's job,
including checking its own work. Don't skip steps.

1. **Start.** Read this file and `../backend/AGENTS.md`. Run `git status`, `git log --oneline -5`,
   `npm run lint` and `npm run build` and note the baseline. If there is uncommitted work you didn't
   make, stop and ask.
2. **Plan, then wait.** Name the roadmap item and list:
   - the screens, contexts and components to change;
   - the API calls used (endpoint + fields);
   - any backend gap (describe it, don't build it here);
   - the shape-change items you'll adopt;
   - risks and open questions.
   Wait for approval.
3. **Branch** from the latest `development` (the main stream; it goes to `main` after testing):
   `feat/<short-name>`.
4. **Implement** in small chunks, with WIP commits on the branch.
5. **Self-review** with the checklist below against `git diff development...HEAD` plus uncommitted
   changes. Fix what fails.
6. **Independent review:** the owner (or you, if you can) starts a **fresh session** with
   "Review the current branch per the Review section of AGENTS.md." Fix every confirmed finding.
7. **Report** in the format below, tick the roadmap item, and stop. The owner then says "commit and merge".

### Self-review checklist (answer each: OK / N/A / fixed, with evidence)
- **Server is the source of truth:**
  - no client-computed prices, fees or totals for orders (totals come from `POST /api/checkout/quote` and the order response);
  - no role or ownership decisions made only in the UI;
  - only ids and quantities are sent.
- **Real data:** screens in this step use real API ids (`productId` from item cards, seller
  slugs) and no demo / mock ids or `constants/mockData.ts` data. No village concepts: location is
  address + pincode + optional lat/lng.
- **API contract:** every field read exists in the current backend response; check the backend
  route or the Postman collection, not old types. Adopted shape changes are removed from the lists above.
- **States:**
  - loading;
  - error with a retry;
  - empty;
  - `serviceable: false` showing the API's `reason`;
  - out of stock / "Only N left" / the max-per-order limit;
  - logged out (redirect to login).
  No blank screens.
- **Auth:** API calls use the Better Auth session cookie through the `/api` proxy, with no
  tokens in localStorage and no secrets or API keys in code. Anything `VITE_*` is public.
- **Mobile first:** works at 360 px wide; buttons are easy to tap; Hindi labels kept where the app has them.
- **Checks:**
  - `npm run lint` and `npm run build` pass;
  - the flow is tested in the browser against the running backend (`dev` data);
  - there are no console errors.
- **Server data:** loaded through a query hook and key (no new context state or ad-hoc `fetch` in
  effects); writes update or invalidate the cache; no browser audit calls.
- **Hygiene:** no leftover debug code or commented-out blocks, and `git diff --check` is clean.

### Review (for a fresh reviewer session)
You did not write this code. Find real bugs, not style issues.
1. Read this file and `../backend/AGENTS.md`. Diff the branch: `git diff development...HEAD` plus uncommitted changes.
2. Go through the checklist item by item. Also check:
   - wrong or missing API fields against the backend code;
   - stale state after an action (e.g. the cart after the store changes);
   - double submits;
   - what happens when the location changes mid-cart (one store per order).
3. Verify before reporting: read the surrounding code and, where possible, run the flow. Report
   only confirmed or clearly plausible bugs, each with file:line, the scenario and a fix, most
   severe first. Say "no findings" if there are none.
4. Don't edit files unless the owner asks you to apply the fixes.

### Report format
- **Done:** what changed and why, with the branch name.
- **API:** the endpoints used, the shape changes adopted, and any backend gaps found.
- **Checks:** lint / build, and the browser flows tested.
- **Checklist:** one line per item (OK / N/A / fixed).
- **Review:** the findings and how each was fixed.
- **Skipped / unsure:** anything not done, and questions for the owner.

## Skills (use without being asked)
These Claude Code skills are installed. Use them as below; the rules and workflow in this file still
win where they disagree (e.g. plan and wait for approval, no client-computed totals).
- **ponytail** (`/ponytail:ponytail`, level `full`): the default for every coding step. Make the
  smallest change that fully solves the task; no new dependencies or abstractions without a reason.
- **impeccable** (`/impeccable:impeccable`): any screen or component that is added or restyled.
  Check hierarchy, spacing, typography, colour, states and accessibility before self-review.
- **emil** skills, by task:
  - adding or changing motion → `emil:animate` (several elements together → `emil:choreograph`);
  - drawers, sheets, swipe → `emil:gestures`;
  - mobile feel (360 px, taps, safe areas, inputs zooming) → `emil:mobile-native`;
  - new list / card / table screens → `emil:break-ui` (long names, zero items, huge counts);
  - content jumping on load → `emil:fix-layout-shift`;
  - toasts → `emil:ask-sonner`.
- **design-taste-frontend** (`/design-taste-frontend:design-taste-frontend`): only for marketing or
  landing pages, not for the app's working screens.
- **Playwright** (browser tools, not a slash command): use it for the "flow tested in the browser"
  check. Click through the changed flow at 360 px and desktop against the running dev server, check
  the console, and attach a screenshot to the report.
- **caveman**: only when the owner asks for short replies.

## How to start a session
Follow "Workflow for every step" from step 1. If the owner only says "continue", continue the
current branch's unfinished work: read `git status` / `git diff` first, and don't redo or revert it.
