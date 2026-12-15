# FRAME

## Status

Project: OSai website and authenticated hub
Version: 1.12
Last Updated: 2026-12-15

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

## F04 — Directory Body Subheaders

Status: Approved and implemented
Routes: `/member/admin-prospects` and every Directory view and detail route
Applies To: Contact, Pipeline, Team, Network, Tasks, Calendar, and Contact Detail

Placement:

- A body subheader is the column-heading row for a sortable list, the stage-heading row for Pipeline, the calendar control/weekday heading region, or the contact identity row on Contact Detail.
- The body subheader appears immediately before the first related data row, card, stage content, or calendar cell. No data may render above its subheader.
- Scrolling action buttons and summary tiles appear before the body subheader. They scroll out of view and never become part of the sticky region.

Sticky behavior:

- The body subheader scrolls normally until it reaches the bottom of the complete frozen page header plus its 5 px clearance.
- At that boundary it remains frozen while its related body content continues to scroll.
- On desktop the sticky body boundary is `123 px`: the approved `75 px` title region plus `43 px` information row plus `5 px` clearance.
- The page, not a horizontally scrolling table wrapper, is the vertical sticky reference. A horizontal containment change must not create a new vertical scroll container around a sticky subheader.
- Pipeline stage headings and Calendar weekday headings follow the same rule. Calendar controls may form an additional frozen row directly above weekday headings.
- Contact Detail keeps its contact identity subheader, including the contact name row, frozen at this boundary.

Horizontal frame boundary:

- The page header, its divider, scrolling action area, summary tiles, body subheader, and page content share the same right boundary: `40 px` from the member-frame edge on desktop.
- No element may widen the document or introduce page-level horizontal scrolling.
- Wide data may use an internal horizontal treatment only when that treatment preserves the body subheader's placement and sticky behavior.
- Summary tiles and action buttons never move horizontally with wide data.

Verification requirements:

- At initial load, the body subheader precedes the first data row or card.
- After vertical scrolling, the body subheader sits directly beneath the frozen page header without a gap, overlap, or intervening data row.
- `document.documentElement.scrollWidth` equals the viewport width on every Directory view.
- The right edge of the page header, divider, summary tiles, body subheader, and body content is exactly 40 px inside the member-frame edge on desktop.
- These checks are required after any change to member-frame width, padding, overflow, sticky positioning, tables, grids, or Directory page structure.

## F05 — Universal Authenticated Page Composition

Status: Approved and in implementation
Routes: Every `/member/*` route
Roles: Administrator, member, client, and authorized project or Team participant

Every authenticated page uses the same vertical composition demonstrated by Directory:

1. Page title
2. Page menu or contextual information row
3. Shared horizontal divider
4. Scrolling action-button space, whether populated or intentionally reserved
5. Five aligned summary tiles when the page has meaningful aggregate or relationship metrics
6. Body subheader immediately before the related data, cards, form group, board, or calendar content
7. Page content

The frame geometry is role-independent. Permission changes the available menu entries, actions, metrics, and records—not the title, divider, tile, subheader, margin, or sticky rules. Detail pages replace the create action with the applicable back or contextual action while retaining the same alignment. Pages without meaningful metrics do not invent tiles; their action area and body subheader still align to the shared frame.

Action controls use the Directory `+ Contact` geometry as the source of truth: `36 px` minimum height, `14 px` horizontal padding, `10 px` corner radius, `11 px` bold Manrope text, and a `14 px` icon. The rendered control begins `16 px` below the page-menu divider and ends `18 px` above the summary tiles. These rendered edge-to-edge distances are the invariant; page wrappers must compensate for their own padding rather than applying the Directory's internal margin values blindly. New page-specific create buttons must reuse these values rather than approximating them.

## Locked Decisions

