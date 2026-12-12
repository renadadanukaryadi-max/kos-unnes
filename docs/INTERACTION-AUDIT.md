# KosUNNES — Interaction & Motion Review

## Applied design skills
- \`animation-systems\`: state-led movement, restrained easing, consistent duration tokens, reduced-motion support, and keyboard feedback.
- \`editorial-service-booking\`: property imagery and information hierarchy lead the detail experience; booking is treated as a clear service flow with persistent context and operational states.
- \`no-ai-design-slop\`: no decorative metrics, fabricated reviews, fake payment state, generic glass effects, or actions that only appear clickable.

The active system uses deep teal (#062738), mineral teal (#00484F), controlled lime (#DDF06F), and sage/off-white neutrals. Pink and violet are excluded from active UI styling. Primary actions use solid mineral teal (not multi-stop pink/yellow gradients). Manrope establishes a contemporary product UI hierarchy, with Inter for dense supporting text. The experience layer removes the serif-led editorial treatment and floating capsule nav that did not fit the product direction.

## Existing behavior preserved
- HTML5, CSS3, Vanilla JavaScript ES6+.
- Existing localStorage keys, roles, route paths, booking status values, and module APIs.
- Student, admin, and owner workflows.
- Booking storage and WhatsApp Admin handoff; no online payment flow added.
- Owner room availability updates and room-change history.
- AppSync/localStorage tab synchronization only. This prototype does not provide cloud or cross-device synchronization.

## Property discovery and detail refinement
- Property cards now prioritize location/distance, a short real description, up to three actual facility labels, review data only when a positive review count exists, and an availability meter derived from kamarTersedia/totalKamar.
- Cards use a focused image caption and clearer price/action footer. The listing renderer does not fabricate ratings when review fields are absent.
- Search grid/list modes keep the same card content and action hooks.
- Detail gallery includes an image position counter and explicit previous/next controls in addition to thumbnails, keyboard-accessible lightbox and touch swipe.
- The booking panel shows an accessible availability progress meter based on current room counts before the booking action.
- No booking/payment logic or room data has been changed.

## Visual system and experience refresh
- Homepage discovery hero uses a high-contrast split layout, animated copy sequence, and an interactive six-area selector. Selecting an area updates its live catalogue count, nearest campus gate, estimated travel time, rent range, and search CTA from the existing datasets.
- Search remains connected to the existing query/URL flow; hero controls retain their IDs and event handlers.
- Shared `css/experience.css` and `js/modules/experience-motion.js` load after the existing interaction layer on all 18 HTML pages.
- Navigation, actions, property cards, filters, booking forms, chat, and admin/owner workspaces share the Manrope/Inter, teal/lime/sage system.
- Current property illustration assets are flat SVG placeholders, not real property photography; visual authenticity is limited until real kos/room photos are supplied.

## Interaction implementation
| Area | Implemented behavior |
|---|---|
| Home | Editorial asymmetric discovery hero, area navigator with live catalog counts and real area distance data, dataset-backed autocomplete, clear action, keyboard suggestions, Top 3 scroll-snap carousel, real kos count, scroll progress and back-to-top |
| Search | URL-backed real-time filters, min/max price range, dynamic location chips, removable filter chips, grid/list, empty state, quick preview, comparison capped at three, mobile filter sheet with apply/close and focus handling |
| Property cards | Favorite, detail navigation, tactile feedback, quick view and compare actions on Top 3, search, favorite and related-property cards; actions sit in the information area rather than over the property photo |
| Detail | Gallery thumbnails, lightbox keyboard/swipe, touch swipe on the gallery, facility tabs with keyboard navigation, native rules accordion, related kos from the existing data set, sticky/mobile booking CTA |
| Booking | Existing two-stage data/review flow, inline validation, live estimate, preserved draft on return, fresh stock/price check before creating the booking, existing WhatsApp handoff |
| Student chat | Message search, Enter-to-send, Shift+Enter newline, character count, auto-scroll, quick prompts, unread state based on the thread counter |
| Admin chat | Conversation search, message search, Enter-to-send, Shift+Enter newline, character count, auto-scroll, unread state based on the actual user unread counter |
| Admin dashboard | Existing live statistics plus a six-month booking trend calculated only from valid booking creation timestamps; booking management supports search, status filter and sort by date, amount or name |
| Owner | Existing owner-scoped plus/minus/direct room input, bounds validation, confirmation, and history remain in place |

## Motion and accessibility
- Shared motion uses the existing design-token system and transform/opacity where appropriate.
- The new area navigator responds to pointer, keyboard focus, and touch; hover changes are limited to surface feedback and a small arrow movement.
- The homepage hero uses a short staged entrance; it does not rely on perpetual animation, parallax, autoplay, or hidden-at-rest content.
- Reduced motion is respected.
- Scroll reveal is progressive enhancement: content is visible by default and is hidden for reveal only after IntersectionObserver successfully initializes.
- Native disclosure/slider/checkbox controls are retained where they offer better keyboard and assistive-technology behavior.
- Dialogs return focus and contain keyboard focus while open.

## Explicit prototype limitations
- Compare selections outside the search page exist only in the current page session and are not stored in localStorage.
- Search history is not stored by the current app, so no fake search history is shown.
- Chat “delivered” and “read” states are not asserted; only the available local unread counters are used.
- WhatsApp remains the confirmation handoff; there is no online payment integration.
- Availability and chat synchronization are local to supported browser storage and tabs, not cloud or other devices.
- Authentication and role checks remain client-side prototype behavior and are not production security.


## Stage 3 — interaction feedback and state clarity
- Favorite changes now update every visible card button for the same kos, including `aria-pressed`, the descriptive `aria-label`, and the tooltip; the clicked heart receives a short pulse.
- Compare controls expose descriptive accessible labels and selected state consistently. Successful compare toggles receive a restrained press pulse; failed max-selection attempts do not animate as if they succeeded.
- Search result counts are announced politely to assistive technology and receive a brief count-change cue only when the count actually changes. The no-results state has a short entrance transition.
- Quick-view and comparison dialogs prevent background page scrolling while open; their existing Escape handling, focus trap, and focus restoration remain in place.
- Dialog surfaces, chips, and controls use short opacity/transform feedback with reduced-motion overrides. No booking, payment, availability, storage-key, or route behavior was changed.


## Stage 4 — mobile and responsive refinement
- Mobile navigation now synchronizes its expanded state, accessible label, menu/close icon, and page overlay. It closes on Escape, outside click, route navigation, and when returning to desktop width.
- Breakpoint refinements cover the home discovery hero, quick filters, result toolbar, filter bottom sheet, list-mode cards, detail booking sidebar, sticky booking CTA, booking summary/form, history cards, compare/quick-view sheets, and admin table overflow.
- Safe-area insets are applied to the bottom filter action area and sticky booking bar; long touch-scroll regions use contained momentum scrolling.
- Small viewports down to 360px receive narrower card actions, area selector and sticky CTA sizing. Hover-only lift/zoom behavior is disabled on coarse pointers to avoid sticky hover states.
- No route, storage, booking, authentication, room-availability or WhatsApp business logic was changed.


## Stage 5 — quality hardening and repeatable QA
- Added `scripts/verify-project.js`, a dependency-free Node.js static verifier. It checks JavaScript syntax, CSS brace balance, duplicate static HTML IDs, missing local script/stylesheet references, and the load order of `experience-motion.js` relative to `interactions.js` on pages using `experience.css`.
- Added `docs/MANUAL-QA-CHECKLIST.md` for viewport, functional regression, keyboard/accessibility, role-specific workflow, and browser-console checks.
- Run the static verifier from the repository root with `node scripts/verify-project.js`.
- The verifier source passes a syntax parse after removing its CLI shebang for the parser check. Full execution against the user's local working copy and browser regression are still pending; results must be read from the user's local run.

## Verification status
- JavaScript syntax checks for 12 affected modules: passed.
- Static DOM-ID checks for search, student chat, admin chat, and admin dashboard: passed. Booking confirmation IDs are generated dynamically when the review step is rendered.
- Shared interaction stylesheet/module references are present on all 18 HTML pages.
- `css/experience.css` is loaded after interaction styles and `js/modules/experience-motion.js` after the shared interaction module on all 18 HTML pages; Manrope is loaded alongside Inter.
- The area selector uses semantic tabs with Arrow/Home/End keyboard navigation and preserves focus across selection changes.
- The homepage retains its original search form IDs, live catalogue count, Top 3 ad mount, and area-guide table mount. The area chooser reads counts from the existing catalogue.
- CSS brace-balance checks passed for the global token sheet, shared interaction layer, components, pages, navbar and admin styles.
- Legacy pink/violet and lilac combinations were removed from the active shared theme and relevant component declarations.
- Source checks confirm the fresh-stock/price booking guard, real unread-counter names, and chart aggregation from valid booking timestamps.
- Stage 3 JavaScript syntax checks (`js/main.js`, `js/pages/cari-kos.js`) and Stage 4 navigation syntax check (`js/modules/navbar.js`): passed.
- CSS brace-balance checks across nine stylesheets (`style.css`, `components.css`, `pages.css`, `navbar.css`, `admin.css`, `chat.css`, `interactions.css`, `responsive.css`, and `experience.css`): passed.
- Responsive source checks confirm mobile nav state/ARIA synchronization, Escape/outside-click/desktop-resize dismissal, safe-area padding, coarse-pointer hover suppression, and reduced-motion overrides.
- Browser interaction testing at desktop/tablet/mobile widths, console checks, and full student/admin/owner regression testing have not been performed in this environment. Do not treat the work as production-ready until those tests are completed.
