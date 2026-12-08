# FRAME

## Status

Project: OSai website and authenticated hub
Version: 1.0
Last Updated: 2026-12-08

## Frame Strategy

Primary navigation model: Persistent left navigation for authenticated desktop experiences, transformed into an off-canvas drawer on smaller screens.
Desktop model: Left Nav
Tablet model: Inherits the mobile drawer behavior at the existing 780 px breakpoint.
Mobile model: Slide-Out Drawer with a compact top bar.

## Breakpoints

Desktop: Above 780 px
Tablet: 521–780 px
Mobile: Up to 520 px

## F01 — Desktop Frame

Status: Approved and implemented
Route: `/member/*`
Frame Option: Left Nav
Navigation: Fixed 252 px left sidebar; menu content remains unchanged pending the user's next navigation update.
Header: Page title headers pin when they reach 5 px below the top of the member content viewport. Composite administrator title-and-tab headers pin as one region.
Utility Areas: Existing page-specific secondary headers, notices, toolbars, and controls remain contextual and scroll with page content.
Content Viewport: Full-width member content using the existing authenticated-page gutters.
Scrolling: Page scroll.
Padding and Gaps: Existing route-specific spacing is preserved.
Structural Dimensions: 252 px desktop sidebar; 5 px sticky page-header offset.
Notes: The persistent page header has an opaque white background and a stacking level below the member top bar.

## F02 — Tablet Frame

Status: Approved and implemented
Route: `/member/*`
Frame Option: Mobile-derived Slide-Out Drawer
Navigation: Existing off-canvas drawer behavior at 780 px and below.
Header: Existing 72 px member top bar remains pinned. Page title headers pin 5 px below it, at a 77 px top offset.
Utility Areas: Contextual and scrolling.
Content Viewport: Full width.
Scrolling: Page scroll.
Padding and Gaps: Existing tablet spacing is preserved.
Structural Dimensions: 72 px top bar; 77 px page-header offset.
Notes: No menu-content changes are included in this frame revision.

## F03 — Mobile Frame

Status: Approved and implemented
Route: `/member/*`
Frame Option: Slide-Out Drawer
Navigation: Existing off-canvas drawer opened from the member top bar.
Header: Existing 72 px member top bar remains pinned. Page title headers pin 5 px below it, at a 77 px top offset.
Utility Areas: Contextual and scrolling.
Content Viewport: Full width.
Scrolling: Page scroll.
Padding and Gaps: Existing mobile spacing is preserved.
Structural Dimensions: 72 px top bar; 77 px page-header offset.
Notes: No menu-content changes are included in this frame revision.

## Locked Decisions

- Member page title headers remain visible while their page content scrolls.
- The pinned header sits 5 px below the applicable top boundary or mobile member bar.
- The current member navigation and responsive breakpoint remain unchanged in this revision.

## Open Decisions

- Member menu content and ordering will be provided in a subsequent update.

## Dependencies

- The member shell and page-header components in `src/App.tsx`.
- Authenticated frame and responsive rules in `src/styles.css`.

## Change History

### 2026-12-08

- Established the existing authenticated desktop, tablet, and mobile frame models.
- Added pinned member page headers with a 5 px clearance from the applicable top boundary.
