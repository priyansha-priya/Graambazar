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
- WIP commits **on the feature branch** are allowed after each working chunk. Never commit on
  `main`, never push, merge or rewrite history unless asked.

## Setup
- React + Vite 8 + Tailwind 4. `npm run dev` serves on port 3000. Vite proxies `/api` to the
  backend at `http://localhost:4000` (override with `API_PROXY_TARGET`), so the browser sees one
  origin and the Better Auth session cookie works. Open `http://localhost:3000`, not `0.0.0.0`.
- Start the backend first (`npm run dev` in `../backend`, Neon `dev` branch).
- Auth: Better Auth react client (`src/lib/authClient.ts`, `src/contexts/AuthContext.tsx`),
  `LoginScreen`, `SignUpScreen`, `VerifyPhoneScreen`, `PhoneOtpForm`, `GoogleSignInButton`.
- State lives in contexts under `src/contexts/` (Cart, Order, Seller, Admin, Safety, Udhari, Village).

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
  `placeCartOrder`), `useCartQuote`, and the shared `CartView` / `CheckoutView` / `CartBar`, all given
  the active tab's `verticalId`. A new vertical needs no cart code. Payment is COD only; online is
  shown as "coming soon".
- **Customer orders:** `GET /api/orders` (session cookie) through `CustomerOrdersContext`
  (`orders`, `activeOrders`, `pastOrders`, `refresh`, `findOrder`, `cancelOrder` →
  `PATCH /api/orders/:orderNumber/status`). Each order has `progress` (steps with labels and
  states from the server) and `canCancel`; never hard-code order steps or cancel rules. The demo
  `OrderContext` is still used by the other seller screens and the admin screens.
- **Seller orders:** `SellerOrdersContext` (`stores` from `GET /api/seller/my-stores`, the chosen
  `store`, its `orders`, `act(orderNumber, status, reason)`, `newOrderCount`). Show only the
  server's `nextActions` as buttons; never hard-code seller transitions.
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
      15 s refresh, new-order sound when the buzzer is on), buttons from `nextActions`, reason
      prompt for reject / cancel. Dashboard, analytics, dispatch and settings still use demo data
- [ ] **Seller stock & menu** (built on `feat/seller-catalog`, awaiting owner review): Menu &
      Products and Inventory & Stock on `/api/seller/:sellerCode/products` (+ `catalog-listings` for
      quick stores) via `useStoreProducts`; edit price / MRP / stock / prep time / max per order,
      availability switch, add product (pending review), add from catalog. Sizes and add-ons are not
      editable here yet; "Product Masters" was removed from the seller portal
- [ ] Admin screens on the new admin endpoints (after backend Phases 5–6)
- [ ] Udhari screens — **skipped until the owner decides**

## Backend shape changes to adopt

- `GET /api/catalog/masters`: `packagingMasters: [records] → []`; `variantMasters` now represents `catalog_items` (UUID `id`, schema `categoryId`/`unitId`, `family_key` in `productId`, shared catalog MRP). Per-store `sellingPricePaise`, `stockQuantity`, and `lowStockThreshold` are removed from this shared catalog list; store values come from products. Consumers: `src/contexts/AdminContext.tsx`, `src/features/admin/masters/ProductVariantSizeMasterView.tsx`, `src/features/seller/components/SellerAddProductModal.tsx`, and `src/features/seller/SellerCatalogView.tsx`. `src/features/admin/masters/PackagingMasterView.tsx` must be retired or hidden.
- `/api/admin/categories` (GET/POST/PATCH/toggle/DELETE): response envelopes and fields remain; `attributeIds` / `allowedUnitIds` change from legacy master identifiers to UUIDs in `category_attributes` / `category_units`, and `itemCount` is now computed from products. `id` and `parentId` remain category slugs. Consumers: `src/contexts/AdminContext.tsx`, `src/features/admin/masters/CategorySubcategoryMasterView.tsx`.
- `/api/admin/products` (GET/POST/PATCH/moderate/inventory/toggle-availability/DELETE): `{ products }` / `{ product }` and DTO keys remain; `id` is now a product UUID, `categoryId` a category slug, `brandId` / `unitId` schema UUIDs, `sellerId` a seller slug; `stockQuantity` is absent when inventory is untracked. Consumers: `src/contexts/AdminContext.tsx`, `src/features/admin/AdminProductsView.tsx`, `src/features/admin/components/sellers/Seller360TabProducts.tsx`, `src/features/seller/SellerCatalogView.tsx`.
- `/api/admin/sellers` (GET/POST/status/config/kyc-documents/kyc-changes): `{ sellers }` / `{ seller }` and DTO keys remain; `id` is the seller slug, `villageId` / `pinCode` / `serviceableVillageIds` now contain pincodes rather than village IDs, and `bankAccountNumberMasked` is reconstructed from the stored last four digits. KYC documents and activity history come from `kyc_documents` and `audit_logs`. Consumers: `src/contexts/AdminContext.tsx`, `src/features/admin/AdminSellerDirectoryView.tsx`, `src/features/admin/AdminDashboardView.tsx`, and `src/features/admin/components/sellers/Seller360Drawer.tsx`.