- Complete member page headers remain visible while their page content scrolls.
- A complete page header includes its title, horizontal information row and divider, plus 5 px of white clearance below that divider.
- Pages without a labeled information row use a standard horizontal divider beneath the title; specialized editor headers join the same frozen region.
- The complete frozen-header treatment applies to member, client, and administrator roles on every authenticated page that has a page header.
- The pinned header sits at the desktop top boundary or immediately below the mobile member bar; the 5 px clearance belongs below its divider.
- Page headers remain stationary in both axes; horizontally wide body content scrolls beneath them without shortening or shifting the header.
- The current member navigation and responsive breakpoint remain unchanged in this revision.
- Directory body subheaders remain above their first data row and freeze beneath the complete page header; action buttons and summary tiles do not freeze.
- The desktop Directory frame uses one shared 40 px right boundary and never permits document-level horizontal scrolling.
- Every authenticated role uses the same page-title, menu-row, divider, action-space, summary-tile, and body-subheader geometry. Role-specific authorization changes content, never the frame.
- Every new feature and layout change must document and verify its behavior for administrators, members, clients, authorized project or Team participants, and unauthenticated users where applicable.
- Administrator **View As** is a read-only authorization preview, never account impersonation: the selected user supplies the role, relationships, memberships, and record visibility used by read requests, while the signed-in administrator remains the authenticated actor for every mutation, authorization decision, and audit event. Selecting a target does not enable the preview. The persistent sidebar toggle directly above Admin enables or disables it and remains available in both states. Enabling or disabling returns to Ideas and reloads all page data under the appropriate access context.
- Mutations made through profile-aware member APIs are rejected while View As is enabled. A preview may expose controls that exist for the selected role, but it cannot create or change records; the administrator must exit View As before performing work.
- Editable content fields throughout the authenticated application use the shared inline-edit contract: click the rendered value to edit, Enter or focus loss saves, Shift+Enter inserts a multiline break, Escape cancels, hover is light gray, and a successful save flashes green for one second. Separate Save and Cancel buttons are not used for ordinary field edits. Transactional submissions, governed requests, destructive actions, authentication changes, and legal acknowledgements retain explicit action controls.
- Idea Detail adds a five-column body subheader in this order: **Visibility, Participation, Industry, Category, SubCategory**. It scrolls to and freezes at the standard body-subheader boundary beneath the complete frozen page header. Visibility is a Private/Public dropdown for authorized owners and administrators but remains governed: administrator changes apply directly, member-owner changes become approval requests, and all other authorized viewers receive the same disabled dropdown. The other fields follow the shared inline-edit contract.
- The Idea Detail Summary content starts with an image tile beside Basic Brief, followed by a two-column Problem and Solution row. The same composition is shown read-only to authorized Team participants, clients, and public-idea viewers; unauthenticated users do not receive the authenticated detail workspace.

## Open Decisions

- Member menu content and ordering will be provided in a subsequent update.

## Dependencies

- The member shell and page-header components in `src/App.tsx`.
- Authenticated frame and responsive rules in `src/styles.css`.

## Change History

### 2026-12-15

- Added the administrator-only View As configuration tab and persistent sidebar toggle. Configuration saves a user-derived role without changing the current view; enabling the toggle previews that user's role, memberships, relationships, visible records, and navigation while preserving administrator identity for writes, authorization, audit attribution, and a visible escape control.
- Extended the Ideas main-page information row with the Ideas-only classification context **Industry / Category / SubCategory** for every role. These labels do not alter Project or Directory headers and do not imply that Project classifications are Idea classifications.
- Removed **Approvals** from the Ideas main-page information row across roles while preserving the underlying governed approval records and server authorization workflow.
- Standardized Idea Detail editing across Summary, Business Plan, and Financial Plan: ordinary fields now save on Enter or focus loss with Escape cancellation, gray hover, and a one-second green success flash; the page-level Save button was removed. Explicit lifecycle, participation, and investment-interest actions remain intentional transactions.
- Added the sticky Idea Detail identity subheader for governed Visibility plus editable Participation, Industry, Category, and SubCategory. Added durable idea image and classification fields, placed the image beside Basic Brief, and placed Problem beside Solution in the next row across every authorized role.
- Converted Idea Detail Visibility into a role-aware Private/Public dropdown. Administrators apply changes directly, member owners create approval requests in either direction, and non-editing roles see the same control disabled.
- Anchored the Idea Detail Basic Brief, Problem, and Solution content to the top-left in both display and edit states.

