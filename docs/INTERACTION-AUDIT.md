# KosUNNES — Interaction audit & implementation plan

## Baseline reviewed
- Repository: \`renadadanukaryadi-max/kos-unnes\`
- Baseline: \`main\` at \`c0d06c6180a96e537610301f6ae6fe359e3149f0\`
- Architecture: HTML5, CSS3, Vanilla JavaScript, browser \`localStorage\`.

## Existing interaction inventory
| Area | Existing behavior found in source | Gap / next improvement |
|---|---|---|
| Home | Hero form navigates to search; Top 3 ads and area guide render from stored data; favorites bind to cards | Add keyboard-accessible live suggestions, clear control, scroll progress |
| Search | URL-backed filters, live filtering, sorting, mobile filter collapse, result count, reset | Add removable active-filter chips, price range slider, grid/list, compare and quick view after mapping existing contracts |
| Property cards | Shared renderer, favorite binding, detail links | Verify actions and add consistent touch feedback |
| Detail | Property information and booking entry are rendered by page module | Audit gallery keyboard/swipe and sticky/mobile booking |
| Booking | Validation, summary, storage, WhatsApp handoff, status logic | Improve step feedback without changing storage keys or WhatsApp contract |
| Student | Favorites, history, cancellation, chat modules exist | Verify visual states, keyboard behavior, unread semantics |
| Admin | Role-guarded dashboards and CRUD/booking modules exist | Improve table search/sort and modal workflows incrementally |
| Owner | Owner-scoped room updates, confirmation, room logs | Preserve ownership/bounds checks; improve form feedback |

## Architecture constraints
- This is a local prototype, not a multi-device service. Data is isolated to each browser/device.
- Do not change \`AppStorage.KEYS\`, role names, route paths, booking status values, or module APIs as part of visual improvements.
- Authentication and authorization are client-side in this prototype; frontend role checks are not production security.
- Search history has no dedicated key/module and is not fabricated.
- Payment processing and email delivery are not implemented; preserve the manual WhatsApp handoff.

## Implementation slice
1. Shared motion tokens and restrained card/touch states.
2. Homepage autocomplete from current kos data: clear control, keyboard arrows, Enter selection, Escape, pointer dismissal.
3. Back-to-top control with an actual document scroll progress ring.
4. Keep existing data keys and business logic unchanged.

## Verification status
Source-level integration only. Browser tests across student/admin/owner roles, responsive viewports, and console checks remain necessary before full acceptance.
