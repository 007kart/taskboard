import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const emptyBoard = {
  tasks: {},
  columns: { todo: [], in_progress: [], done: [] },
};

test.beforeEach(async ({ page }) => {
  // Start every test from an empty board, but keep data across reloads inside a test.
  await page.addInitScript((board) => {
    if (!sessionStorage.getItem("e2e-seeded")) {
      localStorage.setItem("taskboard:v1", JSON.stringify(board));
      sessionStorage.setItem("e2e-seeded", "1");
    }
  }, emptyBoard);
  await page.goto("./");
});

const column = (page, name) => page.getByRole("region", { name: new RegExp(`^${name}`) });

async function addTask(page, title, opts = {}) {
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill(title);
  if (opts.priority) await dialog.getByLabel("Priority").selectOption(opts.priority);
  if (opts.labels) await dialog.getByLabel("Labels").fill(opts.labels);
  if (opts.due) await dialog.getByLabel("Due date").fill(opts.due);
  await dialog.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

async function dragTo(page, handle, target) {
  const from = await handle.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error("Cannot find drag source or target");
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2 + 10, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 15 });
  await page.mouse.up();
}

test("empty board shows empty states", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "TaskBoard" })).toBeVisible();
  await expect(page.getByText("No tasks here yet.")).toHaveCount(3);
});

test("create, edit, move, reload and delete a task", async ({ page }) => {
  await addTask(page, "Prepare demo", { priority: "high", labels: "demo, urgent" });
  const card = page.getByRole("article", { name: "Prepare demo" });
  await expect(column(page, "To Do").getByRole("article", { name: "Prepare demo" })).toBeVisible();
  await expect(card.getByText("High")).toBeVisible();
  await expect(card.getByText("urgent")).toBeVisible();

  await card.getByRole("button", { name: /^Edit/ }).click();
  await page.getByRole("dialog").getByLabel("Title").fill("Prepare the demo");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("article", { name: "Prepare the demo" })).toBeVisible();

  await page.getByRole("button", { name: /Move "Prepare the demo" to In Progress/ }).click();
  await expect(column(page, "In Progress").getByRole("article", { name: "Prepare the demo" })).toBeVisible();

  await page.reload();
  await expect(column(page, "In Progress").getByRole("article", { name: "Prepare the demo" })).toBeVisible();

  await page.getByRole("button", { name: 'Delete "Prepare the demo"' }).click();
  await page.getByRole("button", { name: 'Confirm delete "Prepare the demo"' }).click();
  await expect(page.getByRole("article", { name: "Prepare the demo" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("No tasks here yet.")).toHaveCount(3);
});

test("validates the form and closes it with Escape", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await expect(page.getByText("Title is required.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("drag and drop moves a card between columns and reorders within a column", async ({ page }) => {
  await addTask(page, "First");
  await addTask(page, "Second");
  await addTask(page, "Third");

  const todo = column(page, "To Do");
  const titlesIn = (col) => col.getByRole("heading", { level: 3 }).allTextContents();
  expect(await titlesIn(todo)).toEqual(["First", "Second", "Third"]);

  // Between columns: drop on the empty Done column.
  await dragTo(page, page.getByRole("button", { name: 'Drag "Second"' }), column(page, "Done"));
  await expect(column(page, "Done").getByRole("article", { name: "Second" })).toBeVisible();
  expect(await titlesIn(todo)).toEqual(["First", "Third"]);

  // Within a column: drag First onto Third, which places it after Third.
  await dragTo(
    page,
    page.getByRole("button", { name: 'Drag "First"' }),
    todo.getByRole("article", { name: "Third" }),
  );
  await expect.poll(() => titlesIn(todo)).toEqual(["Third", "First"]);

  await page.reload();
  expect(await titlesIn(column(page, "Done"))).toEqual(["Second"]);
  expect(await titlesIn(column(page, "To Do"))).toEqual(["Third", "First"]);
});

test("a card can be dragged with the keyboard", async ({ page }) => {
  await addTask(page, "Keyboard task");
  await page.getByRole("button", { name: 'Drag "Keyboard task"' }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  // dnd-kit announces the new drop target in a live region; wait for it before dropping.
  await expect(page.getByText(/moved over droppable area in_progress/)).toBeAttached();
  await page.keyboard.press("Space");
  await expect(column(page, "In Progress").getByRole("article", { name: "Keyboard task" })).toBeVisible();
});

test("search and filters narrow the board", async ({ page }) => {
  await addTask(page, "Fix login bug", { priority: "high", labels: "bug" });
  await addTask(page, "Write docs", { priority: "low", labels: "docs" });
  await addTask(page, "Refactor API", { priority: "high", labels: "bug, backend" });

  const filters = page.getByRole("search", { name: "Filter tasks" });
  await filters.getByLabel("Search").fill("docs");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article", { name: "Write docs" })).toBeVisible();
  await expect(column(page, "To Do").getByLabel("1 of 3 tasks")).toBeVisible();

  await page.getByRole("button", { name: "Clear filters" }).click();
  await filters.getByLabel("Label").selectOption("bug");
  await filters.getByLabel("Priority").selectOption("high");
  await expect(page.getByRole("article")).toHaveCount(2);

  await filters.getByLabel("Search").fill("zzzz");
  await expect(page.getByText("No tasks match your filters.").first()).toBeVisible();
});

test("highlights overdue tasks", async ({ page }) => {
  await addTask(page, "Old report", { due: "2020-01-15" });
  await addTask(page, "Far future", { due: "2099-01-15" });
  await expect(page.getByRole("article", { name: "Old report" }).getByText(/^Overdue:/)).toBeVisible();
  await expect(page.getByRole("article", { name: "Far future" }).getByText(/^Due /)).toBeVisible();

  await page.getByRole("button", { name: /Move "Old report" to In Progress/ }).click();
  await page.getByRole("button", { name: /Move "Old report" to Done/ }).click();
  await expect(page.getByRole("article", { name: "Old report" }).getByText(/Overdue/)).toHaveCount(0);
});

test("recovers from corrupt saved data with a visible notice", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("taskboard:v1", "{broken"));
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("could not be read");
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.getByRole("alert")).toBeHidden();
  await expect(page.getByText("No tasks here yet.")).toHaveCount(3);
});

