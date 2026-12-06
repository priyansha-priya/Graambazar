# Tazgo – product context (customer app)

Who the customer app is for and what it must keep true. Design rules: `DESIGN.md`.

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
