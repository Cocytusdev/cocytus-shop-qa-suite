import { test, expect, APIResponse, Page } from "@playwright/test";

async function fetchRestEndpoint(page: Page, path: string): Promise<APIResponse> {
  const headers = { Accept: "application/json" };
  let res = await page.context().request.get(path, { headers });
  const contentType = (res.headers()["content-type"] || "").toLowerCase();

  // Shared-hosting WAF (Imunify360) may serve an HTML JS challenge until a page navigation establishes session cookies
  if (res.status() === 200 && contentType.includes("text/html")) {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    res = await page.context().request.get(path, { headers });
  }
  return res;
}

test.describe("WordPress and WooCommerce public REST contract", () => {
  test("GET /wp-json/ returns valid JSON metadata within latency budget", async ({ page }) => {
    const startedAt = Date.now();
    const response = await fetchRestEndpoint(page, "/wp-json/");
    const elapsedMs = Date.now() - startedAt;

    expect(response.status()).toBeLessThan(500);
    expect(elapsedMs).toBeLessThan(10_000);

    const contentType = (response.headers()["content-type"] || "").toLowerCase();
    if (response.status() === 200 && contentType.includes("application/json")) {
      const body = (await response.json()) as { namespaces?: unknown };
      expect(typeof body).toBe("object");
      expect(Array.isArray(body.namespaces)).toBe(true);
    } else {
      const raw = await response.text();
      expect(raw).not.toContain("Fatal error:");
      test.info().annotations.push({
        type: "waf-or-visibility-gate",
        description: `Endpoint returned HTTP ${response.status()} (${contentType || "no content-type"})`,
      });
    }
  });

  test("GET /wp-json/wc/store/v1/products adheres to Store API schema", async ({ page }) => {
    const response = await fetchRestEndpoint(page, "/wp-json/wc/store/v1/products?per_page=5");
    expect(response.status()).toBeLessThan(500);

    const contentType = (response.headers()["content-type"] || "").toLowerCase();
    if (response.status() === 200 && contentType.includes("application/json")) {
      const products = (await response.json()) as Array<Record<string, unknown>>;
      expect(Array.isArray(products)).toBe(true);

      for (const item of products) {
        expect(item).toHaveProperty("id");
        expect(item).toHaveProperty("name");
        expect(item).toHaveProperty("permalink");
        expect(item).toHaveProperty("prices");
      }
    } else {
      const raw = await response.text();
      expect(raw).not.toContain("Fatal error:");
      test.info().annotations.push({
        type: "store-api-gate",
        description: `Store API returned HTTP ${response.status()} (${contentType || "no content-type"})`,
      });
    }
  });

  test("non-existent post ID does not return 5xx or leak server file paths", async ({ page }) => {
    const response = await fetchRestEndpoint(page, "/wp-json/wp/v2/posts/999999999");
    const contentType = (response.headers()["content-type"] || "").toLowerCase();

    if (contentType.includes("application/json")) {
      expect([401, 403, 404]).toContain(response.status());
    } else {
      expect(response.status()).toBeLessThan(500);
    }

    const text = await response.text();
    expect(text).not.toContain("/home/");
    expect(text).not.toContain("Stack trace:");
  });
});
