import { test, expect } from "@playwright/test";

test.describe("Storefront availability and layout smoke checks", () => {
  test("homepage loads over HTTPS without server or PHP fatal errors", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response, "Expected an HTTP response from storefront root").not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    expect(page.url().startsWith("https://")).toBe(true);

    const title = await page.title();
    expect(title.trim().length).toBeGreaterThan(0);

    const rawHtml = await page.content();
    expect(rawHtml).not.toContain("Fatal error:");
    expect(rawHtml).not.toContain("Parse error:");
    expect(rawHtml).not.toContain("Error establishing a database connection");

    await expect(page.locator("body")).toBeVisible();

    if (pageErrors.length > 0) {
      test.info().annotations.push({
        type: "runtime-js-warning",
        description: pageErrors.slice(0, 3).join(" | "),
      });
    }
  });

  test("viewport renders without horizontal document overflow", async ({ page }) => {
    await page.goto("/", { waitUntil: "load" });

    const overflowPx = await page.evaluate(() => {
      const docWidth = document.documentElement.clientWidth;
      const scrollWidth = document.documentElement.scrollWidth;
      return scrollWidth - docWidth;
    });

    // Allow minor subpixel rounding differences while flagging broken responsive containers
    expect(overflowPx).toBeLessThanOrEqual(4);
  });

  test("sampled internal navigation links do not return 5xx errors", async ({ page, request, baseURL }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const origin = new URL(baseURL || "https://cocytus.shop").origin;

    const hrefs = await page.locator("a[href]").evaluateAll((anchors, expectedOrigin) => {
      const urls = new Set<string>();
      for (const a of anchors) {
        const raw = a.getAttribute("href");
        if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:")) {
          continue;
        }
        try {
          const resolved = new URL(raw, expectedOrigin);
          if (resolved.origin === expectedOrigin && !resolved.pathname.includes("/wp-admin")) {
            urls.add(resolved.toString());
          }
        } catch {
          // Ignore malformed href values here; covered by content checks
        }
      }
      return Array.from(urls).slice(0, 6);
    }, origin);

    for (const targetUrl of hrefs) {
      const res = await request.get(targetUrl);
      expect(res.status(), `Unexpected 5xx on internal link ${targetUrl}`).toBeLessThan(500);
    }
  });
});
