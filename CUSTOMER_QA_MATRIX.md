# Customer QA matrix

Customer portal, mobile-first. Phone widths are the primary target; desktop must still work.

Status: **Not Tested** unless the case was actually run. Totals: 90 cases, 0 Pass, 0 Fail, 90 Not Tested (refreshed 2026-12-09: cases tied to fixed findings were reset).
Run against `localhost:3000` with the backend on Neon `dev`. Also try intermediate widths (e.g. 600, 900, 1280) when a layout breakpoint is near.

| Test ID | Portal | Screen | Viewport | Scenario | Expected | Actual | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| CU-001 | Customer | Home (quick) | 360px | Open `/t/quick` with a saved pincode | Store + ETA banner, departments and rails load; no sideways scroll |  | Not Tested |  |
| CU-002 | Customer | Home (quick) | 390px | Open `/t/quick` with a saved pincode | Store + ETA banner, departments and rails load; no sideways scroll |  | Not Tested |  |
| CU-003 | Customer | Home (quick) | 430px | Open `/t/quick` with a saved pincode | Store + ETA banner, departments and rails load; no sideways scroll |  | Not Tested |  |
| CU-004 | Customer | Home (quick) | 768px | Open `/t/quick` with a saved pincode | Store + ETA banner, departments and rails load; no sideways scroll |  | Not Tested |  |
| CU-005 | Customer | Home (quick) | 1024px | Open `/t/quick` with a saved pincode | Store + ETA banner, departments and rails load; no sideways scroll |  | Not Tested |  |
| CU-006 | Customer | Home (quick) | 1440px | Open `/t/quick` with a saved pincode | Store + ETA banner, departments and rails load; no sideways scroll |  | Not Tested |  |
| CU-007 | Customer | Home (quick) | 360px | Open with no location chosen | Clear prompt to choose a location; button opens the picker |  | Not Tested |  |
| CU-008 | Customer | Home (quick) | 390px | Open with no location chosen | Clear prompt to choose a location; button opens the picker |  | Not Tested |  |
| CU-009 | Customer | Home (quick) | 430px | Open with no location chosen | Clear prompt to choose a location; button opens the picker |  | Not Tested |  |
| CU-010 | Customer | Shop list | 360px | Open `/t/food` with no location | Location prompt fits the screen and is readable |  | Not Tested |  |
| CU-011 | Customer | Shop list | 390px | Open `/t/food` with no location | Location prompt fits the screen and is readable | | Not Tested | Was Pass on 2026-12-07. Screen replaced: no-location home is now a welcome panel (F-C1 fixed). Retest |
| CU-012 | Customer | Shop list | 430px | Open `/t/food` with no location | Location prompt fits the screen and is readable |  | Not Tested |  |
| CU-013 | Customer | Shop list | 768px | Open `/t/food` with no location | Location prompt fits the screen and is readable |  | Not Tested |  |
| CU-014 | Customer | Shop list | 1024px | Open `/t/food` with no location | Location prompt fits the screen and is readable |  | Not Tested |  |
| CU-015 | Customer | Shop list | 1440px | Open `/t/food` with no location | Location prompt fits the screen and is readable |  | Not Tested |  |
| CU-016 | Customer | Shop list | 360px | Open `/t/food` with a serviceable pincode | Shop cards list with name, ETA, safety badge; long names wrap |  | Not Tested |  |
| CU-017 | Customer | Shop list | 390px | Open `/t/food` with a serviceable pincode | Shop cards list with name, ETA, safety badge; long names wrap |  | Not Tested |  |
| CU-018 | Customer | Shop list | 430px | Open `/t/food` with a serviceable pincode | Shop cards list with name, ETA, safety badge; long names wrap |  | Not Tested |  |
| CU-019 | Customer | Shop list | 768px | Open `/t/food` with a serviceable pincode | Shop cards list with name, ETA, safety badge; long names wrap |  | Not Tested |  |
| CU-020 | Customer | Shop list | 1024px | Open `/t/food` with a serviceable pincode | Shop cards list with name, ETA, safety badge; long names wrap |  | Not Tested |  |
| CU-021 | Customer | Shop list | 1440px | Open `/t/food` with a serviceable pincode | Shop cards list with name, ETA, safety badge; long names wrap |  | Not Tested |  |
| CU-022 | Customer | Shop list | 360px | Pincode not serviceable | API `reason` shown, no error screen |  | Not Tested |  |
| CU-023 | Customer | Shop list | 390px | Pincode not serviceable | API `reason` shown, no error screen |  | Not Tested |  |
| CU-024 | Customer | Shop list | 430px | Pincode not serviceable | API `reason` shown, no error screen |  | Not Tested |  |
| CU-025 | Customer | Shop list | 390px | Type in shop search | List filters; empty result shows a message |  | Not Tested |  |
| CU-026 | Customer | Shop list | 1440px | Type in shop search | List filters; empty result shows a message |  | Not Tested |  |
| CU-027 | Customer | Filters | 390px | Look for filter / sort controls | Filters available (today: text search only, expected Fail until built) |  | Not Tested |  |
| CU-028 | Customer | Filters | 1440px | Look for filter / sort controls | Filters available (today: text search only, expected Fail until built) |  | Not Tested |  |
| CU-029 | Customer | Shop menu | 360px | Open a shop menu | Sticky category chips, items, `CartBar` after adding |  | Not Tested |  |
| CU-030 | Customer | Shop menu | 390px | Open a shop menu | Sticky category chips, items, `CartBar` after adding |  | Not Tested |  |
| CU-031 | Customer | Shop menu | 430px | Open a shop menu | Sticky category chips, items, `CartBar` after adding |  | Not Tested |  |
| CU-032 | Customer | Shop menu | 768px | Open a shop menu | Sticky category chips, items, `CartBar` after adding |  | Not Tested |  |
| CU-033 | Customer | Shop menu | 1024px | Open a shop menu | Sticky category chips, items, `CartBar` after adding |  | Not Tested |  |
| CU-034 | Customer | Shop menu | 1440px | Open a shop menu | Sticky category chips, items, `CartBar` after adding |  | Not Tested |  |
| CU-035 | Customer | Shop menu | 360px | Add item with sizes / add-ons | Options sheet opens, focus moves into it, price from the server |  | Not Tested |  |
| CU-036 | Customer | Shop menu | 390px | Add item with sizes / add-ons | Options sheet opens, focus moves into it, price from the server |  | Not Tested |  |
| CU-037 | Customer | Shop menu | 430px | Add item with sizes / add-ons | Options sheet opens, focus moves into it, price from the server |  | Not Tested |  |
| CU-038 | Customer | Shop menu | 1440px | Add item with sizes / add-ons | Options sheet opens, focus moves into it, price from the server |  | Not Tested |  |
| CU-039 | Customer | Quick category | 360px | Open a category | Grid of square cards, steppers work |  | Not Tested |  |
| CU-040 | Customer | Quick category | 390px | Open a category | Grid of square cards, steppers work |  | Not Tested |  |
| CU-041 | Customer | Quick category | 430px | Open a category | Grid of square cards, steppers work |  | Not Tested |  |
| CU-042 | Customer | Quick category | 768px | Open a category | Grid of square cards, steppers work |  | Not Tested |  |
| CU-043 | Customer | Quick category | 1024px | Open a category | Grid of square cards, steppers work |  | Not Tested |  |
| CU-044 | Customer | Quick category | 1440px | Open a category | Grid of square cards, steppers work |  | Not Tested |  |
| CU-045 | Customer | Search | 360px | Search `milk`, then a word with no results | Results grid; no-result state with help |  | Not Tested |  |
| CU-046 | Customer | Search | 390px | Search `milk`, then a word with no results | Results grid; no-result state with help |  | Not Tested |  |
| CU-047 | Customer | Search | 1024px | Search `milk`, then a word with no results | Results grid; no-result state with help |  | Not Tested |  |
| CU-048 | Customer | Item sheet | 360px | Open `?item=` from a card, close with Back | Sheet opens; browser Back closes it, page stays |  | Not Tested |  |
| CU-049 | Customer | Item sheet | 390px | Open `?item=` from a card, close with Back | Sheet opens; browser Back closes it, page stays |  | Not Tested |  |
| CU-050 | Customer | Item sheet | 430px | Open `?item=` from a card, close with Back | Sheet opens; browser Back closes it, page stays |  | Not Tested |  |
| CU-051 | Customer | Cart | 360px | Change quantity, remove the last item | Quote refreshes; empty cart state with a way back |  | Not Tested |  |
| CU-052 | Customer | Cart | 390px | Change quantity, remove the last item | Quote refreshes; empty cart state with a way back |  | Not Tested |  |
| CU-053 | Customer | Cart | 430px | Change quantity, remove the last item | Quote refreshes; empty cart state with a way back |  | Not Tested |  |
| CU-054 | Customer | Cart | 768px | Change quantity, remove the last item | Quote refreshes; empty cart state with a way back |  | Not Tested |  |
| CU-055 | Customer | Cart | 1024px | Change quantity, remove the last item | Quote refreshes; empty cart state with a way back |  | Not Tested |  |
| CU-056 | Customer | Cart | 1440px | Change quantity, remove the last item | Quote refreshes; empty cart state with a way back |  | Not Tested |  |
| CU-057 | Customer | Cart | 390px | Below the minimum order / free delivery | Shortfall and 'add ₹X for free delivery' from the quote |  | Not Tested |  |
| CU-058 | Customer | Cart | 1440px | Below the minimum order / free delivery | Shortfall and 'add ₹X for free delivery' from the quote |  | Not Tested |  |
| CU-059 | Customer | Checkout | 360px | Choose an address in the sheet, place COD order | Address sheet works; order opens tracking |  | Not Tested |  |
| CU-060 | Customer | Checkout | 390px | Choose an address in the sheet, place COD order | Address sheet works; order opens tracking |  | Not Tested |  |
| CU-061 | Customer | Checkout | 430px | Choose an address in the sheet, place COD order | Address sheet works; order opens tracking |  | Not Tested |  |
| CU-062 | Customer | Checkout | 768px | Choose an address in the sheet, place COD order | Address sheet works; order opens tracking |  | Not Tested |  |
| CU-063 | Customer | Checkout | 1024px | Choose an address in the sheet, place COD order | Address sheet works; order opens tracking |  | Not Tested |  |
| CU-064 | Customer | Checkout | 1440px | Choose an address in the sheet, place COD order | Address sheet works; order opens tracking |  | Not Tested |  |
| CU-065 | Customer | Address selection | 360px | Add a new address with current location | Pincode / city filled; 16px inputs, no zoom |  | Not Tested |  |
| CU-066 | Customer | Address selection | 390px | Add a new address with current location | Pincode / city filled; 16px inputs, no zoom |  | Not Tested |  |
| CU-067 | Customer | Address selection | 430px | Add a new address with current location | Pincode / city filled; 16px inputs, no zoom |  | Not Tested |  |
| CU-068 | Customer | Order tracking | 360px | Open an active order | Server status band and steps; cancel only when `canCancel` |  | Not Tested |  |
| CU-069 | Customer | Order tracking | 390px | Open an active order | Server status band and steps; cancel only when `canCancel` |  | Not Tested |  |
| CU-070 | Customer | Order tracking | 430px | Open an active order | Server status band and steps; cancel only when `canCancel` |  | Not Tested |  |
| CU-071 | Customer | Order tracking | 768px | Open an active order | Server status band and steps; cancel only when `canCancel` |  | Not Tested |  |
| CU-072 | Customer | Order tracking | 1024px | Open an active order | Server status band and steps; cancel only when `canCancel` |  | Not Tested |  |
| CU-073 | Customer | Order tracking | 1440px | Open an active order | Server status band and steps; cancel only when `canCancel` |  | Not Tested |  |
| CU-074 | Customer | Order history | 360px | Open `/orders` with and without orders | Active / past lists; empty state |  | Not Tested |  |
| CU-075 | Customer | Order history | 768px | Open `/orders` with and without orders | Active / past lists; empty state |  | Not Tested |  |
| CU-076 | Customer | Order history | 1440px | Open `/orders` with and without orders | Active / past lists; empty state |  | Not Tested |  |
| CU-077 | Customer | Mobile navigation | 360px | Reach Orders and Profile from Home | Reachable in at most 2 taps (today: header drawer only) |  | Not Tested |  |
| CU-078 | Customer | Mobile navigation | 390px | Reach Orders and Profile from Home | Reachable in at most 2 taps (today: header drawer only) |  | Not Tested |  |
| CU-079 | Customer | Mobile navigation | 430px | Reach Orders and Profile from Home | Reachable in at most 2 taps (today: header drawer only) |  | Not Tested |  |
| CU-080 | Customer | Touch | 360px | Tap buttons, steppers, chips | Targets at least 44px; no gray tap flash; press feedback |  | Not Tested |  |
| CU-081 | Customer | Touch | 390px | Tap buttons, steppers, chips | Targets at least 44px; no gray tap flash; press feedback |  | Not Tested |  |
| CU-082 | Customer | Touch | 430px | Tap buttons, steppers, chips | Targets at least 44px; no gray tap flash; press feedback |  | Not Tested |  |
| CU-083 | Customer | Touch | 390px | Fixed bars on an iPhone with a home indicator | `CartBar` / `PayBar` clear the home indicator (needs `viewport-fit=cover`) |  | Not Tested |  |
| CU-084 | Customer | Profile | 390px | Open `/profile`, edit name | Saves; message shown |  | Not Tested |  |
| CU-085 | Customer | Profile | 1440px | Open `/profile`, edit name | Saves; message shown |  | Not Tested |  |
| CU-086 | Customer | Become a partner | 390px | Open `/become-a-partner` signed out and signed in | Signed-out prompt; checklist when an application exists |  | Not Tested |  |
| CU-087 | Customer | Become a partner | 1440px | Open `/become-a-partner` signed out and signed in | Signed-out prompt; checklist when an application exists |  | Not Tested |  |
| CU-088 | Customer | Auth | 360px | Login, sign-up, forgot password screens | Sign in button above the fold at 360x640; no overflow |  | Not Tested |  |
| CU-089 | Customer | Auth | 768px | Login, sign-up, forgot password screens | Sign in button above the fold at 360x640; no overflow |  | Not Tested |  |
| CU-090 | Customer | Auth | 1440px | Login, sign-up, forgot password screens | Sign in button above the fold at 360x640; no overflow |  | Not Tested |  |
