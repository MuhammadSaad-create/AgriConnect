import { useState, useCallback } from 'react';
import { ShoppingCart } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import {
  Page,
  Card,
  useData,
  orders,
  OrderTitle,
  date,
  money,
  light,
  Links,
} from './BuyerDashboard';
import {
  Pagination,
  ConfirmDialog,
  LoadingSpinner,
  ErrorMessage,
} from '../../components/common/SharedComponents';

function Details({ id }) {
  const q = useData(
    useCallback(
      async (signal) => (await api.get('/orders/' + id, { signal })).data,
      [id],
    ),
  );
  if (q.loading) return <LoadingSpinner message="Loading order…" />;
  if (q.error) return <ErrorMessage message={q.error} onRetry={q.reload} />;
  return (
    <div className="mt-3 border-top pt-3">
      {q.data.items.map((i) => (
        <p key={i.id}>
          <strong>{i.title}</strong> · Grade {i.qualityGrade} · {i.quantity}{' '}
          {i.unit} × {money(i.agreedUnitPrice)} = {money(i.lineTotal)}
        </p>
      ))}
      <h6>Order history</h6>
      <ol>
        {q.data.history.map((h, i) => (
          <li key={i}>
            {h.status.replaceAll('_', ' ')} · {date(h.createdAt)}
          </li>
        ))}
      </ol>
    </div>
  );
}
export default function MyOrders() {
  const q = useData(orders);
  const [term, search] = useState(''),
    [page, go] = useState(1),
    [open, expand] = useState(null),
    [cancel, select] = useState(null);
  const rows = (q.data || []).filter((o) =>
    (o.orderNumber + ' ' + o.status.replaceAll('_', ' '))
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 10)));
  async function confirm() {
    try {
      await api.patch('/orders/' + cancel.id + '/cancel');
      select(null);
      q.reload();
    } catch (e) {
      throw new Error(getErrorMessage(e));
    }
  }
  return (
    <Page
      title="My orders"
      description="Review order details and cancel requests before the farmer accepts."
      icon={ShoppingCart}
      query={q}
    >
      <Links
        items={{
          'Browse crops': '/buyer/marketplace',
          'Track deliveries': '/buyer/deliveries',
        }}
      />
      <input
        type="search"
        className="form-control mb-3"
        value={term}
        placeholder="Search order number or status"
        aria-label="Find order"
        onChange={(e) => {
          search(e.target.value);
          go(1);
        }}
      />
      {!rows.length && <Card>No matching orders.</Card>}
      {rows.slice((current - 1) * 10, current * 10).map((o) => (
        <Card key={o.id}>
          <OrderTitle o={o} />
          <p>
            Requested for {date(o.requestedDeliveryDate)} · {o.deliveryAddress}
          </p>
          <div className="d-flex flex-wrap gap-2">
            <button
              className={light}
              aria-expanded={open === o.id}
              onClick={() => expand(open === o.id ? null : o.id)}
            >
              {open === o.id ? 'Hide details' : 'View details'}
            </button>
            {o.status === 'REQUESTED' && (
              <button
                className="ac-btn ac-btn-danger-outline"
                onClick={() => select(o)}
              >
                Cancel order
              </button>
            )}
          </div>
          {open === o.id && <Details id={o.id} />}
        </Card>
      ))}
      <Pagination
        currentPage={current}
        pageSize={10}
        totalItems={rows.length}
        onPageChange={go}
      />
      {cancel && (
        <ConfirmDialog
          open
          title="Cancel order?"
          message={
            'Cancel ' + cancel.orderNumber + ' and release its reserved stock?'
          }
          confirmText="Cancel order"
          cancelText="Keep order"
          onCancel={() => select(null)}
          onConfirm={confirm}
        />
      )}
    </Page>
  );
}
