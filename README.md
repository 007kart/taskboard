# TaskBoard

A Kanban task manager built with React, JavaScript and Redux Toolkit. Tasks live in three columns (To Do, In Progress, Done), can be dragged between and within columns with a mouse or the keyboard, and are saved in the browser's `localStorage`, so there is no backend to run.

![TaskBoard with sample tasks](docs/board.png)

## Features

- **Three-column board** with task counts per column.
- **Tasks** have a title, description, priority (low / medium / high), optional due date and up to five labels. Add, edit and delete them from a form with inline validation.
- **Drag and drop** with [dnd-kit](https://dndkit.com/): reorder within a column or move across columns. Every card also has "move to" buttons, and the drag handle works with the keyboard (Space to pick up, arrow keys to move, Space to drop).
- **Search and filters** by text (title, description, labels), priority and label. Filters combine, show "n of m" counts and can be cleared in one click.
- **Checklists** on each task (up to 10 items, one per line in the form) with a progress bar and tick boxes on the card. Editing a task keeps the progress of items whose text did not change.
- **Undo for deletes.** Deleting a task or using **Clear done** shows a toast with Undo that puts the tasks back in their original positions.
- **Export and import** the board as a JSON file. Imports are validated the same way saved data is, so a wrong or damaged file shows an error and never touches the board.
- **Summary line** with total tasks, percent done and the number of overdue tasks.
- **Keyboard shortcuts:** `n` opens the new task form and `/` focuses the search box (ignored while typing in a field).
- **Overdue highlighting** for tasks past their due date that are not in Done.
- **Saved automatically** in `localStorage`. On first visit a small sample board is loaded.
- **Error handling**: corrupt saved data is rejected with a visible message instead of crashing the app, and a failed save (for example private browsing or a full quota) shows a warning.
- **Accessible and responsive**: labelled form fields, `aria-invalid` and error text, focus moves into the dialog and to the first invalid field on submit, Escape closes the dialog, visible focus rings, columns stack on small screens.

| Filtering | Editing a task | Mobile |
| --- | --- | --- |
| ![Filtered board](docs/filtered.png) | ![Edit dialog](docs/edit-task.png) | ![Mobile layout](docs/mobile.png) |

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19, JavaScript (ES modules) with JSDoc typedefs |
| State | Redux Toolkit, React Redux |
| Drag and drop | @dnd-kit/core, @dnd-kit/sortable |
| Styling | Tailwind CSS 4 with a system font stack |
| Build and lint | Vite 8, ESLint 10 |
| Unit and component tests | Vitest, React Testing Library, user-event |
| End-to-end tests | Playwright |
| CI and hosting | GitHub Actions, GitHub Pages |

## Architecture

```
src/
  types.js                 JSDoc typedefs and column / priority constants
  store/
    boardSlice.js          tasks + column order; add, update, delete, move, checklist, restore
    filtersSlice.js        search, priority and label filters (not persisted)
    uiSlice.js             notice banner and undo state
    selectors.js           filtering, per-column views, labels, overdue check, summary
    persistence.js         load, validate and save localStorage data
    index.js               store factory; persistent store subscribes and saves
  lib/
    date.js                local-date helpers (YYYY-MM-DD)
    validation.js          task form and checklist validation
    dnd.js                 turns "dropped A on B" into column + position
    exchange.js            export format and validated import
    shortcuts.js           which key presses trigger board shortcuts
    download.js            saves text as a file download
  components/              Board, Column, TaskCard, TaskForm, FilterBar, UndoToast,
                           SummaryStrip, DataMenu, ...
e2e/board.spec.js          Playwright tests
```

Design notes:

- **Normalised state.** `tasks` is a map by id and `columns` holds ordered id lists. Moving a task only edits the lists, and each task is always in exactly one column.
- **Reducers and selectors are pure functions** and live apart from the components, so most behaviour is tested without rendering anything.
- **Filtering is a selector, not state.** Filters never change the stored order, so dragging while a filter is active still lands cards in the right place.
- **Persistence is a store subscriber.** It saves when the board changes, not on every filter keystroke. Stored data is validated on load (shape, ids, priorities, dates, every task in exactly one column) before it is trusted.
- **Dates are plain `YYYY-MM-DD` strings** compared in local time, which avoids time-zone shifts around midnight.
- **Keyboard moves between columns** use a small custom coordinate getter, because the stock sortable getter does not reliably step into a neighbouring empty column.

## Getting started

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (normally http://localhost:5173).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build to `dist/` |
| `npm run preview` | Serve the build at http://localhost:4173/taskboard/ |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright end-to-end tests (builds and serves the app itself) |

The first time you run the end-to-end tests locally, either have Google Chrome installed (the config uses it when `CI` is not set) or run `npx playwright install chromium` and set `CI=true`.

## Tests

- **Unit tests** cover the reducers, selectors, persistence and validation (including corrupt and invalid stored data and older saves without checklists), the export and import format, shortcuts, the date helpers and the drop-position logic.
- **Component tests** render the whole app with a real store and check creating, editing, deleting, moving, filtering, overdue highlighting and the notice banner through the UI, plus checklists, undo, Clear done, the summary line, shortcuts and import / export.
- **End-to-end tests** run in a real browser: create, edit, move, reload and delete a task; form validation; mouse drag and drop between and within columns; keyboard drag; search and filters; overdue highlighting; recovery from corrupt saved data; the first-visit sample board; undo, checklists, shortcuts, and an export-then-import round trip with a real file download.

## Deployment

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs lint, unit tests and the Playwright tests on every push and pull request. Pushes to `main` that pass are deployed to GitHub Pages.

To enable it: repository Settings, Pages, Source: **GitHub Actions**. The site is then served from `https://<your-username>.github.io/taskboard/`. The build uses `/taskboard/` as its base path; set `BASE_PATH` to change it:

```bash
BASE_PATH=/ npm run build
```

## Limitations

- Data is stored per browser, so there are no accounts or syncing between devices.
- There is a single board. Undo covers the most recent delete only.
- Importing replaces the whole board; there is no merge.
- The project is plain JavaScript, so prop shapes are documented with JSDoc rather than checked by a compiler.

## Licence

[MIT](LICENSE)