### Phase 5b backend shape changes to adopt

- Removed GET /api/catalog/service-areas; AdminContext.tsx must stop loading it.
- Removed /api/admin/service-areas (GET, POST, PATCH /:id, PATCH /:id/toggle) and /api/admin/routes (GET, POST, PATCH /:id, DELETE /:id). Retire AdminServiceAreasView.tsx; there is no replacement for inter-village routes.
- Added GET /api/admin/seller-coverage -> { sellerCoverage: [{ id, name, pincode, latitude, longitude, deliveryRadiusKm, servicePincodes, offersDelivery, status }] }; GET/PATCH /api/admin/sellers/:id/coverage -> { coverage }; POST /api/admin/coverage/check accepts { pincode, latitude?, longitude? } and returns { pincode, sellers: [{ id, name, pincode, delivers, reason? }] }. Add coverage management UI in place of the retired service-area screen. Consumers: src/contexts/AdminContext.tsx, src/features/admin/AdminServiceAreasView.tsx.
- Delivery partner create/update bodies use pincode, city, and state instead of villageId / villageName; response envelopes stay { deliveryPartner } / { deliveryPartners }, and DTOs include pincode/city/state (the old village aliases are transitional). Consumer: src/features/admin/AdminDeliveryFleetView.tsx, plus types in src/types/admin.ts.
- /api/admin/applications keeps { applications }; records now include pincode, city, state, and addressLine; id is a UUID from seller_applications, and document verification is derived from kyc_documents. Consumer: src/features/admin/AdminSellerApplicationsView.tsx, src/contexts/AdminContext.tsx.
- /api/admin/rbac/summary keeps { adminUsers, rolePermissions }; admin IDs are linked user UUIDs. assignedVillages: string[] is replaced by assignedAreas: 'ALL' | { state, city? }[]; SERVICE_AREAS module permission is replaced by SELLER_COVERAGE. New admin profiles require an already-linked account. Consumers: src/contexts/AdminContext.tsx, src/features/admin/AdminRolesView.tsx, and src/types/admin.ts.
- /api/admin/orders, /api/admin/audit-logs, and delivery-partner envelopes are retained. Audit IDs are returned as decimal strings because the database key is bigint; log actor identity now includes actorUserId when available. Consumers: src/contexts/AdminContext.tsx, src/features/admin/AdminOrdersView.tsx, src/features/admin/AdminAuditLogsView.tsx.

### Phase 6 backend shape changes to adopt

- Exact Phase 6 response changes (envelopes and field names are retained): `GET /api/admin/customers` keeps `villageId` / `villageName` but now returns pincode / city; `GET /api/admin/offers` keeps `villageId` but its value is the coupon pincode; `GET /api/admin/cms/banners` and `/api/admin/broadcasts` keep `targetVillage` but return pincode, city, or state; `GET /api/admin/payouts`, `/api/admin/payment-transactions`, and `/api/admin/refunds` keep `villageName` but return city. UUIDs replace legacy IDs in `id` fields on finance, engagement, and safety records. Consumers: `src/contexts/AdminContext.tsx`, `src/features/admin/AdminCustomersView.tsx`, `src/features/admin/AdminCmsBannersView.tsx`, `src/features/admin/AdminBroadcastsView.tsx`, `src/features/admin/AdminFeeRulesView.tsx`, `src/features/admin/AdminOffersView.tsx`, `src/features/admin/AdminTaxPoliciesView.tsx`, `src/features/admin/AdminPayoutsView.tsx`, and `src/features/admin/AdminSupportView.tsx`.
- Safety profile keys continue to accept legacy seller aliases such as `seller_gupta_kirana`; `sellerId` matches the requested alias or actual slug. Admin inspection outcome `WARNING` maps to schema value `WARNING_ISSUED` and back to `WARNING` in the response. Consumers: `src/contexts/SafetyContext.tsx` and `src/features/admin/AdminSafetyQualityView.tsx`.

