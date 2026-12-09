# Partner QA matrix

Partner portal, hybrid. Desktop and tablet for full management; phone for the essential operational tasks (orders, status, availability, stock).

Status: **Not Tested** unless the case was actually run. Totals: 46 cases, 0 Pass, 0 Fail, 46 Not Tested (refreshed 2026-12-09: cases tied to fixed findings were reset).
Run against `localhost:3000` with the backend on Neon `dev`. Also try intermediate widths (e.g. 600, 900, 1280) when a layout breakpoint is near.

| Test ID | Portal | Screen | Viewport | Scenario | Expected | Actual | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| PA-001 | Partner | Dashboard | 360px | Open `/partner` | Store header, pause / resume, today's figures |  | Not Tested |  |
| PA-002 | Partner | Dashboard | 390px | Open `/partner` | Store header, pause / resume, today's figures |  | Not Tested |  |
| PA-003 | Partner | Dashboard | 430px | Open `/partner` | Store header, pause / resume, today's figures |  | Not Tested |  |
| PA-004 | Partner | Dashboard | 768px | Open `/partner` | Store header, pause / resume, today's figures |  | Not Tested |  |
| PA-005 | Partner | Dashboard | 1024px | Open `/partner` | Store header, pause / resume, today's figures |  | Not Tested |  |
| PA-006 | Partner | Dashboard | 1440px | Open `/partner` | Store header, pause / resume, today's figures |  | Not Tested |  |
| PA-007 | Partner | Live orders | 360px | Open `/partner/orders` | Store header and tabs at once; orders list within 3 s |  | Not Tested |  |
| PA-008 | Partner | Live orders | 390px | Open `/partner/orders` | Store header and tabs at once; orders list within 3 s | | Not Tested | Was Fail on 2026-12-07. F-P1: admin-shaped skeleton gone (admin frame no longer blocks); load time not re-measured. Retest |
| PA-009 | Partner | Live orders | 430px | Open `/partner/orders` | Store header and tabs at once; orders list within 3 s |  | Not Tested |  |
| PA-010 | Partner | Live orders | 768px | Open `/partner/orders` | Store header and tabs at once; orders list within 3 s |  | Not Tested |  |
| PA-011 | Partner | Live orders | 1024px | Open `/partner/orders` | Store header and tabs at once; orders list within 3 s |  | Not Tested |  |
| PA-012 | Partner | Live orders | 1440px | Open `/partner/orders` | Store header and tabs at once; orders list within 3 s |  | Not Tested |  |
| PA-013 | Partner | Live orders | 360px | Read the status tabs | All tab labels readable or scrollable with a cue |  | Not Tested |  |
| PA-014 | Partner | Live orders | 390px | Read the status tabs | All tab labels readable or scrollable with a cue | | Not Tested | Was Fail on 2026-12-07. F-P2 fixed: label "Ready & sent", tabs scroll with an edge fade. Retest |
| PA-015 | Partner | Live orders | 430px | Read the status tabs | All tab labels readable or scrollable with a cue |  | Not Tested |  |
| PA-016 | Partner | Order acceptance | 390px | Accept a new order from the card and from the bell | Only server `nextActions` shown; card moves to In progress |  | Not Tested |  |
| PA-017 | Partner | Order acceptance | 1440px | Accept a new order from the card and from the bell | Only server `nextActions` shown; card moves to In progress |  | Not Tested |  |
| PA-018 | Partner | Order status | 390px | Reject / cancel with a reason | Reason prompt; order leaves the list |  | Not Tested |  |
| PA-019 | Partner | Order status | 1440px | Reject / cancel with a reason | Reason prompt; order leaves the list |  | Not Tested |  |
| PA-020 | Partner | Notifications | 390px | New order arrives (15 s refresh) | Sound if the buzzer is on; arrival animation plays once |  | Not Tested |  |
| PA-021 | Partner | Notifications | 1440px | New order arrives (15 s refresh) | Sound if the buzzer is on; arrival animation plays once |  | Not Tested |  |
| PA-022 | Partner | Availability | 360px | Pause and reopen the store from the phone bar | Switch changes at once; server confirms |  | Not Tested |  |
| PA-023 | Partner | Availability | 390px | Pause and reopen the store from the phone bar | Switch changes at once; server confirms |  | Not Tested |  |
| PA-024 | Partner | Availability | 430px | Pause and reopen the store from the phone bar | Switch changes at once; server confirms |  | Not Tested |  |
| PA-025 | Partner | Availability | 390px | Toggle a product's availability in Stock | Saved; no layout jump |  | Not Tested |  |
| PA-026 | Partner | Availability | 1024px | Toggle a product's availability in Stock | Saved; no layout jump |  | Not Tested |  |
| PA-027 | Partner | Product management | 768px | Edit price / MRP / stock in Menu & products | Server-first save; add product shows pending review |  | Not Tested |  |
| PA-028 | Partner | Product management | 1024px | Edit price / MRP / stock in Menu & products | Server-first save; add product shows pending review |  | Not Tested |  |
| PA-029 | Partner | Product management | 1440px | Edit price / MRP / stock in Menu & products | Server-first save; add product shows pending review |  | Not Tested |  |
| PA-030 | Partner | Inventory | 360px | Change stock quantity on phone | Essential edit works on phone |  | Not Tested |  |
| PA-031 | Partner | Inventory | 390px | Change stock quantity on phone | Essential edit works on phone |  | Not Tested |  |
| PA-032 | Partner | Inventory | 430px | Change stock quantity on phone | Essential edit works on phone |  | Not Tested |  |
| PA-033 | Partner | Dispatch | 390px | Assign a runner to a ready order | Runner assigned; only `nextActions` |  | Not Tested |  |
| PA-034 | Partner | Dispatch | 1440px | Assign a runner to a ready order | Runner assigned; only `nextActions` |  | Not Tested |  |
| PA-035 | Partner | Sales summaries | 768px | Open `/partner/analytics` | Figures from the API; zeros when no orders |  | Not Tested |  |
| PA-036 | Partner | Sales summaries | 1440px | Open `/partner/analytics` | Figures from the API; zeros when no orders |  | Not Tested |  |
| PA-037 | Partner | Safety | 390px | Open `/partner/safety`, submit a checklist | Saved; score from server profile |  | Not Tested |  |
| PA-038 | Partner | Safety | 1440px | Open `/partner/safety`, submit a checklist | Saved; score from server profile |  | Not Tested |  |
| PA-039 | Partner | Profile and settings | 390px | Edit store settings (hours, fees) and Profile | Saves; validation messages |  | Not Tested |  |
| PA-040 | Partner | Profile and settings | 1440px | Edit store settings (hours, fees) and Profile | Saves; validation messages |  | Not Tested |  |
| PA-041 | Partner | Phone bar | 360px | Use Orders / Stock / Today / Open bar | Bar visible under 768px, hidden above; clears home indicator |  | Not Tested |  |
| PA-042 | Partner | Phone bar | 390px | Use Orders / Stock / Today / Open bar | Bar visible under 768px, hidden above; clears home indicator |  | Not Tested |  |
| PA-043 | Partner | Phone bar | 430px | Use Orders / Stock / Today / Open bar | Bar visible under 768px, hidden above; clears home indicator |  | Not Tested |  |
| PA-044 | Partner | Phone bar | 768px | Use Orders / Stock / Today / Open bar | Bar visible under 768px, hidden above; clears home indicator |  | Not Tested |  |
| PA-045 | Partner | No store | 390px | Open as an account with no store | No-store screen with Become a partner link |  | Not Tested |  |
| PA-046 | Partner | No store | 1440px | Open as an account with no store | No-store screen with Become a partner link |  | Not Tested |  |
