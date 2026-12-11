# FRAME

## Status

Project: OSai website and authenticated hub
Version: 1.6
Last Updated: 2026-12-11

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
Header: The complete page header pins at the top of the member content viewport and remains locked horizontally when wide body content scrolls. It spans the full member frame while preserving the page's left and right inner margins. It includes the page title, its horizontal information row and divider, and 5 px of white clearance below the divider. Composite administrator title-and-tab headers pin as one region.
Utility Areas: Existing page-specific secondary headers, notices, toolbars, and controls remain contextual and scroll with page content.
Content Viewport: Full-width member content using the existing authenticated-page gutters.
Scrolling: Page scroll.
Padding and Gaps: Existing route-specific spacing is preserved.
Structural Dimensions: 252 px desktop sidebar; 0 px sticky page-header offset; 5 px clearance below the header divider.
Notes: The persistent page header has an opaque white background and a stacking level below the member top bar.

## F02 — Tablet Frame

Status: Approved and implemented
Route: `/member/*`
Frame Option: Mobile-derived Slide-Out Drawer
Navigation: Existing off-canvas drawer behavior at 780 px and below.
Header: Existing 72 px member top bar remains pinned. The complete page header pins immediately below it at a 72 px top offset and includes the title, horizontal information row and divider, and 5 px of white clearance below the divider.
Utility Areas: Contextual and scrolling.
Content Viewport: Full width.
Scrolling: Page scroll.
Padding and Gaps: Existing tablet spacing is preserved.
Structural Dimensions: 72 px top bar; 72 px page-header offset; 5 px clearance below the header divider.
Notes: No menu-content changes are included in this frame revision.

## F03 — Mobile Frame

Status: Approved and implemented
Route: `/member/*`
Frame Option: Slide-Out Drawer
Navigation: Existing off-canvas drawer opened from the member top bar.
Header: Existing 72 px member top bar remains pinned. The complete page header pins immediately below it at a 72 px top offset and includes the title, horizontal information row and divider, and 5 px of white clearance below the divider.
Utility Areas: Contextual and scrolling.
Content Viewport: Full width.
Scrolling: Page scroll.
Padding and Gaps: Existing mobile spacing is preserved.
Structural Dimensions: 72 px top bar; 72 px page-header offset; 5 px clearance below the header divider.
Notes: No menu-content changes are included in this frame revision.

## Locked Decisions

- Complete member page headers remain visible while their page content scrolls.
- A complete page header includes its title, horizontal information row and divider, plus 5 px of white clearance below that divider.
- Pages without a labeled information row use a standard horizontal divider beneath the title; specialized editor headers join the same frozen region.
- The complete frozen-header treatment applies to member, client, and administrator roles on every authenticated page that has a page header.
- The pinned header sits at the desktop top boundary or immediately below the mobile member bar; the 5 px clearance belongs below its divider.
- Page headers remain stationary in both axes; horizontally wide body content scrolls beneath them without shortening or shifting the header.
- The current member navigation and responsive breakpoint remain unchanged in this revision.

## Open Decisions

- Member menu content and ordering will be provided in a subsequent update.

## Dependencies

- The member shell and page-header components in `src/App.tsx`.
- Authenticated frame and responsive rules in `src/styles.css`.

## Change History

### 2026-12-11

- Extended frozen page headers across the complete member frame while preserving their internal page margins.
- Locked page headers horizontally so wide directory tables can scroll without moving or shortening the header.

### 2026-12-08

- Established the existing authenticated desktop, tablet, and mobile frame models.
- Added pinned member page headers with a 5 px clearance from the applicable top boundary.
- Expanded the frozen region to include each page's horizontal information row and divider, plus 5 px of white clearance below the divider.
- Extended the complete frozen-header pattern to every authenticated page header and every application role, including standard-divider fallbacks and the Pulse posting editor.
- Aligned the Prospects page with the shared pattern by joining its directory, search, and add controls to the frozen title header.
- Normalized the Prospects information row to the shared 43 px header-row height so its horizontal divider aligns with other pages.
- Aligned Clients and Tools directory rows to the shared frozen-header geometry and removed Support's duplicate content divider.
