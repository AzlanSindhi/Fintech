import { useMemo, useState } from 'react';

const today = new Date();
today.setHours(12, 0, 0, 0);
const merchants = [
  { merchant: 'ACME PAYROLL', category: 'Income', amount: 2480, day: 1, recurring: true, income: true },
  { merchant: 'NORTHSIDE HOMES RENT', category: 'Housing', amount: 925, day: 2, recurring: true },
  { merchant: 'CITY UTILITIES', category: 'Utilities', amount: 96, day: 5, recurring: true },
  { merchant: 'TESCO STORES 2841', category: 'Groceries', amount: 42, day: 7 },
  { merchant: 'OCTOPUS ENERGY', category: 'Utilities', amount: 74, day: 9, recurring: true },
  { merchant: 'TFL TRAVEL CH', category: 'Transport', amount: 34, day: 11 },
  { merchant: 'NETFLIX.COM', category: 'Subscriptions', amount: 10.99, day: 13, recurring: true },
  { merchant: 'SAINSBURYS LOCAL', category: 'Groceries', amount: 28, day: 15 },
  { merchant: 'BOOTHS PHARMACY', category: 'Health', amount: 18, day: 17 },
  { merchant: 'VODAFONE UK', category: 'Utilities', amount: 25, day: 19, recurring: true },
  { merchant: 'PRET A MANGER', category: 'Eating out', amount: 13, day: 21 },
  { merchant: 'LIDL GB', category: 'Groceries', amount: 57, day: 23 },
  { merchant: 'SPOTIFY UK', category: 'Subscriptions', amount: 11, day: 25, recurring: true },
  { merchant: 'TRAINLINE', category: 'Transport', amount: 36, day: 27 },
];
const currency = (amount) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(amount);

function createTransactions(stress) {
  const result = [];
  for (let monthsAgo = 2; monthsAgo >= 0; monthsAgo -= 1) merchants.forEach((item, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - monthsAgo, item.day, 12);
    if (date > today) return;
    const wave = 1 + ((((index * 7) + (monthsAgo * 3)) % 9) - 4) * 0.035;
    let amount = item.amount * wave;
    if (stress && item.income) amount *= 0.76;
    if (stress && ['Housing', 'Utilities'].includes(item.category)) amount *= 1.18;
    result.push({ ...item, date, amount: item.income ? amount : -amount });
  });
  if (stress) [-4, -10, -17, -24].forEach((daysAgo, index) => {
    const date = new Date(today); date.setDate(date.getDate() + daysAgo);
    result.push({ date, merchant: ['CAR REPAIR GARAGE', 'COUNCIL TAX', 'GROCERY MARKET', 'DENTAL CLINIC'][index], category: ['Transport', 'Housing', 'Groceries', 'Health'][index], amount: -[235, 132, 108, 86][index], recurring: false });
  });
  return result.sort((a, b) => b.date - a.date);
}

function Metric({ label, value, icon, caption, positive }) {
  return <article className="card metric-card"><div className="metric-head">{label}<span className="metric-icon">{icon}</span></div><div className={`metric-value${positive ? ' positive' : ''}`}>{value}</div><div className="metric-caption">{caption}</div></article>;
}

function BalanceChart({ balances }) {
  const w = 700, h = 220, p = { l: 50, r: 10, t: 12, b: 28 };
  const values = balances.map((item) => item.balance);
  let min = Math.min(0, ...values), max = Math.max(...values);
  if (min === max) max = min + 1;
  const pad = (max - min) * 0.12; min -= pad; max += pad;
  const x = (i) => p.l + (balances.length < 2 ? 0 : i * (w - p.l - p.r) / (balances.length - 1));
  const y = (v) => p.t + (max - v) * (h - p.t - p.b) / (max - min);
  const points = balances.map((item, i) => `${x(i)},${y(item.balance)}`).join(' ');
  return <svg className="balance-chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Simulated balance trend over 90 days">
    <defs><linearGradient id="balanceFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#637ef5" stopOpacity=".2"/><stop offset="1" stopColor="#637ef5" stopOpacity="0"/></linearGradient></defs>
    {Array.from({ length: 5 }, (_, i) => { const val = max - (max - min) * i / 4, yy = y(val); return <g key={i}><line className="chart-grid" x1={p.l} x2={w-p.r} y1={yy} y2={yy}/><text className="chart-label" x={p.l-8} y={yy+3} textAnchor="end">£{(val/1000).toFixed(1)}k</text></g>; })}
    {min < 0 && max > 0 && <line className="chart-zero" x1={p.l} x2={w-p.r} y1={y(0)} y2={y(0)}/>}
    <polygon className="chart-area" points={`${p.l},${h-p.b} ${points} ${w-p.r},${h-p.b}`}/><polyline className="chart-line" points={points}/>
    <text className="chart-label" x={p.l} y={h-5}>90 days ago</text><text className="chart-label" x={w-p.r} y={h-5} textAnchor="end">Today</text>
  </svg>;
}