### 2026-12-14

- Standardized Project Details across roles: the actual idea/project name is the fixed page title, the role-appropriate pitch menu lives in the fixed page header, the All Projects action uses the shared outlined button schema, and the administrator-only Access item remains excluded from member navigation.
- Added the Project Details relationship summary in the fixed order Partners, Investors, Watching, Waitlist, and Users using project-linked aggregate records; moved Projects directly beneath Ideas in the primary navigation for every role.
- Project-detail action rows follow the same vertical contract as Directory: the action control begins `10px` below the fixed header divider and the summary-tile row begins `18px` below the action control. This applies to administrator, member, and client-visible project-detail states, including loading and empty states.
- The Project Details identity section does not repeat the project title already shown in the fixed page header. Across every role, access state, and both display and edit modes, the description is pinned to the exact top-left of the content column beside the image with no inherited margin, padding, flex expansion, or vertical centering; Industry / Category / Sub-Category remain anchored at its bottom. Editable overview fields follow the shared inline-save contract: click to edit, Enter or focus loss saves, Escape cancels, hover uses light gray, and a successful save flashes green for one second.
- Both administrator query-based project routes and member slug-based project routes use the same Project Details frame; the general Member Hub top bar must not render above or overlap the fixed project title on member detail routes.
- Every editable Project Details sub-page follows the same field-level contract as the overview: select the rendered field to edit, Enter or focus loss saves, Shift+Enter creates a multiline break, Escape cancels, hover is light gray, and a successful save flashes green for one second. Separate Save and Cancel buttons are not used. Destructive actions remain explicit. This applies to Timeline, Problem, Solution, Competition, Market, Traction, and Business Model; role and project authorization still determine whether the editing control exists.
- Hid Pulse and its navigation entry without deleting the route implementation. Ideas is now the first visible authenticated navigation item for every role; legacy Pulse URLs resolve to Ideas.
- Connected Ideas relationship tiles to durable idea/team relationships: Mine includes the record owner and `primary_owner` team role, while Partner includes authorized non-owner team membership. Converted projects remain in these tiles because they retain the same idea and Team relationship.
- Converted the Ideas catalog from cards to sortable rows with a sticky body subheader. The approved columns are Idea / Project, Stage, Owner, Visibility, Partners, Team, Investment, and Updated; relationship tiles filter the authorized set before column sorting is applied.
- Replaced the native **+ Idea** naming prompt with direct creation and navigation: the new private record starts as **Idea Title**, the Idea / Project Details title receives focus with its text selected, and authorized title editing follows the shared inline-save, Escape-cancel, hover, and one-second green save-flash contract across member and administrator roles.
- Promoted the Idea / Project Details section tabs into the frozen page header, renamed Overview to Summary, standardized the All Ideas action button, and added the established Partners, Investors, Watching, Waitlist, and Users relationship tiles using idea-level aggregates across roles.
- Assigned every Idea / Project Details section a durable `/member/ideas/{idea-id}/{section}` route so refresh, direct navigation, bookmarking, and browser history restore both the record and active section without weakening server authorization.
- Aligned the Idea / Project Details action and relationship summary to the standard vertical contract: the 36 px All Ideas action begins 10 px below the frozen divider, the 92 px relationship tiles begin 18 px below the action, and loading, member, and administrator states share the same geometry.
- Established Directory as the visual reference for every authenticated page and every application role.
- Added the universal authenticated-page composition and role-impact verification requirement.
- Documented the authoritative placement and sticky behavior for all Directory body subheaders.
- Locked action buttons and summary tiles as scrolling content above the body subheader.
- Locked the 40 px desktop right boundary across headers, dividers, tiles, subheaders, and body content.
- Added regression checks for vertical sticky references and page-level horizontal overflow.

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