### Seller portal & guard backend shape changes to adopt

- `/api/seller/:sellerCode/*` (all routes except public `GET /api/seller/:sellerCode/profile`) now enforce `requireSellerAccess` (store `ownerUserId` or admin role from DB) and return `404` for unauthorized users or other stores; `GET /api/seller/:sellerCode/profile` and `GET /api/catalog/seller-profiles` return public operational fields only (no bank details or private owner fields) and `PATCH /api/seller/:sellerCode/profile` ignores `upiId`. Consumers: `src/contexts/SellerContext.tsx`, `src/features/seller/SellerSettingsView.tsx`.
- `/api/seller/:sellerCode/runners` and `POST /api/seller/:sellerCode/orders/:orderNumber/assign-runner`: runner `id` is now a UUID from `seller_runners` (no `externalId`), `sellerId` is the store slug, `activeOrdersCount` is computed from active orders, and `assign-runner` returns `404` if either the runner or order does not belong to the store. Consumers: `src/contexts/SellerContext.tsx`, `src/features/seller/SellerDispatchView.tsx`.
- `/api/seller/:sellerCode/orders` and `PATCH /api/seller/:sellerCode/orders/:orderNumber/status`: order `id` is now a UUID (replacing `ord_db_<n>`), `villageId` is removed, and records include `deliveryPincode`, `deliveryCity`, `deliveryState`, `deliveryDistanceKm`, `vertical`, `orderFlow`, `statusLabel`, `handlingFeePaise`, `smallCartFeePaise`, `taxPaise`, and `items[].id`/`selectedOptions`/`variantId`/`variantLabel`. Status transitions enforce vertical policies and `orders.seller_id = guarded store` (returning `{ order: { id, orderNumber, status, statusLabel, paymentStatus } }`). Consumers: `src/contexts/SellerContext.tsx`, `src/features/seller/SellerOrdersTerminal.tsx`.
- `/api/seller/:sellerCode/products` (`POST`, `PATCH /:id`, `PATCH /:id/inventory`, `PATCH /:id/availability`): product `id`, `unitId`, and `brandId` are schema UUIDs, `sellerId` is the store slug, `categoryId` is a category slug, and `stockQuantity` is absent when untracked. Seller creates ignore `id`/`sellerId`/`moderationStatus` and start `PENDING_REVIEW`; seller edits cannot change `sellerId` or `moderationStatus`, and wrong-store/missing product IDs return `404`. Consumers: `src/contexts/SellerContext.tsx`, `src/features/seller/SellerCatalogView.tsx`.

### Catalog lock-down (adopted in `AdminContext` / `SellerCatalogView`; keep in mind for new screens)

- `GET /api/catalog/products` now returns only active, APPROVED products of active shops and drops
  `sku`, `stockQuantity`, `lowStockThreshold`, `moderationStatus`, `moderationNotes`, `isActive`,
  `searchKeywords` (and variant `sku` / `stockQuantity`); it adds `inStock` and `onlyLeft`.
  `AdminContext` loads `/api/admin/products` first (session cookie) and fills safe defaults on the
  public fallback (`withPublicDefaults`).
- `GET /api/catalog/inventory/:sellerCode` needs the store owner or an admin (401 / 404 otherwise).
- New `GET /api/seller/:sellerCode/products`: the store's own products in every moderation state;
  the seller products and stock screens load it through `useStoreProducts`
  (`src/features/seller/catalog/`).
- Known gap: `getAuthHeaders()` never returns `Authorization`, so `AdminContext` calls that check
  `hasAuth` / `sellerRequest` are skipped. Fix this in the admin / seller screen phases by calling the
  guarded endpoints with the session cookie.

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
3. **Branch** from the latest `main`: `feat/<short-name>`.
4. **Implement** in small chunks, with WIP commits on the branch.
5. **Self-review** with the checklist below against `git diff main...HEAD` plus uncommitted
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
- **Hygiene:** no leftover debug code or commented-out blocks, and `git diff --check` is clean.

### Review (for a fresh reviewer session)
You did not write this code. Find real bugs, not style issues.
1. Read this file and `../backend/AGENTS.md`. Diff the branch: `git diff main...HEAD` plus uncommitted changes.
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

## How to start a session
Follow "Workflow for every step" from step 1. If the owner only says "continue", continue the
current branch's unfinished work: read `git status` / `git diff` first, and don't redo or revert it.
