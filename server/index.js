import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

try {
  const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
  for (const line of env.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
} catch {
  // The server can start without credentials so the UI can explain how to configure it.
}

const port = Number(process.env.API_PORT || 3001);
const server = createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET' || request.url !== '/api/yapily/transactions') {
    response.writeHead(404).end(JSON.stringify({ error: 'Not found.' }));
    return;
  }

  const { YAPILY_APPLICATION_ID: appId, YAPILY_APPLICATION_SECRET: appSecret, YAPILY_CONSENT_TOKEN: consent } = process.env;
  if (!appId || !appSecret || !consent) {
    response.writeHead(503).end(JSON.stringify({ error: 'Add your Yapily Application ID, Application Secret, and fresh consent token to the local .env file.' }));
    return;
  }

  const headers = {
    Authorization: `Basic ${Buffer.from(`${appId}:${appSecret}`).toString('base64')}`,
    consent,
    Accept: 'application/json',
  };

  try {
    const accountsResponse = await fetch('https://api.yapily.com/accounts', { headers });
    const accounts = await accountsResponse.json();
    if (!accountsResponse.ok) throw new Error(accounts?.error?.message || 'Yapily could not return accounts.');
    const account = accounts?.data?.[0];
    if (!account?.id) throw new Error('Yapily returned no account. Authorize a sandbox consent with account access, then try again.');

    const txResponse = await fetch(`https://api.yapily.com/accounts/${encodeURIComponent(account.id)}/transactions`, { headers });
    const txResult = await txResponse.json();
    if (!txResponse.ok) throw new Error(txResult?.error?.message || 'Yapily could not return transactions.');
    const transactions = (txResult?.data || []).map((item, index) => {
      const numericAmount = Number(item.amount?.amount ?? item.amount ?? item.transactionAmount?.amount ?? 0);
      const direction = String(item.creditDebitIndicator || item.type || '').toUpperCase();
      const amount = direction === 'CREDIT' || direction === 'INCOME'
        ? Math.abs(numericAmount)
        : direction === 'DEBIT' || direction === 'EXPENSE'
          ? -Math.abs(numericAmount)
          : numericAmount;
      const merchant = item.merchant?.name || item.merchantName || item.description || item.reference || 'Bank transaction';
      const categories = item.enrichment?.categorisation?.categories || item.categorisation?.categories;
      const category = (Array.isArray(categories) ? categories.map((value) => typeof value === 'string' ? value : value?.name).filter(Boolean).join(' · ') : '')
        || (typeof item.category === 'string' ? item.category : item.category?.name)
        || 'Uncategorised';
      return {
        id: String(item.id || index),
        date: item.bookingDateTime || item.bookingDate || item.transactionDateTime || item.valueDateTime || item.valueDate || new Date().toISOString(),
        merchant: String(merchant),
        category: String(category),
        amount,
        recurring: false,
      };
    });
    response.writeHead(200).end(JSON.stringify({ accountName: account.nickname || account.name || account.type || 'Modelo Sandbox account', transactions }));
  } catch (error) {
    response.writeHead(502).end(JSON.stringify({ error: error.message || 'Yapily request failed.' }));
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Local Yapily API listening at http://127.0.0.1:${port}`);
});

