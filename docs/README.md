# OSai Product and Experience Documentation

This directory is the canonical reference for the Orbit Systems / OSai website experience. Future OSai chats and implementation tasks should begin here, then load only the document relevant to the work being performed.

## Document map

| Document | Use it for |
|---|---|
| [Website information architecture](architecture/website-information-architecture.md) | Pages, navigation menus, CTAs, and movement between public, member, project, beta, and admin areas |
| [Authentication implementation](architecture/authentication-implementation.md) | Current Clerk routes, isolated-site configuration, migration reconciliation, and server authorization boundary |
| [Administrator authorization](architecture/admin-authorization.md) | Application roles, first-admin bootstrap, role management, and admin-only project mutations |
| [OSai to ONN publishing integration](architecture/onn-publishing-integration.md) | OSai-owned drafts, author/editor workflow, typed ONN submission contract, validation, status, and retries |
| [Project access requests](architecture/project-access-requests.md) | Discoverable member project previews, project-specific requests, administrator review, Legal assignment, and email delivery |
| [Project roles, Legal documents, Teams, and access model](architecture/project-roles-legal-teams-access-model.md) | Proposed role definitions, Team membership, Legal readiness, approval states, authorization rules, edge cases, and owner decisions required before implementation |
| [Idea and Project Teams](product/feature-specs/idea-project-teams.md) | Team ownership planning, decision hierarchy, participation scope, proposed IP treatment, and member visibility |
| [Member Idea and Venture Lifecycle](product/feature-specs/member-idea-venture-lifecycle.md) | Member-owned ideas, admin-governed visibility and conversion, participation requests, business plans, financial development, and non-binding investment interest |
| [Prospect Contact Detail](product/feature-specs/prospect-contact-detail.md) | Directory contact-detail header, navigation, summary metrics, editable sections, and responsive behavior |
| [Directory Pipeline](product/feature-specs/directory-pipeline.md) | Pipeline terminology, opportunity-card data scope, stage behavior, square-card geometry, and responsive rules |
| [DocuSign integration](architecture/docusign-integration.md) | General NDA template setup, embedded signing, envelope status, credentials, and production security boundary |
| [Access request and approval flow](access/access-request-and-approval.md) | Neon-backed identity setup, email validation, pending approval, administrative decisions, and confirmation messages |
| [Lifecycle tracking and nudges](operations/lifecycle-tracking-and-nudges.md) | Admin lifecycle tracking, stalled-state detection, reminders, escalation, and audit requirements |
| [Canonical lifecycle statuses](reference/lifecycle-statuses.md) | Shared state names, meanings, allowed transitions, responsible parties, and terminal states |
| [Application frame](../design/FRAME.md) | Persistent member and admin shell behavior, including navigation, top bars, and sticky page headers |
| [Foundation roadmap](../FOUNDATION_ROADMAP.md) | Product vision, access model, architecture, delivery phases, security, and scope guardrails |

## Reading order by task

### Public website or navigation work

1. Website information architecture
2. Application frame
3. Foundation roadmap sections 1–4

### Account onboarding or Neon integration

1. Access request and approval flow
2. Canonical lifecycle statuses
3. Foundation roadmap sections 4–5 and 9

### Agreements or DocuSign integration

1. DocuSign integration
2. Authentication implementation
3. Canonical lifecycle statuses
4. Foundation roadmap sections 4–6 and 9

### Admin dashboard work

1. Lifecycle tracking and nudges
2. Access request and approval flow
3. Canonical lifecycle statuses

### Project room or beta work

1. Website information architecture
2. Lifecycle tracking and nudges
3. Foundation roadmap sections 6–7

## Documentation conventions

- Mermaid diagrams are source-of-truth flow diagrams and should remain editable.
- Status identifiers use `snake_case` and must be reused consistently in UI, APIs, database records, jobs, and audit events.
- Page and CTA labels use title or sentence case and represent recommended visible copy.
- Authentication does not equal authorization. A verified Neon identity never grants protected OSai access by itself.
- Access decisions and reminders must produce auditable events.
- Project-level access remains distinct from general OSai membership.

## Ownership

These documents describe product behavior, not final legal language. NDA, electronic-signature, privacy, retention, and investment-related decisions require review by the appropriate Orbit Systems owner and qualified counsel.
