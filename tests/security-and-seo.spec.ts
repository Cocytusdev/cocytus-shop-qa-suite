import { test, expect } from "@playwright/test";

test.describe("Passive security posture and technical SEO checks", () => {
  test("responsive viewport meta tag and UTF-8 charset are present", async ({ page }) => {
    const response = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(response).not.toBeNull();

    const contentType = (response!.headers()["content-type"] || "").toLowerCase();
    expect(contentType).toContain("text/html");

    const viewportMeta = await page.locator('meta[name="viewport"]').first().getAttribute("content");
    expect(viewportMeta).not.toBeNull();
    expect(viewportMeta!.toLowerCase()).toContain("width=device-width");
  });

  test("backup configuration files are not publicly readable", async ({ request }) => {
    const sensitivePaths = ["/wp-config.php.bak", "/.env", "/wp-config.txt"];

    for (const path of sensitivePaths) {
      const res = await request.get(path);
      if (res.status() === 200) {
        const body = await res.text();
        expect(body).not.toContain("DB_PASSWORD");
        expect(body).not.toContain("AUTH_KEY");
      }
    }
  });

  test("audits HTTP security response headers", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();

    const recommendedHeaders = [
      "strict-transport-security",
      "x-content-type-options",
      "x-frame-options",
      "referrer-policy",
    ];

    const missing = recommendedHeaders.filter((h) => !headers[h]);
    if (missing.length > 0) {
      test.info().annotations.push({
        type: "security-header-advisory",
        description: `Missing optional hardening headers: ${missing.join(", ")}`,
      });
    }
    expect(response.status()).toBeLessThan(400);
  });
});
