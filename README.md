# Northstar · Open Banking prototype

A personal React project exploring how Open Banking transaction data can support clearer cash-flow views. It includes generated sample data and an optional local Yapily Sandbox connection. It is a learning prototype, not a financial decision tool.

## Run locally

Use Node.js 20.19+ or 22.12+.

1. Install packages once with `npm install`.
2. Start the local Yapily API in one terminal with `npm run api`.
3. Start Vite in a second terminal with `npm run dev`.
4. Open the Vite URL printed in the second terminal.

The dashboard starts with generated sample data. Click **Connect sandbox** to load Yapily data, or choose a sample scenario from the header.

## Configure Yapily Sandbox

Copy `.env.example` to `.env` and add your sandbox Application ID, Application Secret, and a fresh consent token. Keep `.env` private; Git ignores it.

```text
YAPILY_APPLICATION_ID=your-application-id
YAPILY_APPLICATION_SECRET=your-application-secret
YAPILY_CONSENT_TOKEN=your-fresh-consent-token
```

The local Node API listens on `127.0.0.1:3001`. Vite forwards `/api` requests to it. The API fetches the first authorized sandbox account and pages through its available transactions; credentials and consent token never enter browser code. The dashboard displays the loaded rows and **Export all** downloads that loaded set as a CSV to your computer.

## Transaction cleanup

The local adapter:

- Normalizes transaction dates, credit/debit direction, and currency amounts.
- Removes common payment prefixes and trailing reference-like text from descriptions.
- Suggests broad categories using Yapily labels and merchant text.
- Removes exact repeated records where Yapily provides a transaction ID.
- Marks possible weekly or monthly repeats when there are at least three matching debits. These are suggestions, not confirmed recurring mandates.

Review the raw provider response if a cleaned label or category looks wrong. The current category rules are intentionally simple and can be tuned as you inspect sandbox examples.

## What the prototype shows

- Cash in, cash out, net movement, transaction activity, and a category breakdown.
- Search and category filters for a recent activity feed.
- A distinct sandbox state and generated sample state.
- Responsive dashboard styling and clear notes about what figures represent.

Sandbox figures summarize returned transactions. They do not represent available account balance. The prototype is not connected to a production bank and does not make lending or credit decisions.

## Other project accounts

- **GitHub:** the project is in `AzlanSindhi/Fintech`. Never commit `.env`, secrets, or private data.
- **Kaggle:** optional for a separate dataset experiment. PaySim is synthetic mobile-money data, not a UK Open Banking feed; check dataset terms before use.
- **GeoDS / Salad Money:** obtain permission and usage terms before requesting or publishing restricted research data.

