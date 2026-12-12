# KosUNNES — Manual QA Checklist

Run the static checks first:

```bash
node scripts/verify-project.js
```

The script uses only Node.js built-in modules. It checks JavaScript syntax, CSS brace balance, duplicate static HTML IDs, local script/stylesheet references, and the load order of the experience motion module.

## Viewport checks

Use browser responsive mode at 360px, 390px, 768px, 1024px, and 1440px.

- [ ] No horizontal page overflow except intentionally scrollable comparison/admin tables and thumbnail strips.
- [ ] Mobile navbar opens, closes from its close button, closes after an outside click, closes with Escape, and resets when viewport grows above tablet width.
- [ ] Home hero, area tabs, search fields, and quick filters remain usable without clipping.
- [ ] Search result toolbar, grid/list mode, active-filter chips, filter sheet, compare bar, and dialogs fit the viewport.
- [ ] Detail gallery thumbnails can be scrolled/tapped; sticky booking actions do not cover page content or device safe areas.
- [ ] Booking form fields and summary stack in a readable order.
- [ ] History cards, chat composer, admin sidebar, owner workspace, and admin tables remain usable.

## Functional regression

- [ ] Search by keyword and area; apply and remove individual filters; reset all filters.
- [ ] Sort results and switch grid/list modes.
- [ ] Add/remove a favorite and confirm the same kos reflects that state in every visible card and the navbar badge.
- [ ] Select two or three kos to compare; verify the disabled state below two and the maximum-selection guard.
- [ ] Open/close quick view and comparison with the close button, backdrop, and Escape; verify focus returns to the trigger.
- [ ] Open a detail page, browse gallery images, and verify the availability count matches the displayed data.
- [ ] Exercise the booking review and confirmation path with test data; verify stock/price validation and the existing WhatsApp handoff.
- [ ] Check student, admin, and owner routes with their respective test accounts; verify role-specific navigation and data boundaries.

## Keyboard and accessibility

- [ ] Complete the primary flows using Tab, Shift+Tab, Enter, Space, and Escape.
- [ ] Focus indicators remain visible on links, buttons, fields, tabs, and filter controls.
- [ ] Dialog focus stays inside while open and returns to its trigger after close.
- [ ] Turn on `prefers-reduced-motion: reduce`; key information and controls remain visible and usable.
- [ ] Check text zoom at 200% and ensure labels, validation messages, and action buttons do not overlap.

## Browser console

- [ ] No uncaught JavaScript errors while loading each role's pages.
- [ ] No missing local CSS/JS files or broken property illustration assets.
- [ ] No warnings about duplicate element IDs on rendered pages.

Record the browser, viewport, account role, and reproduction steps for every failure. Do not use production accounts or real customer data during regression tests.