export default function App() {
  const [scenario, setScenario] = useState('steady');
  const [liveTransactions, setLiveTransactions] = useState(null);
  const [sandboxAccount, setSandboxAccount] = useState('');
  const [connectionMessage, setConnectionMessage] = useState('');
  const [loadingSandbox, setLoadingSandbox] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [activeNav, setActiveNav] = useState('Overview');
  const stress = scenario === 'stress';
  const demoTransactions = useMemo(() => createTransactions(stress), [stress]);
  const transactions = liveTransactions || demoTransactions;
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const recent = transactions.filter((item) => item.date >= monthStart);
  const income = recent.filter((item) => item.amount > 0).reduce((sum, item) => sum + item.amount, 0);
  const spending = recent.filter((item) => item.amount < 0).reduce((sum, item) => sum - item.amount, 0);
  const net = income - spending;
  let balance = stress ? 410 : 1120;
  const balances = [...transactions].sort((a, b) => a.date - b.date).map((item) => { balance += item.amount; return { date: item.date, balance }; });
  const minBalance = Math.min(...balances.map((item) => item.balance), balance);
  const recurring = recent.filter((item) => item.recurring && item.amount < 0).reduce((sum, item) => sum - item.amount, 0);
  const totals = recent.filter((item) => item.amount < 0).reduce((acc, item) => { acc[item.category] = (acc[item.category] || 0) - item.amount; return acc; }, {});
  const categories = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const maxCategory = categories[0]?.[1] || 1;
  const comfortable = minBalance > 150 && net > 0;
  const visible = transactions.filter((item) => (category === 'all' || category === item.category) && `${item.merchant} ${item.category}`.toLowerCase().includes(search.toLowerCase()) && (activeNav !== 'Recurring payments' || item.recurring)).slice(0, 20);
  const metricData = [
    ['Monthly income', currency(income), '↗', 'Simulated deposits'],
    ['Monthly spending', currency(spending), '↘', `Across ${new Set(recent.filter((item) => item.amount < 0).map((item) => item.category)).size} categories`],
    ['Net cash flow', `${net < 0 ? '−' : ''}${currency(Math.abs(net))}`, net >= 0 ? '＋' : '−', net >= 0 ? 'Income exceeds outgoings' : 'Outgoings exceed income'],
    ['Recurring outgoings', currency(recurring), '◷', 'Detected regular payments'],
  ];
  const goTo = (name) => {
    setActiveNav(name);
    const target = { 'Transactions': 'transactions', 'Recurring payments': 'transactions', 'Cash flow': 'cash-flow', 'Risk signals': 'risk-signals' }[name];
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); else window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const navItems = [['Overview','◫'],['Transactions','⇄'],['Recurring payments','◷'],['Cash flow','⌁'],['Risk signals','◎']];
  async function loadSandboxTransactions() {
    setLoadingSandbox(true);
    setConnectionMessage('Connecting to Yapily Sandbox…');
    try {
      const response = await fetch('/api/yapily/transactions');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load sandbox transactions.');
      setSandboxAccount(result.accountName || 'Modelo Sandbox account');
      setLiveTransactions(result.transactions.map((item) => ({ ...item, date: new Date(item.date) })));
      setConnectionMessage(`Loaded ${result.transactions.length} transactions from ${result.accountName || 'the first authorized sandbox account'}.`);
    } catch (error) {
      setConnectionMessage(`${error.message} Check that the local API is running and your .env is set.`);
    } finally {
      setLoadingSandbox(false);
    }
  }

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">↗</span>northstar <span className="brand-demo">/ demo</span></div>
      <div className="side-section"><div className="eyebrow">WORKSPACE</div><nav className="nav-list" aria-label="Main navigation">{navItems.map(([name, icon]) => <button key={name} className={`nav-item${activeNav === name ? ' active' : ''}`} onClick={() => goTo(name)}><span className="nav-icon" aria-hidden="true">{icon}</span>{name}</button>)}</nav></div>
      <div className="side-bottom"><strong>Prototype mode</strong><span>{liveTransactions ? 'Yapily Sandbox mock data loaded through the local API.' : 'Synthetic sample data. Load the Yapily Sandbox when your local API is configured.'}</span></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><div className="breadcrumb">Personal finance <span>/</span> Overview</div><h1>Financial overview</h1></div><div className="topbar-actions"><label className="sr-only" htmlFor="scenario">Demo scenario</label><select id="scenario" className="scenario-select" value={scenario} onChange={(event) => setScenario(event.target.value)} disabled={Boolean(liveTransactions)}><option value="steady">Steady month</option><option value="stress">Cash flow squeeze</option></select><button className="connect-button" onClick={loadSandboxTransactions} disabled={loadingSandbox}>{loadingSandbox ? 'Loading…' : liveTransactions ? 'Refresh sandbox' : 'Load Yapily sandbox'}</button><div className="avatar" title="Demo profile">A</div></div></header>
      <div className="demo-notice"><span className="notice-dot"/><span><strong>{liveTransactions ? 'Yapily Sandbox' : 'Demo data'}</strong> — {liveTransactions ? `mock transactions from ${sandboxAccount}; category labels may be missing and recurring payments are not assessed.` : 'invented transactions for exploration. Click “Load Yapily sandbox” to fetch mock transactions.'}</span></div>
      {connectionMessage && <p className="connection-message" role="status">{connectionMessage}</p>}
      <section className="metric-grid" aria-label="Monthly summary">{metricData.map(([label, value, icon, caption], i) => <Metric key={label} label={label} value={value} icon={icon} caption={caption} positive={i === 2 && net >= 0}/>)}</section>
      {!liveTransactions && <section className="middle-grid" id="cash-flow"><article className="card panel"><div className="panel-head"><div><h2>Balance trend</h2><p>Estimated daily closing balance · GBP</p></div><div className="legend"><span>Balance</span><span>Income</span></div></div><BalanceChart balances={balances}/></article>
        <article className="card panel"><div className="panel-head"><div><h2>Where it went</h2><p>Spending by category</p></div><span className="pill">This month</span></div><div className="category-list">{categories.slice(0,6).map(([name, amount]) => <div className="category-row" key={name}><span className="category-name">{name}</span><span className="category-amount">{currency(amount)}</span><div className="bar"><i style={{ width: `${Math.max(5, amount/maxCategory*100)}%` }}/></div></div>)}</div></article></section>}
      {!liveTransactions && <section className={`card buffer-card${comfortable ? '' : ' warn'}`} id="risk-signals"><div className="buffer-badge">{comfortable ? '✓' : '!'}</div><div className="buffer-copy"><strong>Cash flow buffer</strong><span>{comfortable ? 'Simulated month stays above the demo buffer threshold.' : 'Simulated balance approaches a low buffer. Review this scenario; it is not a credit decision.'}</span></div><strong className="buffer-score">{comfortable ? 'Comfortable' : 'Tight buffer'}</strong></section>}
      {liveTransactions && <section className="card live-explainer"><strong>About these figures</strong><span>Income, spending and net flow are calculated from the transactions returned by Yapily for the current month. They are not a current account balance. Some sandbox transactions may have no category, and recurring payments are not identified.</span></section>}
      <section className="card transactions-panel" id="transactions"><div className="table-head"><div><h2>Recent transactions</h2><p>Cleaned merchant names · category suggestions</p></div><div className="table-controls"><label className="sr-only" htmlFor="search">Search transactions</label><input id="search" type="search" placeholder="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)}/><label className="sr-only" htmlFor="categoryFilter">Filter by category</label><select id="categoryFilter" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{[...new Set(transactions.map((item) => item.category))].sort().map((name) => <option key={name} value={name}>{name}</option>)}</select></div></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Merchant / description</th><th>Category</th><th>{liveTransactions ? 'Recurring status' : 'Recurring'}</th><th className="amount-cell">Amount</th></tr></thead><tbody>{visible.length ? visible.map((item, i) => <tr key={`${item.merchant}-${item.date.toISOString()}-${i}`}><td>{item.date.toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</td><td><div className="merchant">{item.merchant}</div><div className="submerchant">{liveTransactions ? 'Yapily Sandbox transaction' : 'Synthetic demo feed'}</div></td><td><span className="pill">{item.category || 'Uncategorised'}</span></td><td>{liveTransactions ? <span className="not-recurring">Not assessed</span> : item.recurring ? <span className="pill recurring-pill">Recurring</span> : <span className="not-recurring">—</span>}</td><td className={`amount-cell${item.amount > 0 ? ' income' : ''}`}>{item.amount > 0 ? '+' : '−'}{currency(Math.abs(item.amount))}</td></tr>) : <tr><td className="empty-state" colSpan="5">No transactions match your search.</td></tr>}</tbody></table></div>
        <div className="table-foot"><span>Showing {visible.length} of {transactions.length} {liveTransactions ? 'sandbox' : 'synthetic'} transactions</span><span>Amounts shown in GBP (£)</span></div></section>
      <footer className="footer">Northstar prototype · synthetic data · personal learning project</footer>
    </main>
  </div>;
}

