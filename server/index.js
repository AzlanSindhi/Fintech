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
const cleanText = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const textValue = (value) => {
  if (Array.isArray(value)) return value.map((part) => typeof part === 'string' ? part : part?.name || part?.description || part?.value || '').filter(Boolean).join(' ');
  if (value && typeof value === 'object') return value.name || value.description || value.value || '';
  return cleanText(value);
};

function readableMerchant(value) {
  let text = cleanText(value)
    .replace(/^(card|pos|contactless|debit card|purchase|payment|direct debit|standing order|faster payment|bacs)(\s+(purchase|payment|transaction))?\s*[:\-–]?\s*/i, '')
    .replace(/\s+(REF|REFERENCE|AUTH|TERMINAL)[:#\s-]*[A-Z0-9-]{5,}.*$/i, '')
    .replace(/^(?:\d{5,}\s*)+/, '')
    .replace(/\s+[0-9]{5,}$/, '')
    .replace(/[|_*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return 'Unlabelled transaction';
  if (text === text.toUpperCase()) {
    text = text.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
    text = text.replace(/\b(tfl|nhs|hsbc|atm|bbc|ee|o2)\b/gi, (acronym) => acronym.toUpperCase());
  }
  return text.length > 42 ? `${text.slice(0, 39).trim()}…` : text;
}

function readableCategory(item, merchant) {
  const categories = item.enrichment?.categorisation?.categories || item.categorisation?.categories;
  const providerCategory = Array.isArray(categories)
    ? categories.map((value) => typeof value === 'string' ? value : value?.name).filter(Boolean).join(' ')
    : typeof item.category === 'string' ? item.category : item.category?.name || '';
  const text = `${providerCategory} ${merchant} ${textValue(item.description)} ${textValue(item.transactionInformation)}`.toLowerCase();
  const rules = [
    ['Income', /salary|payroll|wage|benefit|pension|income|refund/],
    ['Groceries', /grocery|supermarket|tesco|sainsbury|asda|aldi|lidl|morrisons|waitrose|co-op|coop|corner shop/],
    ['Transport', /transport|train|rail|tfl|uber|bolt|bus|taxi|petrol|fuel|parking/],
    ['Utilities', /utility|energy|electric|water|council tax|broadband|vodafone|o2|ee mobile|three mobile/],
    ['Housing', /rent|mortgage|housing|letting|property/],
    ['Eating out', /restaurant|cafe|coffee|takeaway|food delivery|deliveroo|just eat|pret|mcdonald|kfc|burger/],
    ['Subscriptions', /subscription|netflix|spotify|disney|prime video|membership/],
    ['Health', /pharmacy|chemist|dental|doctor|health|clinic|optician/],
    ['Shopping', /shopping|retail|amazon|ebay|clothing|store/],
    ['Entertainment', /cinema|theatre|concert|gaming|entertainment/],
  ];
  return rules.find(([, pattern]) => pattern.test(text))?.[0] || 'Other';
}

function normalizeTransaction(item, index) {
  const amountValue = item.transactionAmount?.amount ?? item.amount?.amount ?? item.amount ?? 0;
  const numericAmount = Number(amountValue);
  const direction = String(item.creditDebitIndicator || item.type || '').toUpperCase();
  const amount = direction === 'CREDIT' || direction === 'INCOME'
    ? Math.abs(numericAmount)
    : direction === 'DEBIT' || direction === 'EXPENSE'
      ? -Math.abs(numericAmount)
      : numericAmount;
  const description = textValue(item.description || item.transactionInformation || item.reference);
  const merchantSource = item.merchant?.name || (typeof item.merchant === 'string' ? item.merchant : '') || item.merchantName || item.counterparty?.name || item.counterPartyName || description;
  const merchant = readableMerchant(merchantSource);
  const rawDate = item.bookingDateTime || item.bookingDate || item.transactionDateTime || item.valueDateTime || item.valueDate;
  const parsedDate = rawDate ? new Date(rawDate) : null;
  const date = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
  const id = cleanText(item.id || `${date || 'undated'}-${merchant}-${amount}-${index}`);
  return {
    id,
    date,
    merchant,
    category: readableCategory(item, merchant),
    amount: Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0,
    currency: item.transactionAmount?.currency || item.amount?.currency || 'GBP',
    recurring: false,
  };
}

function detectRecurring(transactions) {
  const groups = new Map();
  for (const item of transactions) {
    if (!item.date || item.amount >= 0) continue;
    const key = item.merchant.toLowerCase();
    const group = groups.get(key) || [];
    group.push(item);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    const sorted = group.sort((a, b) => new Date(a.date) - new Date(b.date));
    if (sorted.length < 3) continue;
    const gaps = sorted.slice(1).map((item, index) => (new Date(item.date) - new Date(sorted[index].date)) / 86400000);
    if (gaps.every((gap) => (gap >= 6 && gap <= 9) || (gap >= 26 && gap <= 35))) sorted.forEach((item) => { item.recurring = true; });
  }
  return transactions;
}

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
    const accountsResult = await accountsResponse.json();
    if (!accountsResponse.ok) throw new Error(accountsResult?.error?.message || 'Yapily could not return accounts.');
    const account = accountsResult?.data?.[0];
    if (!account?.id) throw new Error('Yapily returned no account. Authorize a sandbox consent with account access, then try again.');

    const rawTransactions = [];
    const seenPages = new Set();
    const pageLimit = 1000;
    for (let page = 0; page < 100; page += 1) {
      const params = new URLSearchParams({ limit: String(pageLimit), offset: String(page * pageLimit), sort: '-date' });
      params.append('with', 'merchant');
      params.append('with', 'categories');
      const txResponse = await fetch(`https://api.yapily.com/accounts/${encodeURIComponent(account.id)}/transactions?${params}`, { headers });
      const txResult = await txResponse.json();
      if (!txResponse.ok) throw new Error(txResult?.error?.message || 'Yapily could not return transactions.');
      const pageRows = Array.isArray(txResult?.data) ? txResult.data : [];
      if (!pageRows.length) break;
      const firstRowId = pageRows[0]?.id || `${pageRows[0]?.bookingDate || ''}-${pageRows[0]?.amount || ''}`;
      if (seenPages.has(firstRowId)) break;
      seenPages.add(firstRowId);
      rawTransactions.push(...pageRows);
      if (pageRows.length < pageLimit) break;
    }
    const uniqueTransactions = new Map();
    for (const [index, item] of rawTransactions.entries()) {
      const transaction = normalizeTransaction(item, index);
      const uniqueKey = transaction.id;
      if (!uniqueTransactions.has(uniqueKey)) uniqueTransactions.set(uniqueKey, transaction);
    }
    const transactions = detectRecurring([...uniqueTransactions.values()])
      .sort((a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0));

    response.writeHead(200).end(JSON.stringify({
      accountName: account.nickname || account.name || account.type || 'Modelo Sandbox account',
      institutionName: account.institution?.name || 'Modelo Sandbox',
      currency: account.currency || 'GBP',
      transactions,
    }));
  } catch (error) {
    response.writeHead(502).end(JSON.stringify({ error: error.message || 'Yapily request failed.' }));
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Local Yapily API listening at http://127.0.0.1:${port}`);
});

