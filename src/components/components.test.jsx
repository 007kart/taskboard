import { afterEach, describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { TaskForm } from "./TaskForm";
import { renderWithStore, makeBoard, makeTask } from "../test/helpers";
import { addDaysISO } from "../lib/date";
import { setNotice } from "../store/uiSlice";
import { UNDO_TIMEOUT_MS } from "./UndoToast";
import { serializeBoard } from "../lib/exchange";

const column = (name) => screen.getByRole("region", { name: new RegExp(`^${name}`) });

describe("TaskForm", () => {
  it("shows validation errors and does not submit an empty title", async () => {
    const onSubmit = vi.fn();
    renderWithStore(<TaskForm onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(screen.getByText("Title is required.")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Title")).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("focuses the title and submits trimmed values", async () => {
    const onSubmit = vi.fn();
    renderWithStore(<TaskForm onSubmit={onSubmit} onCancel={() => {}} />);
    expect(screen.getByLabelText("Title")).toHaveFocus();
    await userEvent.type(screen.getByLabelText("Title"), "  Pay rent ");
    await userEvent.selectOptions(screen.getByLabelText("Priority"), "high");
    await userEvent.type(screen.getByLabelText("Labels"), "home, money");
    await userEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(onSubmit).toHaveBeenCalledWith({
      title: "Pay rent",
      description: "",
      priority: "high",
      dueDate: null,
      labels: ["home", "money"],
      checklist: [],
    });
  });

  it("closes on Escape", async () => {
    const onCancel = vi.fn();
    renderWithStore(<TaskForm onSubmit={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalled();
  });

  it("pre-fills the fields when editing", () => {
    const task = makeTask({
      id: "1",
      title: "Old",
      description: "Details",
      priority: "low",
      dueDate: "2026-08-01",
      labels: ["a", "b"],
    });
    renderWithStore(<TaskForm task={task} onSubmit={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole("dialog", { name: "Edit task" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("Old");
    expect(screen.getByLabelText("Description")).toHaveValue("Details");
    expect(screen.getByLabelText("Priority")).toHaveValue("low");
    expect(screen.getByLabelText("Due date")).toHaveValue("2026-08-01");
    expect(screen.getByLabelText("Labels")).toHaveValue("a, b");
  });
});

describe("App", () => {
  const board = () =>
    makeBoard({
      todo: [
        makeTask({ id: "1", title: "Fix login bug", priority: "high", labels: ["bug"] }),
        makeTask({ id: "2", title: "Write docs", priority: "low", labels: ["docs"] }),
      ],
      in_progress: [makeTask({ id: "3", title: "Refactor API", labels: ["bug"] })],
    });

  it("shows tasks in their columns with counts and empty states", () => {
    renderWithStore(<App />, board());
    expect(within(column("To Do")).getByText("Fix login bug")).toBeInTheDocument();
    expect(within(column("To Do")).getByLabelText("2 tasks")).toBeInTheDocument();
    expect(within(column("In Progress")).getByText("Refactor API")).toBeInTheDocument();
    expect(within(column("Done")).getByText("No tasks here yet.")).toBeInTheDocument();
  });

  it("creates a task from the header button", async () => {
    renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: "New task" }));
    await userEvent.type(screen.getByLabelText("Title"), "Deploy v2");
    await userEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(within(column("To Do")).getByText("Deploy v2")).toBeInTheDocument();
  });

  it("creates a task in the column whose Add button was used", async () => {
    renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: "Add task to Done" }));
    expect(screen.getByRole("dialog", { name: "New task in Done" })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Title"), "Ship release");
    await userEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(within(column("Done")).getByText("Ship release")).toBeInTheDocument();
  });

  it("edits a task", async () => {
    renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: 'Edit "Write docs"' }));
    const title = screen.getByLabelText("Title");
    await userEvent.clear(title);
    await userEvent.type(title, "Write the guide");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Write the guide")).toBeInTheDocument();
    expect(screen.queryByText("Write docs")).not.toBeInTheDocument();
  });

  it("asks for confirmation before deleting, and cancel keeps the task", async () => {
    renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: 'Delete "Write docs"' }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Write docs")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: 'Delete "Write docs"' }));
    await userEvent.click(screen.getByRole("button", { name: 'Confirm delete "Write docs"' }));
    expect(screen.queryByText("Write docs")).not.toBeInTheDocument();
  });

  it("moves a task between columns with the move buttons", async () => {
    renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: 'Move "Fix login bug" to In Progress' }));
    expect(within(column("In Progress")).getByText("Fix login bug")).toBeInTheDocument();
    expect(within(column("To Do")).queryByText("Fix login bug")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: 'Move "Fix login bug" to Done' }));
    expect(within(column("Done")).getByText("Fix login bug")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Fix login bug" to Done/ })).not.toBeInTheDocument();
  });

  it("filters by search text and shows an empty state with counts", async () => {
    renderWithStore(<App />, board());
    await userEvent.type(screen.getByLabelText("Search"), "login");
    expect(screen.getByText("Fix login bug")).toBeInTheDocument();
    expect(screen.queryByText("Write docs")).not.toBeInTheDocument();
    expect(within(column("To Do")).getByLabelText("1 of 2 tasks")).toBeInTheDocument();
    expect(within(column("In Progress")).getByText("No tasks match your filters.")).toBeInTheDocument();
    expect(within(column("Done")).getByText("No tasks here yet.")).toBeInTheDocument();
  });

  it("filters by priority and label, and clears filters", async () => {
    renderWithStore(<App />, board());
    await userEvent.selectOptions(screen.getByLabelText("Label"), "bug");
    expect(screen.queryByText("Write docs")).not.toBeInTheDocument();
    expect(screen.getByText("Refactor API")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Priority"), "high");
    expect(screen.queryByText("Refactor API")).not.toBeInTheDocument();
    expect(screen.getByText("Fix login bug")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Write docs")).toBeInTheDocument();
    expect(screen.getByText("Refactor API")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
  });

  it("highlights overdue tasks that are not done", () => {
    const now = new Date();
    renderWithStore(
      <App />,
      makeBoard({
        todo: [makeTask({ id: "1", title: "Late one", dueDate: addDaysISO(now, -3) })],
        in_progress: [makeTask({ id: "2", title: "On time", dueDate: addDaysISO(now, 3) })],
        done: [makeTask({ id: "3", title: "Finished late", dueDate: addDaysISO(now, -3) })],
      }),
    );
    expect(
      within(screen.getByRole("article", { name: "Late one" })).getByText(/^Overdue:/),
    ).toBeInTheDocument();
    expect(within(screen.getByRole("article", { name: "On time" })).getByText(/^Due /)).toBeInTheDocument();
    expect(
      within(screen.getByRole("article", { name: "Finished late" })).queryByText(/Overdue/),
    ).not.toBeInTheDocument();
  });

  it("shows a dismissible notice", async () => {
    const { store } = renderWithStore(<App />, board());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    act(() => {
      store.dispatch(setNotice("Something went wrong"));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("exposes a keyboard-focusable drag handle on each card", () => {
    renderWithStore(<App />, board());
    const handle = screen.getByRole("button", { name: 'Drag "Fix login bug"' });
    handle.focus();
    expect(handle).toHaveFocus();
  });
});

describe("checklists", () => {
  const withChecklist = () =>
    makeBoard({
      todo: [
        makeTask({
          id: "1",
          title: "Launch",
          checklist: [
            { id: "c1", text: "Write copy", done: true },
            { id: "c2", text: "Record demo", done: false },
          ],
        }),
      ],
    });

  it("shows progress and lets you tick items off", async () => {
    const { store } = renderWithStore(<App />, withChecklist());
    const card = screen.getByRole("article", { name: "Launch" });
    expect(within(card).getByText("1/2")).toBeInTheDocument();
    expect(within(card).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "1 of 2 done");

    await userEvent.click(within(card).getByRole("checkbox", { name: "Record demo" }));
    expect(within(card).getByText("2/2")).toBeInTheDocument();
    expect(store.getState().board.tasks["1"].checklist.every((i) => i.done)).toBe(true);
  });

  it("creates a task with a checklist from the form", async () => {
    renderWithStore(<App />, makeBoard({}));
    await userEvent.click(screen.getByRole("button", { name: "New task" }));
    await userEvent.type(screen.getByLabelText("Title"), "Plan trip");
    await userEvent.type(screen.getByLabelText("Checklist"), "Book flights{Enter}Pack bags");
    await userEvent.click(screen.getByRole("button", { name: "Add task" }));
    const card = screen.getByRole("article", { name: "Plan trip" });
    expect(within(card).getByRole("checkbox", { name: "Book flights" })).not.toBeChecked();
    expect(within(card).getByText("0/2")).toBeInTheDocument();
  });

  it("keeps progress on unchanged items when the task is edited", async () => {
    renderWithStore(<App />, withChecklist());
    await userEvent.click(screen.getByRole("button", { name: 'Edit "Launch"' }));
    expect(screen.getByLabelText("Checklist")).toHaveValue("Write copy\nRecord demo");
    await userEvent.type(screen.getByLabelText("Checklist"), "{Enter}Publish");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    const card = screen.getByRole("article", { name: "Launch" });
    expect(within(card).getByRole("checkbox", { name: "Write copy" })).toBeChecked();
    expect(within(card).getByText("1/3")).toBeInTheDocument();
  });

  it("shows a validation error for too many items", async () => {
    renderWithStore(<App />, makeBoard({}));
    await userEvent.click(screen.getByRole("button", { name: "New task" }));
    await userEvent.type(screen.getByLabelText("Title"), "Big list");
    await userEvent.type(screen.getByLabelText("Checklist"), Array(11).fill("item").join("{Enter}"));
    await userEvent.click(screen.getByRole("button", { name: "Add task" }));
    expect(screen.getByText("Use at most 10 checklist items.")).toBeInTheDocument();
    expect(screen.getByLabelText("Checklist")).toHaveFocus();
  });
});

describe("undo", () => {
  afterEach(() => vi.useRealTimers());

  const board = () =>
    makeBoard({
      todo: [makeTask({ id: "1", title: "First" }), makeTask({ id: "2", title: "Second" })],
      done: [makeTask({ id: "3", title: "Old A" }), makeTask({ id: "4", title: "Old B" })],
    });

  it("restores a deleted task to its old position", async () => {
    const { store } = renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: 'Delete "First"' }));
    await userEvent.click(screen.getByRole("button", { name: 'Confirm delete "First"' }));
    expect(screen.queryByText("First")).not.toBeInTheDocument();
    expect(screen.getByText('Deleted "First".')).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.getState().board.columns.todo).toEqual(["1", "2"]);
    expect(screen.getByText("First")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  });

  it("clears every done task at once and can undo it", async () => {
    const { store } = renderWithStore(<App />, board());
    await userEvent.click(screen.getByRole("button", { name: "Clear done" }));
    expect(store.getState().board.columns.done).toEqual([]);
    expect(screen.getByText("Cleared 2 done tasks.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(store.getState().board.columns.done).toEqual(["3", "4"]);
  });

  it("hides the Clear done button when nothing is done", () => {
    renderWithStore(<App />, makeBoard({ todo: [makeTask({ id: "1" })] }));
    expect(screen.queryByRole("button", { name: "Clear done" })).not.toBeInTheDocument();
  });

  it("expires the undo offer after a few seconds", () => {
    vi.useFakeTimers();
    const { store } = renderWithStore(<App />, board());
    act(() => {
      store.dispatch({ type: "ui/setUndo", payload: { label: "Deleted.", items: [] } });
    });
    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(UNDO_TIMEOUT_MS + 10);
    });
    expect(screen.queryByRole("button", { name: "Undo" })).not.toBeInTheDocument();
  });
});

describe("summary and shortcuts", () => {
  it("summarises progress and overdue tasks", () => {
    const now = new Date();
    renderWithStore(
      <App />,
      makeBoard({
        todo: [makeTask({ id: "1", dueDate: addDaysISO(now, -2) }), makeTask({ id: "2" })],
        done: [makeTask({ id: "3" }), makeTask({ id: "4" })],
      }),
    );
    const summary = screen.getByLabelText("Board summary");
    expect(summary).toHaveTextContent("4 tasks");
    expect(summary).toHaveTextContent("50% done (2 of 4)");
    expect(summary).toHaveTextContent("1 overdue");
  });

  it("hides the summary on an empty board", () => {
    renderWithStore(<App />, makeBoard({}));
    expect(screen.queryByLabelText("Board summary")).not.toBeInTheDocument();
  });

  it("opens the new task form with n", async () => {
    renderWithStore(<App />, makeBoard({}));
    await userEvent.keyboard("n");
    expect(screen.getByRole("dialog", { name: /New task/ })).toBeInTheDocument();
    // Typing "n" inside the form must not open another dialog or be swallowed.
    await userEvent.type(screen.getByLabelText("Title"), "nn");
    expect(screen.getByLabelText("Title")).toHaveValue("nn");
  });

  it("focuses the search box with /", async () => {
    renderWithStore(<App />, makeBoard({}));
    await userEvent.keyboard("/");
    expect(screen.getByLabelText("Search")).toHaveFocus();
    await userEvent.keyboard("n");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Search")).toHaveValue("n");
  });
});

describe("import and export", () => {
  const file = (content, name = "board.json") => new File([content], name, { type: "application/json" });

  it("replaces the board from a valid file after confirming", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const incoming = makeBoard({ done: [makeTask({ id: "9", title: "Imported" })] });
    renderWithStore(<App />, makeBoard({ todo: [makeTask({ id: "1", title: "Local" })] }));
    await userEvent.upload(screen.getByLabelText("Import board file"), file(serializeBoard(incoming)));
    expect(await screen.findByText("Imported")).toBeInTheDocument();
    expect(screen.queryByText("Local")).not.toBeInTheDocument();
  });

  it("keeps the current board when the user declines", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    renderWithStore(<App />, makeBoard({ todo: [makeTask({ id: "1", title: "Local" })] }));
    await userEvent.upload(
      screen.getByLabelText("Import board file"),
      file(serializeBoard(makeBoard({ todo: [makeTask({ id: "2", title: "Other" })] }))),
    );
    await vi.waitFor(() => expect(window.confirm).toHaveBeenCalled());
    expect(screen.getByText("Local")).toBeInTheDocument();
    expect(screen.queryByText("Other")).not.toBeInTheDocument();
  });

  it("shows a clear error for a bad file and leaves the board alone", async () => {
    renderWithStore(<App />, makeBoard({ todo: [makeTask({ id: "1", title: "Local" })] }));
    await userEvent.upload(screen.getByLabelText("Import board file"), file("not json"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Import failed. That file is not valid JSON.");
    expect(screen.getByText("Local")).toBeInTheDocument();
  });

  it("downloads the board as JSON", async () => {
    const urls = [];
    const createObjectURL = vi.fn((blob) => {
      urls.push(blob);
      return "blob:test";
    });
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    renderWithStore(<App />, makeBoard({ todo: [makeTask({ id: "1", title: "Local" })] }));
    await userEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(click).toHaveBeenCalledTimes(1);
    const text = await urls[0].text();
    expect(JSON.parse(text).board.tasks["1"].title).toBe("Local");
    click.mockRestore();
  });
});
