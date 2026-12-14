---
title: Directory Calendar
status: approved
owner: Product
last_updated: 2026-12-14
---

# Directory Calendar

## Outcome

Give administrators one operational calendar for dated prospect tasks, prospect engagements, and manually scheduled meetings or events without duplicating their authoritative records.

## Access

The Calendar page and all calendar-event API mutations require server-side administrator authorization.

## Sources

- Tasks use `prospect_tasks.due_date`.
- Engagements use the date stored inside a prospect Idea/Project engagement.
- Manually scheduled events use `calendar_events`.

## Interaction requirements

- Match the Directory page header and summary-tile system.
- The `+ Event` control and summary tiles scroll normally and never freeze.
- Calendar controls and weekday headings follow the approved Directory body-subheader placement and sticky behavior in [`design/FRAME.md`](../../../design/FRAME.md): they appear before the first calendar cell and freeze beneath the complete page header.
- Month, Week, Day, and Agenda views are available.
- Search and filters cover event type, owner, project, stage, and status.
- Clicking a task, engagement, or event opens the relevant source detail or editor.
- Calendar data is administrator-only in this release.

## Deferred scope

- External Google or Microsoft calendar synchronization.
- Recurring events.
- Automated reminders and notifications.
- Idea and project milestone records beyond dated engagements and tasks.
