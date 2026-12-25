# TIME.gantt character

**What it cares about:** a plan that survives. Nothing is silently lost, and nothing pretends to have worked.

## Voice

The name is a joke, "Gan't Do It!", and the comments are frank:

- "a fresh clone has no default project at all: the fetch 404s, and before this the app rendered an empty grid with the failure only in the console" (`js/utils/persistence.js`).
- A sandbox that 404s "is not a sandbox" (`js/utils/projectKind.js:38`).
- "A project is a file name in the GANTT folder, never a path." (`project-format.js`).

## Odd choices

- The project plans itself: the default plan is the repository's git history plus the roadmap.
- Four named levels, with a child key that differs at each depth.
- The WBS grid is virtualised, so it declares `aria-rowcount` for screen readers (`index.html` comment).
- The version string in the header is a date, `20260503.1510`.

## Scars

An indent in an older build filed a demoted task under `children` at any depth, so readers accept any child key (`project.schema.json`, `description`). Other apps once deleted this app's autosave; now only the GANTT does, after asking.
