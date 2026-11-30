// Regenerates the README screenshots. Needs `npm run build` first.
// Usage: node scripts/screenshots.mjs
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";

const server = spawn("npx", ["vite", "preview", "--port", "4180", "--strictPort"], { stdio: "ignore", detached: true });
await new Promise((r) => setTimeout(r, 2500));

const browser = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
const url = "http://localhost:4180/taskboard/";
try {
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 760 } });
  const page = await desktop.newPage();
  await page.goto(url);
  await page.screenshot({ path: "docs/board.png" });

  await page.getByRole("search").getByLabel("Label").selectOption("bug");
  await page.screenshot({ path: "docs/filtered.png" });
  await page.getByRole("button", { name: "Clear filters" }).click();

  await page.getByRole("button", { name: 'Edit "Fix the login redirect"' }).click();
  await page.screenshot({ path: "docs/edit-task.png" });
  await desktop.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mpage = await mobile.newPage();
  await mpage.goto(url);
  await mpage.screenshot({ path: "docs/mobile.png" });
} finally {
  await browser.close();
  process.kill(-server.pid); // stop npx and the vite process it started
}
