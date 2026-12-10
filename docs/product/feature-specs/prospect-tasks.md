# Prospect Tasks

## Outcome

Give OSai administrators a sortable operational task list for sales and prospect work, with assignments tied to existing OSai people and projects.

## Audience and access

- Administrators only.
- The Tasks page and every supporting API operation require server-side administrator authorization.

## Task data

- Due date
- Owner, linked to an OSai user profile
- Task name
- Description, available in the task editor but intentionally omitted from the list columns
- Status: Not Started, In Progress, On Hold, Cancelled, or Completed
- Priority: High, Medium, or Low
- Funnel stage: Discovery, Qualification, Solution, Proposal, Negotiation, or Closed
- Associated active project, when applicable

## Acceptance criteria

- The list exposes the columns Due, Owner, Task, Status, Priority, Stage, and Project in that order.
- Every column is sortable in ascending and descending order and exposes its current sort direction accessibly.
- Administrators can add and update tasks through a validated form.
- Search includes the task name, description, owner, status, priority, funnel stage, and project.
- Missing optional due dates, owners, and projects have clear empty values.
- Task creation and updates create audit events.

## Security, privacy, and data behavior

- Owner and project relationships use durable application identifiers rather than email.
- Deleting a user or project preserves the task while clearing the optional relationship.
- The task API validates all enumerated values and input lengths before mutation.