test("first visit shows the sample board", async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("taskboard:v1"));
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(5);
  await expect(page.getByText(/^Overdue:/).first()).toBeVisible();
});

test("delete can be undone and survives a reload", async ({ page }) => {
  await addTask(page, "Keep me");
  await addTask(page, "Other");
  await page.getByRole("button", { name: 'Delete "Keep me"' }).click();
  await page.getByRole("button", { name: 'Confirm delete "Keep me"' }).click();
  await expect(page.getByRole("article", { name: "Keep me" })).toHaveCount(0);

  await page.getByRole("button", { name: "Undo" }).click();
  const titles = page.getByRole("article").getByRole("heading", { level: 3 });
  await expect(titles).toHaveText(["Keep me", "Other"]);

  await page.reload();
  await expect(titles).toHaveText(["Keep me", "Other"]);
});

test("checklist items can be ticked and the progress is saved", async ({ page }) => {
  await page.getByRole("button", { name: "New task" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Release");
  await dialog.getByLabel("Checklist").fill("Tag version\nWrite notes\nPublish");
  await dialog.getByRole("button", { name: "Add task", exact: true }).click();

  const card = page.getByRole("article", { name: "Release" });
  await expect(card.getByText("0/3")).toBeVisible();
  await card.getByRole("checkbox", { name: "Tag version" }).check();
  await card.getByRole("checkbox", { name: "Write notes" }).check();
  await expect(card.getByText("2/3")).toBeVisible();

  await page.reload();
  await expect(card.getByRole("checkbox", { name: "Tag version" })).toBeChecked();
  await expect(card.getByRole("checkbox", { name: "Publish" })).not.toBeChecked();
  await expect(card.getByText("2/3")).toBeVisible();
});

test("keyboard shortcuts open the form and focus search", async ({ page }) => {
  await page.keyboard.press("/");
  await expect(page.getByLabel("Search")).toBeFocused();
  await page.getByLabel("Search").blur();
  await page.keyboard.press("n");
  await expect(page.getByRole("dialog", { name: /New task/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("exports the board and imports it back", async ({ page }, testInfo) => {
  await addTask(page, "Portable task", { priority: "high" });

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^taskboard-\d{4}-\d{2}-\d{2}\.json$/);
  const file = testInfo.outputPath("backup.json");
  await download.saveAs(file);

  // Wipe the board, then restore it from the file.
  await page.getByRole("button", { name: 'Delete "Portable task"' }).click();
  await page.getByRole("button", { name: 'Confirm delete "Portable task"' }).click();
  await expect(page.getByRole("article")).toHaveCount(0);

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Import board file").setInputFiles(file);
  await expect(page.getByRole("article", { name: "Portable task" })).toBeVisible();
});

test("rejects an invalid import file without changing the board", async ({ page }, testInfo) => {
  await addTask(page, "Stay put");
  const bad = testInfo.outputPath("bad.json");
  writeFileSync(bad, '{"tasks": 1}');
  await page.getByLabel("Import board file").setInputFiles(bad);
  await expect(page.getByRole("alert")).toContainText("Import failed");
  await expect(page.getByRole("article", { name: "Stay put" })).toBeVisible();
});
