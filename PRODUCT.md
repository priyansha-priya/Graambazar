# Tazgo – product context

Who each part of the app is for and what it must keep true. Design rules: `DESIGN.md`.
The customer app comes first; the partner portal and the admin portal are at the end.

## What it is
A local marketplace for any town or village in India: quick commerce (groceries and daily
essentials from a nearby dark store, ~15 min) plus shop sections (food and restaurants now;
apparel, furniture and more as partners join). One cart per section. Cash on delivery only for now.

## Who uses it
- Households in small towns and city suburbs (dev data: Pune, Bavdhan / Baner).
- Mostly on mid- and low-end Android phones, 360–390 px wide, often on patchy 4G.
- Bilingual: English UI with Hindi section and category names next to it; some users read Hindi
  more easily than English.
- Many are new to app ordering: they need obvious prices, obvious "what happens next", and no
  surprises at checkout.

## What they come to do (in order of frequency)
1. Reorder daily essentials quickly (milk, bread, eggs, atta).
2. Order a meal from a nearby restaurant or dhaba.
3. Check where an order is and when it arrives.
4. Change the delivery address.

## Mode
Operate. Speed, clarity and trust beat decoration. Familiar quick-commerce patterns (2-column
product grid, sticky cart bar, bottom sheets) are expected and stay.

## Product truths the UI must keep
- The server decides prices, fees, stock, order steps and cancel rules; the UI shows them.
- A location is address + pincode (+ optional lat/lng). "Not serviceable" shows the server's reason.
- Sellers are called "Partners" everywhere a user can see.
- Hindi labels stay wherever the data has them.

## Tone
Plain, warm, short. "Add to cart", "Place order", "Your order is on the way". No marketing slogans
inside the shopping flow.

## Partner portal (`/partner/…`)
Shop owners and their staff run their Tazgo store here: restaurants and dhabas, kirana and
general stores, sweet shops; Tazgo's own dark stores use it too.
- **Where:** mostly on a laptop or counter PC in the shop, in a noisy place, interrupted all the
  time. Away from it, on a phone (mid- and low-end Android, patchy 4G) for quick jobs: accept an
  order, pause the store, mark an item out of stock, check today's sales.
- **Language:** English UI with Hindi labels next to the menu items; many owners read Hindi more
  easily. Not everyone is used to apps.
- **What they come to do (most frequent first):**
  1. See a new order and accept it before the countdown ends (the buzzer calls them to the phone).
  2. Move orders along: preparing → ready → handed to a runner or picked up.
  3. Switch an item off when it runs out, change a price or stock.
  4. Pause the store and open it again.
  5. Check today's sales and cash on delivery to collect; safety training and checklists; settings.
- **Mode:** Operate. One-tap actions, big clear status, nothing to hunt for. Live Orders is the home
  of the job.
- **Truths:** the server decides each order's next steps (`nextActions`) and progress; the UI shows
  only those buttons. A partner sees only their own store(s). Payment is cash on delivery for now.

## Admin portal (`/admin/…`)
The Tazgo operations team: support, KYC reviewers, finance, catalog, super admins.
- **Where:** on a laptop or desktop for hours, working through queues. On a phone only to check
  and fix something quickly: what needs attention, an order, a store, a KYC decision, a support case.
- **What they come to do:** review partner KYC applications and documents; follow orders and handle
  cancellations, returns and refunds; payouts and finance; keep the catalog and masters clean;
  support cases, reviews and audit checks.
- **Mode:** Operate, dense. Scan a list fast, filter, open a record, act, go back to the queue. The
  "what needs attention" list matters more than charts.
- **Truths:** roles and permissions come from the server (`hasPermission`); every action is checked
  and audited on the server, and the UI shows the server's errors. Money is in paise from the
  server; refunds never exceed what was paid.

## Tone in the portals
Same plain words, a little more operational: "Accept order", "Mark ready", "Pause store",
"Approve", "Request changes". No internal jargon on partner screens ("SLA", "SKU" only in admin).
Never "village": a location is an address, pincode and city.
