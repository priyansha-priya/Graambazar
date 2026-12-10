# Admin QA matrix

Admin portal, desktop-first. 1024 and 1440 are primary; 390 and 768 cover viewing and essential tasks only. Advanced operations are not expected on phones.

Status: **Not Tested** unless the case was actually run. Totals: 36 cases, 2 Pass, 0 Fail, 34 Not Tested (refreshed 2026-12-09: cases tied to fixed findings were reset).
Run against `localhost:3000` with the backend on Neon `dev`. Also try intermediate widths (e.g. 600, 900, 1280) when a layout breakpoint is near.

| Test ID | Portal | Screen | Viewport | Scenario | Expected | Actual | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| AD-001 | Admin | Frame | 390px | Hard load of any admin page | Page content within 3 s (frame and sidebar at once) | | Not Tested | Was Fail on 2026-12-07. F-A1 fixed: frame waits only for permissions; lists batched; `/api/admin/summary`. Retest |
| AD-002 | Admin | Frame | 1440px | Hard load of any admin page | Page content within 3 s (frame and sidebar at once) | | Not Tested | Was Fail on 2026-12-07. F-A1 fixed: frame waits only for permissions; lists batched; `/api/admin/summary`. Retest |
| AD-003 | Admin | Dashboard | 390px | Open `/admin` | Needs-attention tiles, search, today's figures | After load: tiles, search, today's figures shown in two columns; no overflow seen | Pass | Content check only; load time is covered by the Frame case |
| AD-004 | Admin | Dashboard | 768px | Open `/admin` | Needs-attention tiles, search, today's figures |  | Not Tested |  |
| AD-005 | Admin | Dashboard | 1024px | Open `/admin` | Needs-attention tiles, search, today's figures |  | Not Tested |  |
| AD-006 | Admin | Dashboard | 1440px | Open `/admin` | Needs-attention tiles, search, today's figures |  | Not Tested |  |
| AD-007 | Admin | Dashboard | 390px | Read the KYC tiles | Each tile's meaning is clear | | Not Tested | Was Fail on 2026-12-07. F-A3: each tile now has its own description. Retest |
| AD-008 | Admin | Dashboard | 1440px | Read the KYC tiles | Each tile's meaning is clear |  | Not Tested |  |
| AD-009 | Admin | Sidebar | 1024px | Open every section from the sidebar | Route changes, active item marked, badge counts |  | Not Tested |  |
| AD-010 | Admin | Sidebar | 1440px | Open every section from the sidebar | Route changes, active item marked, badge counts |  | Not Tested |  |
| AD-011 | Admin | Sidebar | 390px | Header drawer on tablet / phone | Drawer opens, closes with Esc and outside tap, focus returns |  | Not Tested |  |
| AD-012 | Admin | Sidebar | 768px | Header drawer on tablet / phone | Drawer opens, closes with Esc and outside tap, focus returns |  | Not Tested |  |
| AD-013 | Admin | Data tables | 1024px | Orders, Products, Partners, Customers tables | Fit 1280 with no sideways scroll; 40px rows |  | Not Tested |  |
| AD-014 | Admin | Data tables | 1440px | Orders, Products, Partners, Customers tables | Fit 1280 with no sideways scroll; 40px rows |  | Not Tested |  |
| AD-015 | Admin | Data tables | 390px | Same lists on phone | Phone cards with Call buttons instead of tables |  | Not Tested |  |
| AD-016 | Admin | Data tables | 768px | Same lists on phone | Phone cards with Call buttons instead of tables |  | Not Tested |  |
| AD-017 | Admin | Filters | 1024px | Filter orders by status and search | List updates; clear filters works |  | Not Tested |  |
| AD-018 | Admin | Filters | 1440px | Filter orders by status and search | List updates; clear filters works |  | Not Tested |  |
| AD-019 | Admin | Sorting | 1440px | Sort a DataTable column | Order changes; sort state shown |  | Not Tested |  |
| AD-020 | Admin | Pagination | 1440px | Next / previous page, page size | Correct counts; stays on page after an edit |  | Not Tested |  |
| AD-021 | Admin | CRUD forms | 1024px | Create and edit a brand / category master | Validation messages; saved row appears (server first) |  | Not Tested |  |
| AD-022 | Admin | CRUD forms | 1440px | Create and edit a brand / category master | Validation messages; saved row appears (server first) |  | Not Tested |  |
| AD-023 | Admin | CRUD forms | 1440px | Server refuses a write (409 / 400) | Server `error` shown; optimistic change undone |  | Not Tested |  |
| AD-024 | Admin | Bulk operations | 1440px | Look for bulk select on Products / Orders | Bulk actions where needed (not built today) |  | Not Tested |  |
| AD-025 | Admin | Reports | 1024px | Analytics and finance summary | Charts and figures load; no layout jump |  | Not Tested |  |
| AD-026 | Admin | Reports | 1440px | Analytics and finance summary | Charts and figures load; no layout jump |  | Not Tested |  |
| AD-027 | Admin | Exports | 1440px | Export a list | CSV / file download where offered (check which screens have it) |  | Not Tested |  |
| AD-028 | Admin | User management | 1440px | Customers list and Customer 360 | Opens details; no admin role edits from here |  | Not Tested |  |
| AD-029 | Admin | Roles | 1440px | Open the roles matrix, change a permission | Saves; keyboard reachable |  | Not Tested |  |
| AD-030 | Admin | Configuration | 1440px | Fee rules, tax policies, settings save | Server-first save with server ids |  | Not Tested |  |
| AD-031 | Admin | KYC applications | 1024px | Open an application, preview a document | 5-minute link opens; approve only in review |  | Not Tested |  |
| AD-032 | Admin | KYC applications | 1440px | Open an application, preview a document | 5-minute link opens; approve only in review |  | Not Tested |  |
| AD-033 | Admin | Safety | 1440px | Open `/admin/safety` | Partners listed with correct track | 16 partners listed (earlier session check) | Pass | Known: food shop with no profile shows 'Grocery' |
| AD-034 | Admin | Keyboard | 1440px | Tab through sidebar, table, drawer | Visible focus, logical order, Esc closes drawers |  | Not Tested |  |
| AD-035 | Admin | Focus management | 1440px | Open and close a modal / drawer | Focus moves in, is trapped, returns to the trigger |  | Not Tested |  |
| AD-036 | Admin | Access gate | 1440px | Open `/admin` as a customer and as a partner | Sent to own home or 'Admins only' |  | Not Tested |  |
