---
title: Member Idea and Venture Lifecycle
status: approved
owner: Product
last_updated: 2026-12-15
---

# Member Idea and Venture Lifecycle

## Outcome

Members can originate an idea, develop it into a business and project, form a team, invite participation, prepare its financial model, publish an approved basic brief, and collect non-binding participation or investment interest. Administrator approval remains the final boundary for every non-administrator request that expands visibility, team access, project status, or investment readiness.

## Lifecycle

```mermaid
flowchart LR
  MEMBER[Approved Member] --> IDEA[Private Idea]
  IDEA --> TEAM[Owner-led Team]
  IDEA --> PLAN[Business Plan]
  IDEA --> FINANCE[Financial Development]
  IDEA --> PROJECTREQ[Project Conversion Request]
  PROJECTREQ --> ADMIN1{Admin Review}
  ADMIN1 -->|Approve| PROJECT[Project-stage Venture]
  IDEA --> VISREQ[Public Visibility Request]
  VISREQ --> ADMIN2{Admin Review}
  ADMIN2 -->|Approve| PUBLIC[Public Basic Brief]
  PUBLIC --> PARTNERREQ[Participation Request]
  PARTNERREQ --> OWNER{Owner Review}
  OWNER -->|Advance| ADMIN3{Admin Approval}
  ADMIN3 -->|Approve| TEAM
  FINANCE --> READYREQ[Investment-readiness Request]
  READYREQ --> ADMIN4{Admin Review}
  ADMIN4 -->|Approve| INTEREST[Non-binding Interest]
```

The project does not need to be complete before participation or investment-readiness review. Readiness is a separate, administrator-approved state supported by the business plan, financial model, team, evidence, and disclosures.

## Visibility and authorization

- A new idea is private.
- Its owner and administrators may see it immediately.
- Approved team members may see it through their immutable application profile ID.
- Other members may see only ideas whose public visibility has been approved.
- A member owner requests public visibility; the request never publishes content by itself.
- An administrator may approve or decline the request. The decision and actor are audited.
- Administrators can see all ideas and governance requests.
- In the administrator workspace, **My Ideas** contains only administrator-owned ideas; member-owned ideas appear under **Public Ideas** regardless of their approval state so administrators can oversee them without being represented as their owner.
- API authorization is authoritative; navigation and hidden controls are not access controls.

## Relationship views across roles

The same five relationship filters apply to administrators and members: **Mine**, **Partner**, **Investor**, **Watching**, and **Public**. Their meanings do not change by role. Administrators retain access to every idea, but administrator access must not be counted as ownership, partnership, investment interest, or watching.

| Filter | Included ideas |
| --- | --- |
| Mine | The authenticated profile is the idea owner. |
| Partner | The authenticated profile is an approved Team participant other than the owner. |
| Investor | The authenticated profile has an active non-binding indication of interest. |
| Watching | The authenticated profile explicitly selected Watch while eligible as a non-owner, non-partner member. |
| Public | Public visibility was approved. |

The filters may overlap. The default **All Ideas** view shows every idea the current role is authorized to access. Clients do not receive the member idea workspace. Unauthenticated visitors do not receive the authenticated workspace or its relationship data.

## Team and participation

- Creating an idea automatically creates its Team and assigns the creator as Primary Owner with final decision authority.
- A public idea may be open or closed to participation requests.
- A requester identifies the requested role, what they offer, relevant experience, availability, and any ownership expectation.
- The owner may decline or advance a request.
- A non-administrator owner's approval sends the request to an administrator; it does not grant Team access.
- Administrator approval creates the Team membership. Proposed role, ownership, decision, and IP entries remain planning data until executed in counsel-approved legal documents.

## Business-plan workflow

The plan develops these sections: Problem, Solution, Customer & Market, Competition, Business Model, Go to Market, Operations, Team, Risks & Validation, and Funding Strategy. Owners and administrators can edit the complete plan. Approved public/member views receive only the basic brief and the deliberately published portions.

The Summary begins with an idea image beside the Basic Brief and a second row containing Problem and Solution. The compact image tile is approximately one-tenth of the former placeholder area; ideas without an uploaded image display the supplied OSai square icon without storing it as a custom upload. A sticky identity subheader presents Visibility, Participation, Industry, Category, and SubCategory. Visibility uses a Private/Public dropdown while remaining controlled by the governed approval workflow: administrator selections apply directly, member-owner selections in either direction require approval, and other authorized viewers see the control disabled. The other identity fields are editable only by the owner or an administrator. Industry, Category, and SubCategory each accept multiple labels, suggest existing site labels from the shared classification catalog, and allow custom values. Category suggestions are drawn from any selected Industry; SubCategory suggestions are drawn from any selected Category. Existing single labels are migrated into the new lists. Custom values remain on the idea and do not create global catalog entries; other authorized viewers see the saved values read-only. Suggestions require authentication and do not expose private ideas. The first selected value remains the compatibility value for older single-label project fields and project conversion.

