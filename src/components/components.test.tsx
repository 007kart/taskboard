import { describe, expect, it, vi } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";
import { TaskForm } from "./TaskForm";
import { renderWithStore, makeBoard, makeTask } from "../test/helpers";
import { addDaysISO } from "../lib/date";
import { setNotice } from "../store/uiSlice";

const column = (name: string) => screen.getByRole("region", { name: new RegExp(`^${name}`) });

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
    });
  });

  it("closes on Escape", async () => {
    const onCancel = vi.fn();
    renderWithStore(<TaskForm onSubmit={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalled();
  });

  it("pre-fills the fields when editing", () => {
    const task = makeTask({ id: "1", title: "Old", description: "Details", priority: "low", dueDate: "2026-08-01", labels: ["a", "b"] });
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
    expect(within(screen.getByRole("article", { name: "Late one" })).getByText(/^Overdue:/)).toBeInTheDocument();
    expect(within(screen.getByRole("article", { name: "On time" })).getByText(/^Due /)).toBeInTheDocument();
    expect(within(screen.getByRole("article", { name: "Finished late" })).queryByText(/Overdue/)).not.toBeInTheDocument();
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
