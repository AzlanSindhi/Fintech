# Northstar

A personal React and Node.js prototype for exploring Open Banking transaction data. Use generated sample data or connect a Yapily Sandbox account. This project is for learning and does not make financial decisions.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```powershell
npm install
```

Copy `.env.example` to `.env` and add your Yapily sandbox credentials and fresh consent token. Keep `.env` private; it is ignored by Git.

Run the API and frontend in separate terminals:

```powershell
npm run api
```

```powershell
npm run dev
```

Open the Vite URL from the second terminal and choose **Connect sandbox**. The app starts in sample mode when no sandbox data has been loaded.

## Data flow

The local API listens on `127.0.0.1:3001`. Vite proxies `/api` requests to it. The API uses the first account returned by Yapily and requests its transaction pages with merchant and category enrichment. Credentials and the consent token stay on the local server.

The adapter cleans common payment prefixes and reference text, normalizes direction and amount, suggests broad categories, and marks possible repeats. Category and repeat labels are heuristics and should be reviewed. The UI can search, filter, sort, and export the complete loaded transaction set to CSV.

## Project structure

- `src/App.jsx` — dashboard state and summary views
- `src/components/TransactionTable.jsx` — transaction table and controls
- `src/styles.css` — responsive layout and visual styles
- `server/index.js` — local Yapily API adapter
- `vite.config.js` — local API proxy

Only sandbox or generated sample data belongs in this personal prototype. Never commit credentials, consent tokens, or private transaction data.

