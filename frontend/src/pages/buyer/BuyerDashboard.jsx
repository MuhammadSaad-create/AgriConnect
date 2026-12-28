import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBasket, RefreshCw } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import {
  PageHeader,
  LoadingSpinner,
  ErrorMessage,
  StatusBadge,
} from '../../components/common/SharedComponents';

// Shared page helpers keep both role modules within the 14 planned files.
export const money = (n) =>
  new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR' }).format(
    n,
  );
export const date = (d) =>
  d
    ? new Date(d).toLocaleDateString('en-GB', {
        timeZone: 'Asia/Karachi',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';
export const btn = 'ac-btn ac-btn-primary';
export const light = 'ac-btn ac-btn-secondary';
export function Page({ title, description, icon, query, children }) {
  return (
    <div className="ac-page">
      <PageHeader
        title={title}
        description={description}
        icon={icon}
        actions={
          query && (
            <button
              className={light}
              disabled={query.loading}
              onClick={query.reload}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          )
        }
      />
      {query?.loading ? (
        <LoadingSpinner message="Loading records…" />
      ) : query?.error ? (
        <ErrorMessage message={query.error} onRetry={query.reload} />
      ) : (
        children
      )}
    </div>
  );
}
export function Card({ children }) {
  return (
    <section
      className="ac-card ac-card-body mb-3"
      style={{ overflowWrap: 'anywhere' }}
    >
      {children}
    </section>
  );
}
export function useData(load) {
  const [rev, set] = useState(0);
  const [state, update] = useState({ loading: true });
  useEffect(() => {
    const c = new AbortController();
    update({ loading: true });
    load(c.signal)
      .then((data) => {
        if (!c.signal.aborted) update({ data });
      })
      .catch((e) => {
        if (!c.signal.aborted) update({ error: getErrorMessage(e) });
      });
    return () => c.abort();
  }, [load, rev]);
  return { ...state, reload: () => set((x) => x + 1) };
}
export async function orders(signal) {
  const rows = new Map();
  for (let page = 1; ; page++) {
    const { data } = await api.get('/orders', {
      signal,
      params: { page, limit: 100 },
    });
    for (const o of data.data) rows.set(o.id, o);
    if (page >= data.totalPages || !data.data.length) break;
  }
  return [...rows.values()];
}
export function Metrics({ values }) {
  return (
    <div className="ac-grid ac-grid-3">
      {Object.entries(values).map(([label, n]) => (
        <Card key={label}>
          <div className="ac-text-muted">{label}</div>
          <div className="fs-3 fw-bold text-success">{n}</div>
        </Card>
      ))}
    </div>
  );
}
export function Links({ items }) {
  return (
    <div className="d-flex flex-wrap gap-2 mb-3">
      {Object.entries(items).map(([label, url], i) => (
        <Link key={url} className={i ? light : btn} to={url}>
          {label}
        </Link>
      ))}
    </div>
  );
}
export function OrderTitle({ o }) {
  return (
    <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
      <strong>{o.orderNumber}</strong>
      <StatusBadge status={o.status} />
      <strong className="text-success">{money(o.totalAmount)}</strong>
    </div>
  );
}
export default function BuyerDashboard() {
  const q = useData(orders),
    rows = q.data || [];
  return (
    <Page
      title="Purchasing overview"
      description="Check your latest orders and plan your next purchase."
      icon={ShoppingBasket}
      query={q}
    >
      <Metrics
        values={{
          'All orders': rows.length,
          'In transit': rows.filter((o) => o.status === 'IN_TRANSIT').length,
          Completed: rows.filter((o) => o.status === 'COMPLETED').length,
        }}
      />
      <Links
        items={{
          'Browse crops': '/buyer/marketplace',
          'Buyer profile': '/buyer/buyer-profile',
          'Smart matching': '/buyer/smart-matching',
          'Track deliveries': '/buyer/deliveries',
          Payments: '/buyer/payments',
        }}
      />
      <Card>
        <h5>Recent orders</h5>
        {!rows.length && (
          <p>Create your buyer profile before placing your first order.</p>
        )}
        {rows.slice(0, 5).map((o) => (
          <div key={o.id} className="border-top py-3">
            <OrderTitle o={o} />
            {date(o.createdAt)}
          </div>
        ))}
        <Link to="/buyer/orders">View all orders →</Link>
      </Card>
    </Page>
  );
}
