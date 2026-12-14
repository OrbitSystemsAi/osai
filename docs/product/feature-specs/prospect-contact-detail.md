---
title: Prospect Contact Detail
status: approved
owner: Product
last_updated: 2026-12-14
---

# Prospect Contact Detail

## Outcome

Give OSai administrators an editable contact record that visually belongs to the Directory experience rather than reading as a standalone data-entry form.

## Audience and access

- Administrators only.
- Existing server-side administrator authorization remains required for reading and updating prospect data.

## Page structure

- The contact name is the page title.
- The shared Directory menu appears directly beneath the title: Contact, Pipeline, Team, Network, Tasks, and Calendar.
- A scrolling Contacts back action appears in the standard action-button space beneath the frozen page header.
- Five summary tiles show Engagements, Ideas, Projects, Budget, and Average Tone.
- Editable content remains grouped into Contact, Business, Social, Tools, Sales Funnel & Discovery, and Ideas & Projects sections.
- Sections use the open white Directory surface with light dividers rather than one gray form panel.

## Metric definitions

- Engagements: total dated or undated engagement records nested under the contact's ideas and projects.
- Ideas: opportunity entries that contain an idea description.
- Projects: opportunity entries assigned to a main-level project.
- Budget: the contact's saved budget range, or `Not set` when empty.
- Average Tone: mean of the applicable idea, project, and engagement tone values; zero when no tone-bearing records exist.

## Acceptance criteria

- The complete title and Directory menu remain frozen with the shared authenticated-page header.
- The contact identity subheader, including the contact name row, follows the approved Directory body-subheader placement and sticky behavior in [`design/FRAME.md`](../../../design/FRAME.md).
- Selecting a Directory menu item returns to that requested Directory view.
- The Contacts action returns to the Contact directory.
- Summary tiles update immediately as the administrator edits opportunity data before saving.
- Existing fields, validation, save behavior, website link, and delete confirmation remain functional.
- The layout remains usable at desktop, tablet, and mobile breakpoints.
