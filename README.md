# Northstar: open banking portfolio prototype

A personal learning project based on the attached UK open banking roadmap. This React dashboard demonstrates transaction enrichment and cash flow exploration with invented GBP transactions. It does not connect to a bank or make credit decisions.

## Run locally

```bash
npm install
npm run dev
```

Use Node.js 20.19+ or 22.12+ for the current Vite release line.

Choose **Steady month** or **Cash flow squeeze**, search transactions, filter categories, and use the navigation to explore the dashboard sections.

## Connect the Yapily Sandbox locally

The optional local API keeps Yapily credentials and the consent token out of browser code. Copy `.env.example` to `.env`, fill in the values locally, and never commit `.env`.

```text
YAPILY_APPLICATION_ID=your-application-id
YAPILY_APPLICATION_SECRET=your-application-secret
YAPILY_CONSENT_TOKEN=your-fresh-consent-token
```

Run the API and Vite in separate terminals from the project folder:

```bash
npm run api
```

```bash
npm run dev
```

Open the Vite URL and click **Load Yapily sandbox**. The API reads the first authorized account, fetches its transactions, and returns a small normalized response to the dashboard. The consent token is sensitive: use a fresh one in `.env` and keep it private. The local API only listens on your computer.

## Your accounts and what to do next

You already have the accounts needed for this learning stage. You do not need to create more accounts before running the app.

### 1. GitHub: put this project in your Fintech repo

Keep using your personal GitHub account and `AzlanSindhi/Fintech`. This repo is currently public, so keep it synthetic-only and never commit `.env` files or provider keys. `.gitignore` already excludes `node_modules` and `.env` files.

### 2. Yapily: next technical milestone

Use the [Yapily sandbox overview](https://docs.yapily.com/resources/sandbox/overview) and its recommended preconfigured **Modelo Sandbox**, then follow the [account and transaction tutorial](https://docs.yapily.com/data/tutorial-account-and-trans-data). Start with one sample institution and the read-only accounts/transactions endpoints. Save the application ID and secret in a local `.env` file, never in React code or Git. Keep the secret on a small backend (for example, FastAPI) that the React app calls; browser code is public to anyone who loads it.

Suggested sequence:

1. Read the Yapily Console and Account Information quickstarts.
2. Create or use a sandbox application and check the allowed sandbox institution and test-user details shown in your Console.
3. Make one server-side request for accounts, then transactions; save a sanitized sample payload as a fixture.
4. Add a backend adapter that maps the provider response to your own versioned transaction shape.
5. Keep this UI on synthetic/fixture data until the adapter and consent flow are understood. Do not request or store real bank credentials in this prototype.

Yapily sandbox is for education/demo/evaluation and uses dummy data. Do not use live customer data or production credentials in this portfolio prototype.

### 3. Kaggle: optional dataset exploration

You do not need Kaggle to continue. If you choose PaySim later, first inspect the [official dataset card](https://www.kaggle.com/datasets/ealaxi/paysim1/metadata), license, and fields. PaySim is synthetic mobile money data, not UK Open Banking data, so present it as a separate fraud detection experiment rather than as a realistic UK bank feed. Download only the subset you need and do not commit dataset files unless its terms allow redistribution.

### 4. Salad Money / GeoDS: access first

The roadmap suggests Salad Money research data, but the current GeoDS listing marks the license **Other (Not Open)**. Contact GeoDS and get explicit access and usage terms before requesting, downloading, or publishing outputs based on it.

## Prototype baseline

- Vite + React app, no UI library required
- Synthetic transaction generator for two interactive cash flow scenarios
- Summary cards, rolling balance chart, category breakdown, recurring flags, search and category filter
- Responsive layout and clear demo-data / illustrative-risk labels
- Optional local Yapily Sandbox connection through a Node API; no production bank data or cloud deployment

## Suggested build path

1. Add CSV import with preview and local-only handling.
2. Create and test merchant normalization and recurrence rules.
3. Define a versioned transaction schema and add sandbox response fixtures.
4. Add a small server-side Yapily sandbox adapter; keep credentials in environment variables.
5. Add model experiments only after you have data you are permitted to use, and report limitations and fairness checks.
6. Consider hosting after the data and secret-handling boundaries are clear.

The attached roadmap is guidance, not a requirement to register with every provider or launch a live financial product.

