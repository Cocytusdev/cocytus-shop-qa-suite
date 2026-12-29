import { test, expect } from "@playwright/test";

test.describe("WordPress and WooCommerce public REST contract", () => {
  test("GET /wp-json/ returns valid JSON metadata within latency budget", async ({ request }) => {
    const startedAt = Date.now();
    const response = await request.get("/wp-json/");
    const elapsedMs = Date.now() - startedAt;

    expect(response.status()).toBeLessThan(500);
    expect(elapsedMs).toBeLessThan(5_000);

    const contentType = response.headers()["content-type"] || "";
    if (response.status() === 200) {
      expect(contentType).toContain("application/json");
      const body = await response.json();
      expect(typeof body).toBe("object");
      expect(Array.isArray(body.namespaces)).toBe(true);
    } else {
      test.info().annotations.push({
        type: "rest-access-policy",
        description: `REST discovery returned HTTP ${response.status()} (restricted by site policy)`,
      });
    }
  });

  test("GET /wp-json/wc/store/v1/products adheres to Store API schema", async ({ request }) => {
    const response = await request.get("/wp-json/wc/store/v1/products?per_page=5");
    expect(response.status()).toBeLessThan(500);

    if (response.status() === 200) {
      const contentType = response.headers()["content-type"] || "";
      expect(contentType).toContain("application/json");

      const products = await response.json();
      expect(Array.isArray(products)).toBe(true);

      for (const item of products) {
        expect(item).toHaveProperty("id");
        expect(item).toHaveProperty("name");
        expect(item).toHaveProperty("permalink");
        expect(item).toHaveProperty("prices");
      }
    } else {
      test.info().annotations.push({
        type: "store-api-status",
        description: `Store API products endpoint returned HTTP ${response.status()}`,
      });
    }
  });

  test("non-existent post ID returns clean 404 without leaking file paths", async ({ request }) => {
    const response = await request.get("/wp-json/wp/v2/posts/999999999");
    expect([401, 403, 404]).toContain(response.status());

    const text = await response.text();
    expect(text).not.toContain("/home/");
    expect(text).not.toContain("Stack trace:");
  });
});
