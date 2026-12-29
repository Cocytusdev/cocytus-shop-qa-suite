# cocytus-shop-qa-suite

![Playwright](https://img.shields.io/badge/E2E-Playwright%20(TypeScript)-2EAD33?logo=playwright&logoColor=white)
![Postman](https://img.shields.io/badge/API-Postman%20%2B%20Newman-FF6C37?logo=postman&logoColor=white)
![Target](https://img.shields.io/badge/Target-cocytus.shop-1d4ed8)

Automated API contract and end-to-end storefront smoke test suite targeting [cocytus.shop](https://cocytus.shop). Combines a **Postman v2.1 / Newman** REST collection with **Playwright (TypeScript)** cross-viewport checks running in **GitHub Actions**.

## What Is Tested

- **Storefront Smoke (`tests/storefront-smoke.spec.ts`)**: Verifies HTTPS delivery, HTTP `< 400` status, non-empty document titles, absence of PHP/database fatal error output, zero horizontal layout overflow across desktop (`1280x800`) and mobile (`Pixel 7`) viewports, and `5xx`-free internal navigation links.
- **WooCommerce & WordPress REST Contract (`tests/woocommerce-api.spec.ts` & `postman/`)**: Validates `/wp-json/` namespace metadata, `/wp-json/wc/store/v1/products` public catalog schema (`id`, `name`, `permalink`, `prices`), response-time budgets, and clean `404` handling without server path disclosure.
- **Passive Security & Technical SEO (`tests/security-and-seo.spec.ts`)**: Checks mobile viewport meta declarations, UTF-8 `Content-Type` headers, non-exposure of backup config files (`wp-config.php.bak`, `.env`), and logs HTTP hardening header advisories (`HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) to the test report.

## Repository Layout

```text
cocytus-shop-qa-suite/
├── .github/
│   ├── ISSUE_TEMPLATE/bug_report.yml          # Deterministic defect report form
│   └── workflows/qa-suite.yml                 # Parallel Newman + Playwright CI pipeline
├── docs/
│   └── TEST_PLAN.md                           # Scope, production safety rules, and triage criteria
├── postman/
│   ├── cocytus-shop-api.postman_collection.json
│   └── production.postman_environment.json
├── tests/
│   ├── security-and-seo.spec.ts
│   ├── storefront-smoke.spec.ts
│   └── woocommerce-api.spec.ts
├── package.json
├── playwright.config.ts
└── tsconfig.json
```

## Running Locally

Requires **Node.js 20+**.

```bash
npm install
npx playwright install chromium

# Run Postman API collection via Newman (generates CLI, JUnit XML, and HTML reports)
npm run test:api

# Run Playwright desktop + mobile smoke tests
npm run test:e2e

# Open the interactive Playwright HTML report
npm run report
```

To point the suite at a staging domain or preview environment, override `BASE_URL`:

```bash
BASE_URL=https://staging.cocytus.shop npm run test:e2e
```

## CI Execution & Artifacts

`.github/workflows/qa-suite.yml` runs automatically on pushes, pull requests, weekly scheduled checks (Mondays 13:00 UTC), and manual `workflow_dispatch` triggers. Each run publishes downloadable **Newman HTMLExtra** and **Playwright HTML/JUnit** report artifacts.
