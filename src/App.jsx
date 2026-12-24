import { useMemo, useState } from 'react';

const today = new Date();
today.setHours(12, 0, 0, 0);

const sampleMerchants = [
  { merchant: 'Payroll', category: 'Income', amount: 2480, day: 1, recurring: true, income: true },
  { merchant: 'Rent', category: 'Housing', amount: 925, day: 2, recurring: true },
  { merchant: 'City Utilities', category: 'Utilities', amount: 96, day: 5, recurring: true },
  { merchant: 'Tesco', category: 'Groceries', amount: 42, day: 7 },
  { merchant: 'Octopus Energy', category: 'Utilities', amount: 74, day: 9, recurring: true },
  { merchant: 'TfL Travel', category: 'Transport', amount: 34, day: 11 },
  { merchant: 'Netflix', category: 'Subscriptions', amount: 10.99, day: 13, recurring: true },
  { merchant: 'Sainsbury’s Local', category: 'Groceries', amount: 28, day: 15 },
  { merchant: 'Boots Pharmacy', category: 'Health', amount: 18, day: 17 },
  { merchant: 'Vodafone', category: 'Utilities', amount: 25, day: 19, recurring: true },
  { merchant: 'Pret A Manger', category: 'Eating out', amount: 13, day: 21 },
  { merchant: 'Lidl', category: 'Groceries', amount: 57, day: 23 },
  { merchant: 'Spotify', category: 'Subscriptions', amount: 11, day: 25, recurring: true },
  { merchant: 'Trainline', category: 'Transport', amount: 36, day: 27 },
];

