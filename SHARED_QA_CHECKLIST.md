# Shared QA checklist

Checks that apply to every portal.

Status: **Not Tested** unless the case was actually run. Totals: 27 cases, 1 Pass, 0 Fail, 26 Not Tested.
Run against `localhost:3000` with the backend on Neon `dev`. Also try intermediate widths (e.g. 600, 900, 1280) when a layout breakpoint is near.

| Test ID | Portal | Screen | Viewport | Scenario | Expected | Actual | Status | Notes |
|---|---|---|---|---|---|---|---|---|
| SH-001 | Shared | Authentication | 390px | Sign in with email, sign out, Google sign-in | Lands on the account's home or the page it came from |  | Not Tested |  |
| SH-002 | Shared | Authentication | 1440px | Sign in with email, sign out, Google sign-in | Lands on the account's home or the page it came from |  | Not Tested |  |
| SH-003 | Shared | Authorization | 1440px | Customer opens `/admin`, partner opens `/admin`, admin opens `/partner` | Each goes to its own home; super admin opens all |  | Not Tested |  |
| SH-004 | Shared | Routing | 390px | Unknown path in each portal | Page not found with a link to the portal home |  | Not Tested |  |
| SH-005 | Shared | Routing | 1440px | Unknown path in each portal | Page not found with a link to the portal home | `/admin/dashboard` shows Page not found with 'Go to the admin dashboard' | Pass | Admin portal only; other portals not tested |
| SH-006 | Shared | Routing | 1440px | Legacy `/seller/orders` and `/admin/sellers` | Redirect to `/partner/orders` and `/admin/partners` |  | Not Tested |  |
| SH-007 | Shared | Design consistency | 390px | Compare buttons, badges, cards across portals | Same tokens and status colours |  | Not Tested |  |
| SH-008 | Shared | Design consistency | 1440px | Compare buttons, badges, cards across portals | Same tokens and status colours |  | Not Tested |  |
| SH-009 | Shared | Accessibility | 390px | Colour contrast in light and dark | WCAG AA for text and controls |  | Not Tested |  |
| SH-010 | Shared | Accessibility | 1440px | Colour contrast in light and dark | WCAG AA for text and controls |  | Not Tested |  |
| SH-011 | Shared | Accessibility | 390px | Screen reader names on icon buttons | Every icon button has a name |  | Not Tested |  |
| SH-012 | Shared | Accessibility | 1440px | Screen reader names on icon buttons | Every icon button has a name |  | Not Tested |  |
| SH-013 | Shared | Error handling | 390px | Stop the backend and reload | Readable error with retry, no blank screen |  | Not Tested |  |
| SH-014 | Shared | Error handling | 1440px | Stop the backend and reload | Readable error with retry, no blank screen |  | Not Tested |  |
| SH-015 | Shared | Loading states | 390px | Slow 3G throttle on main screens | Skeletons match final layout |  | Not Tested |  |
| SH-016 | Shared | Loading states | 1440px | Slow 3G throttle on main screens | Skeletons match final layout |  | Not Tested |  |
| SH-017 | Shared | Empty states | 390px | New account with no orders / no store | Empty state with a next step |  | Not Tested |  |
| SH-018 | Shared | Empty states | 1440px | New account with no orders / no store | Empty state with a next step |  | Not Tested |  |
| SH-019 | Shared | Keyboard | 1440px | Tab, Shift+Tab, Esc, Enter through dialogs | Focus visible, trapped in dialogs, returns on close |  | Not Tested |  |
| SH-020 | Shared | Console errors | 390px | Open main screens of each portal | No errors except the known Udhari 503 |  | Not Tested |  |
| SH-021 | Shared | Console errors | 1440px | Open main screens of each portal | No errors except the known Udhari 503 |  | Not Tested |  |
| SH-022 | Shared | Layout shifts | 390px | Load main screens on a slow connection | No visible jumps; CLS under 0.1 |  | Not Tested |  |
| SH-023 | Shared | Layout shifts | 1440px | Load main screens on a slow connection | No visible jumps; CLS under 0.1 |  | Not Tested |  |
| SH-024 | Shared | Animation performance | 390px | Open sheets, drawers, toasts on a mid phone | No dropped frames (Performance panel) |  | Not Tested |  |
| SH-025 | Shared | Reduced motion | 390px | Turn on reduced motion, repeat the above | No keyframes or slides; state changes still visible |  | Not Tested |  |
| SH-026 | Shared | Reduced motion | 1440px | Turn on reduced motion, repeat the above | No keyframes or slides; state changes still visible |  | Not Tested |  |
| SH-027 | Shared | Toasts | 390px | Trigger two toasts within 3 s | Second toast stays its full time |  | Not Tested |  |