Ordinary content fields use field-level autosave rather than a page-level Save action: click to edit, Enter or focus loss saves, Shift+Enter inserts a multiline break, Escape cancels, hover is light gray, and successful persistence flashes green for one second. Governed lifecycle requests, participation requests, interest acknowledgements, destructive actions, and security changes remain explicit submissions.

## Financial-development workflow

The financial workspace develops Assumptions & Sources, Development Budget, Unit Economics, Operating Forecast, Scenarios, and Funding Plan & Use of Funds. A separate member-facing summary communicates financial potential without exposing the complete internal model.

Every number must be described as an assumption, estimate, target, scenario, or verified actual. Forecasts are not guarantees. Sources, dates, rationale, and confidence should be recorded in the applicable section.

## Non-binding investment interest

- Supported future routes are Regulation Crowdfunding, accredited/VC participation, or both.
- The initial release collects non-binding intention only.
- The experience accepts no funds, creates no reservation or allocation, and makes no commitment or securities offer.
- Interest opens only when the idea is publicly approved, investment readiness is administrator-approved, and the owner/admin enables collection.
- The record captures participant type, optional amount range, possible timeframe, questions, and the acknowledgement version.
- Actual offerings, eligibility checks, KYC/AML, custody, payment, allocation, cap-table changes, tax reporting, and securities communications remain deferred until counsel and compliant providers approve the operating model.

## Acceptance criteria

- Members can create, update, and view their own private ideas.
- Selecting **+ Idea** creates a private idea immediately with the temporary title **Idea Title**, opens its Idea / Project Details workspace, and focuses and selects that title for replacement without a browser prompt.
- The Idea / Project Details title uses the shared inline-edit contract for authorized owners and administrators: click to edit, Enter or focus loss saves, Escape cancels, hover is light gray, and a successful save flashes green for one second. Read-only roles see the same title without an editing control.
- The frozen Idea / Project Details header uses the section menu **Summary**, **Business Plan**, **Financial Plan**, **Team & Access**, and **Investment Interest**. Beneath the standard **All Ideas** action, five relationship tiles show Partners, Investors, Watching, Waitlist, and Users from idea-level aggregate records for every authorized role.
- A five-column Idea Detail body subheader—**Visibility, Participation, Industry, Category, SubCategory**—freezes beneath the complete page header. Visibility is a governed Private/Public dropdown: administrator selections apply immediately, member-owner selections create approval requests, and other authorized roles see a disabled control.
- Authorized editors can select multiple Industry, Category, and SubCategory labels or type custom labels; Category and SubCategory suggestions reflect all selected parent values. Each add or removal autosaves, Enter or focus loss adds typed text, Escape cancels uncommitted text, and read-only roles cannot edit the lists. The UI shows only one browser-provided dropdown arrow per editable field.
- An idea with no uploaded image displays the supplied OSai square icon in a compact image tile; an existing upload remains unchanged. For authorized editors, hovering or keyboard-focusing the tile subtly blurs the image and reveals an **Update** upload action in the tile itself, with no separate Add Image link. Touch devices keep the action visible; read-only viewers see only the image.
- The Summary places the image tile beside Basic Brief, followed by Problem and Solution in a two-column row that stacks responsively. All ordinary Idea Detail content fields use the shared inline-edit contract and no page-level Save button appears.
- Each Idea / Project Details section has a durable URL: `/member/ideas/{idea-id}/summary`, `/business-plan`, `/financial-plan`, `/team-access`, or `/investment-interest`. Opening an idea, switching sections, refreshing, bookmarking, and browser Back/Forward preserve the idea and active section; authorization remains enforced by the idea API.
- Idea creation automatically creates an owner-led Team.
- Administrators can see every idea and all pending governance requests.
- Public visibility, project conversion, and investment readiness requested by a member remain pending until administrator approval.
- Approved project conversion creates a main-level draft project, its legal project group, and a review-pending owner membership while retaining the originating idea record.
- Only the owner, an administrator, an approved Team member, or an authenticated member viewing an approved public idea can retrieve it.
- Participation requires owner routing and administrator approval before Team membership is created.
- Business and financial workspaces persist with the idea.
- Non-owner viewers receive only the member-facing financial summary, not the internal model.
- Non-binding interest cannot be recorded unless public visibility and investment readiness are approved.
- Mine, Partner, Investor, Watching, and Public use the same relationship definitions for members and administrators, and each summary tile filters the authorized idea list.
- Watching persists per application profile and never grants access to an otherwise unauthorized idea.
- **Watch** appears only for an authenticated member who is neither the owner nor an approved Team partner, and never for an administrator. The idea must have administrator-approved public visibility and must be open either to partner participation or through administrator-approved investment readiness. The watch API enforces the same rule independently of the interface.
- Every governed request, decision, participation approval, and interest expression creates an audit event.