const money = (amount, currency = 'GBP') => new Intl.NumberFormat('en-GB', {
  style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(amount || 0);

function makeSampleTransactions(stress) {
  const rows = [];
  for (let monthsAgo = 2; monthsAgo >= 0; monthsAgo -= 1) {
    sampleMerchants.forEach((item, index) => {
      const date = new Date(today.getFullYear(), today.getMonth() - monthsAgo, item.day, 12);
      if (date > today) return;
      let amount = item.amount * (1 + ((((index * 7) + (monthsAgo * 3)) % 9) - 4) * 0.035);
      if (stress && item.income) amount *= 0.76;
      if (stress && ['Housing', 'Utilities'].includes(item.category)) amount *= 1.18;
      rows.push({ id: `${monthsAgo}-${index}`, ...item, date: date.toISOString(), amount: item.income ? amount : -amount, currency: 'GBP' });
    });
  }
  return rows.sort((a, b) => new Date(b.date) - new Date(a.date));
}

function dateLabel(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function MetricCard({ label, value, detail, icon, tone = 'blue' }) {
  return <article className="metric-card">
    <div className="metric-card-top"><span>{label}</span><span className={`metric-icon ${tone}`} aria-hidden="true">{icon}</span></div>
    <strong className="metric-value">{value}</strong>
    <span className="metric-detail">{detail}</span>
  </article>;
}

function SampleBalanceChart({ transactions }) {
  let balance = 1120;
  const points = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date)).map((item) => {
    balance += item.amount;
    return balance;
  });
  if (!points.length) return <div className="chart-empty">There isn’t enough sample activity to draw a trend.</div>;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(1, max - min);
  const polyline = points.map((point, index) => `${(index / Math.max(1, points.length - 1)) * 640},${170 - ((point - min) / span) * 145}`).join(' ');
  return <div className="chart-frame"><svg viewBox="0 0 640 190" role="img" aria-label="Illustrative sample balance trend">
    <defs><linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5278ed" stopOpacity=".2"/><stop offset="1" stopColor="#5278ed" stopOpacity="0"/></linearGradient></defs>
    {[30, 75, 120, 165].map((y) => <line key={y} x1="0" x2="640" y1={y} y2={y} className="chart-gridline"/>)}
    <polygon points={`0,180 ${polyline} 640,180`} fill="url(#trendFill)"/>
    <polyline points={polyline} className="chart-polyline"/>
  </svg><div className="chart-axis"><span>Earlier activity</span><span>Recent activity</span></div></div>;
}

function categorySummary(transactions, currency) {
  const totals = new Map();
  for (const transaction of transactions) {
    if (transaction.amount >= 0) continue;
    const category = transaction.category || 'Other';
    totals.set(category, (totals.get(category) || 0) + Math.abs(transaction.amount));
  }
  const rows = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = rows[0]?.[1] || 1;
  return rows.map(([name, amount], index) => ({ name, amount, width: `${Math.max(7, (amount / max) * 100)}%`, currency, index }));
}

export default function App() {
  const [scenario, setScenario] = useState('steady');
  const [liveTransactions, setLiveTransactions] = useState(null);
  const [account, setAccount] = useState(null);
  const [connectionMessage, setConnectionMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState('all');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [activeNav, setActiveNav] = useState('Overview');
  const demoTransactions = useMemo(() => makeSampleTransactions(scenario === 'stress'), [scenario]);
  const transactions = liveTransactions || demoTransactions;
  const isLive = Boolean(liveTransactions);
  const currency = account?.currency || 'GBP';
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const periodTransactions = isLive
    ? transactions.filter((item) => item.date && new Date(item.date) >= thirtyDaysAgo)
    : transactions.filter((item) => item.date && new Date(item.date) >= new Date(today.getFullYear(), today.getMonth(), 1));
  const inflow = periodTransactions.reduce((sum, item) => sum + (item.amount > 0 ? item.amount : 0), 0);
  const outflow = periodTransactions.reduce((sum, item) => sum + (item.amount < 0 ? Math.abs(item.amount) : 0), 0);
  const net = inflow - outflow;
  const categories = categorySummary(periodTransactions, currency);
  const filterOptions = [...new Set(transactions.map((item) => item.category || 'Other'))].sort();
  const currencyOptions = [...new Set(transactions.map((item) => item.currency || currency))].sort();
  const visible = [...transactions]
    .filter((item) => (category === 'all' || (item.category || 'Other') === category))
    .filter((item) => currencyFilter === 'all' || (item.currency || currency) === currencyFilter)
    .filter((item) => `${item.merchant} ${item.category || ''}`.toLowerCase().includes(search.toLowerCase()))
    .filter((item) => activeNav !== 'Recurring payments' || item.recurring)
    .filter((item) => minAmount === '' || Math.abs(item.amount) >= Number(minAmount))
    .filter((item) => maxAmount === '' || Math.abs(item.amount) <= Number(maxAmount))
    .sort((a, b) => {
      if (sortBy === 'amount-high') return Math.abs(b.amount) - Math.abs(a.amount);
      if (sortBy === 'amount-low') return Math.abs(a.amount) - Math.abs(b.amount);
      const aDate = a.date ? new Date(a.date).getTime() : 0;
      const bDate = b.date ? new Date(b.date).getTime() : 0;
      return sortBy === 'oldest' ? aDate - bDate : bDate - aDate;
    });
  const recurringCount = transactions.filter((item) => item.recurring).length;

  async function loadSandboxTransactions() {
    setLoading(true);
    setConnectionMessage('Connecting to your Modelo Sandbox…');
    try {
      const response = await fetch('/api/yapily/transactions');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load sandbox transactions.');
      setAccount({ name: result.accountName || 'Modelo Sandbox account', institution: result.institutionName || 'Modelo Sandbox', currency: result.currency || 'GBP' });
      setLiveTransactions((result.transactions || []).map((item, index) => ({
        ...item,
        id: item.id || `tx-${index}`,
        date: item.date ? new Date(item.date).toISOString() : null,
        merchant: item.merchant || 'Unlabelled transaction',
        category: item.category || 'Other',
        currency: item.currency || result.currency || 'GBP',
      })));
      setConnectionMessage(`Updated ${result.transactions?.length || 0} cleaned transactions.`);
    } catch (error) {
      setConnectionMessage(`${error.message} Check the local API and your .env settings.`);
    } finally {
      setLoading(false);
    }
  }

  function navigate(name) {
    setActiveNav(name);
    const target = name === 'Transactions' || name === 'Recurring payments' ? 'transactions' : name === 'Cash flow' ? 'activity' : 'overview';
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function exportTransactions() {
    const columns = ['date', 'merchant', 'category', 'amount', 'currency', 'possible_repeat'];
    const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = transactions.map((item) => [item.date || '', item.merchant, item.category || 'Other', item.amount, item.currency || currency, item.recurring ? 'yes' : 'no']);
    const csv = [columns, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = isLive ? 'northstar-yapily-sandbox-transactions.csv' : 'northstar-sample-transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const navigation = [['Overview', '◫'], ['Transactions', '↕'], ['Recurring payments', '◷'], ['Cash flow', '⌁']];

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview" onClick={() => setActiveNav('Overview')}><span className="brand-mark">n</span><span>northstar</span><span className="brand-tag">FINANCE</span></a>
      <div className="side-label">WORKSPACE</div>
      <nav className="nav-list" aria-label="Main navigation">
        {navigation.map(([name, icon]) => <button key={name} className={`nav-item${activeNav === name ? ' active' : ''}`} onClick={() => navigate(name)}><span className="nav-icon" aria-hidden="true">{icon}</span>{name}</button>)}
      </nav>
      <div className="sidebar-spacer" />
      <div className="connection-card"><span className={`connection-indicator${isLive ? ' online' : ''}`} /><div><strong>{isLive ? 'Sandbox connected' : 'Sample workspace'}</strong><span>{isLive ? account?.institution : 'Ready for a sandbox feed'}</span></div></div>
      <div className="sidebar-foot">Personal project · Open Banking</div>
    </aside>

    <main className="main-content" id="overview">
      <header className="topbar"><div className="crumb">PERSONAL FINANCE <span>/</span> OVERVIEW</div><div className="topbar-actions">
        {!isLive && <label className="sr-only" htmlFor="scenario">Sample scenario</label>}
        {!isLive && <select id="scenario" className="scenario-select" value={scenario} onChange={(event) => setScenario(event.target.value)}><option value="steady">Steady sample</option><option value="stress">Cash flow squeeze</option></select>}
        {isLive && <button className="quiet-button" onClick={() => { setLiveTransactions(null); setAccount(null); setConnectionMessage('Showing sample transactions.'); }}>Use sample data</button>}
        <button className="connect-button" onClick={loadSandboxTransactions} disabled={loading}>{loading ? <><span className="spinner"/> Updating…</> : isLive ? 'Refresh sandbox' : 'Connect sandbox'}<span aria-hidden="true">↗</span></button>
      </div></header>

      <section className={`welcome-card${isLive ? ' live' : ''}`}>
        <div className="welcome-copy"><span className="eyebrow"><span className="eyebrow-dot"/>{isLive ? 'YAPILY SANDBOX' : 'YOUR MONEY, AT A GLANCE'}</span><h1>{isLive ? 'Your sandbox activity' : 'Financial overview'}</h1><p>{isLive ? 'A cleaned view of transactions from your connected test account.' : 'Understand the shape of your cash flow with a clear, simple view.'}</p>
          {isLive && <div className="account-chip"><span className="account-icon">◉</span><span><strong>{account?.name}</strong><small>{account?.institution} · {currency}</small></span><span className="connected-pill">Connected</span></div>}
        </div>
        <div className="welcome-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-center">£</div><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span></div>
      </section>

      {connectionMessage && <div className="status-message" role="status"><span className="status-mark">{loading ? '◌' : '✓'}</span>{connectionMessage}</div>}
      {isLive && <div className="data-note"><span className="note-icon">i</span><span>Sandbox data only. Merchant labels are cleaned locally; categories are best-effort suggestions. The figures below summarize returned transactions, not your available balance.</span></div>}

      <section className="section-heading" id="activity"><div><span className="section-kicker">CASH FLOW</span><h2>{isLive ? 'Last 30 days' : 'This month'}</h2></div><span className="updated-label">{isLive ? `${transactions.length} transactions loaded` : 'Illustrative sample'}</span></section>
      <section className="metric-grid" aria-label="Cash flow summary">
        <MetricCard label="Money in" value={money(inflow, currency)} detail="Credits in this period" icon="↙" tone="green"/>
        <MetricCard label="Money out" value={money(outflow, currency)} detail="Debits in this period" icon="↗" tone="amber"/>
        <MetricCard label="Net movement" value={`${net < 0 ? '−' : '+'}${money(Math.abs(net), currency)}`} detail={net >= 0 ? 'More in than out' : 'More out than in'} icon="≈" tone={net >= 0 ? 'blue' : 'rose'}/>
        <MetricCard label="Regular payments" value={isLive ? `${recurringCount}` : `${transactions.filter((item) => item.recurring).length}`} detail={isLive ? 'Possible repeats detected' : 'In sample data'} icon="↻" tone="violet"/>
      </section>

      <section className="insight-grid">
        <article className="surface activity-card">
          <div className="surface-heading"><div><span className="section-kicker">OVERVIEW</span><h2>{isLive ? 'Spending categories' : 'Balance movement'}</h2></div><span className="subtle-pill">{isLive ? 'From transactions' : 'Sample only'}</span></div>
          {isLive ? <div className="category-chart">{categories.length ? categories.map((item) => <div className="category-line" key={item.name}><div className="category-line-head"><span><i className={`category-dot dot-${item.index}`}/>{item.name}</span><strong>{money(item.amount, currency)}</strong></div><div className="category-track"><i className={`category-fill fill-${item.index}`} style={{ width: item.width }}/></div></div>) : <div className="empty-panel">No outgoing transactions were returned for this period.</div>}</div> : <SampleBalanceChart transactions={transactions}/>}
          <div className="surface-foot">{isLive ? 'Category suggestions use provider labels and merchant text.' : 'Illustrative trend built from generated sample transactions.'}</div>
        </article>
        <article className="surface summary-card">
          <div className="surface-heading"><div><span className="section-kicker">ACTIVITY</span><h2>At a glance</h2></div><span className="summary-icon">✦</span></div>
          <div className="summary-stat"><span>Transactions in period</span><strong>{periodTransactions.length}</strong></div>
          <div className="summary-stat"><span>Largest outflow</span><strong>{periodTransactions.filter((item) => item.amount < 0).length ? money(Math.max(...periodTransactions.filter((item) => item.amount < 0).map((item) => Math.abs(item.amount))), currency) : money(0, currency)}</strong></div>
          <div className="summary-stat"><span>Category labels</span><strong>{new Set(periodTransactions.map((item) => item.category || 'Other')).size}</strong></div>
          <div className="summary-callout"><span>↗</span><p>{isLive ? 'Use search and category filters to explore the feed. Possible regular payments are pattern matches, not confirmed bills.' : 'Connect the Modelo Sandbox when you’re ready to explore a test bank feed.'}</p></div>
        </article>
      </section>

      <section className="surface transactions-panel" id="transactions">
        <div className="table-head"><div><span className="section-kicker">ACTIVITY FEED</span><h2>Transactions</h2><p>Cleaned descriptions with category suggestions and payment direction.</p></div>
          <div className="table-controls"><button className="export-button" onClick={exportTransactions}>↓ Export all</button><label className="search-wrap"><span aria-hidden="true">⌕</span><span className="sr-only">Search transactions</span><input type="search" placeholder="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)}/></label><label className="sr-only" htmlFor="categoryFilter">Filter category</label><select id="categoryFilter" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{filterOptions.map((name) => <option key={name} value={name}>{name}</option>)}</select><label className="sr-only" htmlFor="sortTransactions">Sort transactions</label><select id="sortTransactions" value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount-high">Largest amount</option><option value="amount-low">Smallest amount</option></select><label className="range-field"><span>Min amount</span><input aria-label="Minimum transaction amount" type="number" min="0" step="0.01" placeholder="0" value={minAmount} onChange={(event) => setMinAmount(event.target.value)}/></label><label className="range-field"><span>Max amount</span><input aria-label="Maximum transaction amount" type="number" min="0" step="0.01" placeholder="Any" value={maxAmount} onChange={(event) => setMaxAmount(event.target.value)}/></label><label className="sr-only" htmlFor="currencyFilter">Filter currency</label><select id="currencyFilter" value={currencyFilter} onChange={(event) => setCurrencyFilter(event.target.value)}><option value="all">All currencies</option>{currencyOptions.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        </div>
        <div className="table-wrap"><table><thead><tr><th>Record</th><th>Merchant / description</th><th>Category</th><th>Date</th><th>Repeat</th><th className="amount-cell">Amount</th></tr></thead><tbody>
          {visible.length ? visible.map((item, index) => <tr key={item.id}><td className="record-number">Transaction {index + 1}</td><td><div className="merchant-cell"><span className="merchant-avatar">{(item.merchant || '?').trim().slice(0, 1).toUpperCase()}</span><span><strong>{item.merchant}</strong><small>{isLive ? 'Modelo Sandbox' : 'Generated sample'}</small></span></div></td><td><span className="category-tag">{item.category || 'Other'}</span></td><td className="date-cell">{dateLabel(item.date)}</td><td>{item.recurring ? <span className="repeat-tag">Possible repeat</span> : <span className="muted-dash">—</span>}</td><td className={`amount-cell${item.amount > 0 ? ' income' : ''}`}>{item.amount > 0 ? '+' : item.amount < 0 ? '−' : ''}{money(Math.abs(item.amount), item.currency || currency)}</td></tr>) : <tr><td className="empty-state" colSpan="6">No transactions match these filters.</td></tr>}
        </tbody></table></div>
        <div className="table-foot"><span>Showing {visible.length} of {transactions.length} transactions</span><span>Search and filters apply to the loaded feed</span></div>
      </section>
      <footer className="footer">Northstar · Personal Open Banking prototype · Sandbox and sample data only</footer>
    </main>
  </div>;
}

