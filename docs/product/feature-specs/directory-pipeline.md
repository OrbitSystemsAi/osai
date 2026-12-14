---
title: Directory Pipeline
status: approved
owner: Product
last_updated: 2026-12-14
---

# Directory Pipeline

## Outcome

Give OSai administrators a stage-based view of active ideas and projects so opportunities can be reviewed, prioritized, opened, and moved through the commercial lifecycle.

## Terminology

- **Pipeline Summary Tiles** are the five aggregate metrics above the board: Total Opportunities, Discovery, Qualification, In Progress, and Closed.
- **Pipeline Stage Columns** are the Discovery, Qualification, Solution, Proposal, Negotiation, and Closed lanes.
- **Pipeline Opportunity Cards**, shortened to **Pipeline Cards** in ordinary discussion, are the draggable records inside a stage column.
- Do not call individual opportunity records summary tiles; that name is reserved for aggregate metrics.

## Data scope

- The Pipeline contains only idea or project opportunities.
- A contact with multiple ideas or projects produces a separate Pipeline Opportunity Card for each opportunity.
- Each opportunity owns its Pipeline stage. Moving one card must never move another idea or project belonging to the same contact.
- When an opportunity has an assigned main-level project, the card presents the project context; otherwise it presents the idea context.
- The stage count and Pipeline Summary Tiles count opportunity records, not unique contacts.

## Card behavior and anatomy

- Each Pipeline Opportunity Card is square (`1:1` aspect ratio) at its rendered stage-column width.
- Every card preserves the opportunity title, contact name, idea-or-project context, and stage control.
- Long content must wrap or clamp inside the square without changing the card's external dimensions or causing horizontal overflow.
- The entire card remains keyboard-accessible and opens the associated contact detail record.
- Cards remain draggable between Pipeline Stage Columns, and the stage selector remains available as an accessible alternative.
- Dragging a card or changing its stage selector persists only that opportunity's stage and leaves the contact's other opportunities unchanged.
- The stage selector uses an unboxed treatment at rest; a visible keyboard-focus indicator remains available for accessibility.
- Hover, focus, dragging, and drop-target states remain visibly distinct.

## Layout behavior

- Pipeline Summary Tiles align with the shared Directory tile grid.
- The summary area does not move horizontally with the board.
- Pipeline Stage Column headers scroll vertically until they reach the shared sticky-header boundary, then remain frozen.
- The Pipeline board may scroll horizontally when the stage columns do not fit the viewport.
- Square cards stack vertically within their stage column.

## Acceptance criteria

- Individual opportunities are consistently described as Pipeline Opportunity Cards.
- Pipeline Summary Tiles remain visually and semantically distinct from Pipeline Opportunity Cards.
- Every populated stage renders square opportunity cards without clipping the stage selector or essential identifying information.
- Drag-and-drop, keyboard focus, stage selection, and opening the contact detail continue to work.
- Contacts with multiple ideas can have those ideas displayed in different Pipeline Stage Columns simultaneously.
- Empty stages retain their existing empty state.
- Desktop, tablet, and mobile layouts remain usable without accidental page-level horizontal overflow.
