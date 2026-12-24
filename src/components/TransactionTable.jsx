function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export default function TransactionTable({
  rows,
  total,
  isLive,
  currency,
  category,
  categoryOptions,
  onCategoryChange,
  currencyFilter,
  currencyOptions,
  onCurrencyChange,
  sortBy,
  onSortChange,
  minAmount,
  onMinAmountChange,
  maxAmount,
  onMaxAmountChange,
  search,
  onSearchChange,
  onExport,
}) {
  return (
    <section className="surface transactions-panel" id="transactions">
      <div className="table-head">
        <div>
          <span className="section-kicker">ACTIVITY FEED</span>
          <h2>Transactions</h2>
          <p>Search, filter, and sort the loaded activity.</p>
        </div>
        <div className="table-controls">
          <button className="export-button" onClick={onExport}>Export all CSV</button>
          <label className="search-wrap">
            <span aria-hidden="true">⌕</span>
            <span className="sr-only">Search transactions</span>
            <input
              type="search"
              placeholder="Search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </label>
          <label className="sr-only" htmlFor="categoryFilter">Filter category</label>
          <select id="categoryFilter" value={category} onChange={(event) => onCategoryChange(event.target.value)}>
            <option value="all">All categories</option>
            {categoryOptions.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
          <label className="sr-only" htmlFor="sortTransactions">Sort transactions</label>
          <select id="sortTransactions" value={sortBy} onChange={(event) => onSortChange(event.target.value)}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount-high">Largest amount</option>
            <option value="amount-low">Smallest amount</option>
          </select>
          <label className="range-field">
            <span>Min {currency}</span>
            <input
              aria-label={`Minimum amount in ${currency}`}
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={minAmount}
              onChange={(event) => onMinAmountChange(event.target.value)}
            />
          </label>
          <label className="range-field">
            <span>Max {currency}</span>
            <input
              aria-label={`Maximum amount in ${currency}`}
              type="number"
              min="0"
              step="0.01"
              placeholder="Any"
              value={maxAmount}
              onChange={(event) => onMaxAmountChange(event.target.value)}
            />
          </label>
          <label className="sr-only" htmlFor="currencyFilter">Filter currency</label>
          <select id="currencyFilter" value={currencyFilter} onChange={(event) => onCurrencyChange(event.target.value)}>
            <option value="all">All currencies</option>
            {currencyOptions.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Record</th>
              <th>Merchant / description</th>
              <th>Category</th>
              <th>Date</th>
              <th>Repeat</th>
              <th className="amount-cell">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((item, index) => (
              <tr key={item.id}>
                <td className="record-number">Transaction {index + 1}</td>
                <td>
                  <div className="merchant-cell">
                    <span className="merchant-avatar" aria-hidden="true">
                      {(item.merchant || '?').trim().slice(0, 1).toUpperCase()}
                    </span>
                    <span>
                      <strong>{item.merchant}</strong>
                      <small>{isLive ? 'Modelo Sandbox' : 'Generated sample'}</small>
                    </span>
                  </div>
                </td>
                <td><span className="category-tag">{item.category || 'Other'}</span></td>
                <td className="date-cell">{formatDate(item.date)}</td>
                <td>{item.recurring ? <span className="repeat-tag">Possible repeat</span> : <span className="muted-dash">—</span>}</td>
                <td className={`amount-cell${item.amount > 0 ? ' income' : ''}`}>
                  {item.amount > 0 ? '+' : item.amount < 0 ? '−' : ''}
                  {new Intl.NumberFormat('en-GB', {
                    style: 'currency',
                    currency: item.currency || currency,
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }).format(Math.abs(item.amount))}
                </td>
              </tr>
            )) : (
              <tr><td className="empty-state" colSpan="6">No transactions match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="table-foot">
        <span>Showing {rows.length} of {total} transactions</span>
        <span>Amount range uses absolute value</span>
      </div>
    </section>
  );
}

