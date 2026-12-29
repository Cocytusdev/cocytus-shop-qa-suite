# Test Plan: Cocytus Shop Production Smoke & API Validation

## 1. Objective

Provide fast, non-intrusive automated verification of storefront availability, responsive rendering, public WooCommerce REST contracts, and baseline HTTP security posture on `https://cocytus.shop`.

## 2. Scope & Test Levels

| Level | Tooling | Coverage |
| :--- | :--- | :--- |
| API Contract & SLA | Postman v2.1 + Newman | Root availability, `/wp-json/` index, `/wc/store/v1/products` catalog schema, 404 path-leakage prevention, `< 5000ms` response budget |
| UI & Cross-Viewport Smoke | Playwright (`Desktop Chrome` & `Pixel 7`) | HTTPS enforcement, absence of PHP fatal errors, horizontal overflow detection, internal link status sampling |
| Passive Security & SEO | Playwright `APIRequestContext` | Viewport meta tag, `Content-Type` charset, unexposed backup config paths, security response header advisories |

## 3. Production Safety Constraints

Because tests execute against a live production storefront:
- All requests are strictly read-only (`GET`); no cart mutations, checkout submissions, or brute-force login attempts are performed.
- Concurrency is capped (`workers: 2` in CI) to avoid triggering hosting WAF rate limits.
- Optional shared-hosting hardening headers are recorded as Playwright report annotations rather than hard failures during initial storefront rollout.

## 4. Defect Reporting Standard

Failures isolated during scheduled or manual runs are logged using `.github/ISSUE_TEMPLATE/bug_report.yml` with deterministic reproduction steps, viewport/environment specs, and attached Newman or Playwright trace artifacts.
