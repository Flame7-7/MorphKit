import { expect, test } from "@playwright/test";
import { recipes } from "../../src/data/recipes";

test("dark mode overrides the system and survives navigation", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Dark mode" });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(250, 250, 250)");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(32, 33, 36)");
  await page.goto("/t/imageResize");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(250, 250, 250)");
});

test("All tools expands the command bar and returns to the same command", async ({ page }) => {
  await page.goto("/");
  const card = page.locator(".morph-card");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("Resize images");
  await expect(page.getByRole("button", { name: /Drop images here/ })).toBeVisible();
  await page.locator(".workspace-header").getByRole("button", { name: "All tools" }).click();
  const panel = card.getByRole("tabpanel", { name: "All tools" });
  await expect(panel.getByRole("searchbox", { name: "Search tools" })).toBeFocused();
  await expect(panel.getByRole("button", { name: "Resize images", exact: true })).toBeAttached();
  await card.getByRole("tab", { name: "Command" }).click();
  await expect(panel).toBeHidden();
  await expect(editor).toBeFocused();
  await expect(page.getByRole("button", { name: /Drop images here/ })).toBeVisible();
});

test("the idle command runs a real conversion and stops on typing", async ({ page }) => {
  await page.goto("/");
  const demo = page.locator("[data-idle-demo]");
  await expect(demo.locator("output")).toContainText("3.106", { timeout: 13_000 });
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  await editor.fill("uuid");
  await expect(demo).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Copy result: [0-9a-f-]{36}$/ })).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy link to this command" }).click();
  await expect.poll(() => page.evaluate(async () => new URL(await navigator.clipboard.readText()).searchParams.get("q"))).toBe("uuid");
});

for (const recipe of recipes) {
  test("recipe opens a file drop: " + recipe.title, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: recipe.title, exact: true }).click();
    await expect(page.getByRole("textbox", { name: "Describe a task" })).toContainText(recipe.command.split(" ")[0]);
    await expect(page.getByRole("button", { name: /^Drop (images|PDFs) here/ })).toBeVisible();
  });
}

test("the trust line changes with the browser connection", async ({ page, context }) => {
  await page.goto("/");
  const dot = page.locator(".trust-line i");
  await expect(dot).toHaveAttribute("data-online", "true");
  await context.setOffline(true);
  await expect(dot).toHaveAttribute("data-online", "false");
  await context.setOffline(false);
  await expect(dot).toHaveAttribute("data-online", "true");
});

test("discovery loads after scrolling and first-paint layout stays stable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    new PerformanceObserver((records) => {
      for (const entry of records.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entry.hadRecentInput) {
          const body = document.body;
          if (body) body.dataset.cls = String(Number(body.dataset.cls ?? 0) + entry.value);
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto("/");
  const editor = page.getByRole("textbox", { name: "Describe a task" });
  const first = await editor.boundingBox();
  await page.evaluate(() => document.fonts.ready);
  const later = await editor.boundingBox();
  expect(first?.y).toBe(later?.y);
  expect(Number(await page.locator("body").getAttribute("data-cls") ?? 0)).toBeLessThan(0.01);
  const discovery = page.getByRole("heading", { name: "Explore the toolbox" });
  await expect(discovery).toHaveCount(0);
  await page.locator(".home-discovery").scrollIntoViewIfNeeded();
  await expect(discovery).toBeVisible();
  await expect(page.locator(".category-cell")).toHaveCount(12);
  await page.getByRole("link", { name: "Browse PDF", exact: true }).click();
  await expect(page.getByRole("button", { name: "PDF", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.locator(".home-discovery").scrollIntoViewIfNeeded();
  await page.getByRole("link", { name: "Browse Color" }).click();
  await expect(page.locator(".palette-filters").getByRole("button", { name: "Color" })).toHaveAttribute("aria-pressed", "true");
  await page.locator(".category-cell").getByText("Random HEX color", { exact: true }).click();
  await expect(editor).toContainText("Random HEX color", { ignoreCase: true });
});
