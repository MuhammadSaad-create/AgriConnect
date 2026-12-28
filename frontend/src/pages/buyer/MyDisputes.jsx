import { useCallback, useState } from 'react';
import { Scale } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import {
  Page,
  Card,
  useData,
  orders,
  btn,
  date,
  Links,
} from './BuyerDashboard';
import {
  StatusBadge,
  ErrorMessage,
  LoadingSpinner,
} from '../../components/common/SharedComponents';
function Case({ id, pending }) {
  const q = useData(
    useCallback(
      async (signal) => {
        try {
          return (await api.get('/disputes/' + id, { signal })).data;
        } catch (e) {
          if (e.response?.status === 404) return null;
          throw e;
        }
      },
      [id],
    ),
  );
  const [busy, set] = useState(false),
    [err, fail] = useState('');
  async function submit(e) {
    e.preventDefault();
    const reason = e.currentTarget.elements.reason.value.trim();
    if (reason.length < 5) return fail('Enter at least five characters.');
    if (busy) return;
    set(true);
    fail('');
    try {
      await api.post('/disputes/' + id, { reason });
      q.reload();
    } catch (e) {
      fail(getErrorMessage(e));
    } finally {
      set(false);
    }
  }
  if (q.loading) return <LoadingSpinner message="Checking dispute…" />;
  if (q.error) return <ErrorMessage message={q.error} onRetry={q.reload} />;
  if (q.data)
    return (
      <>
        <StatusBadge status={q.data.status} />
        <p className="mt-2">Submitted {date(q.data.createdAt)}</p>
        <p>{q.data.reason}</p>
        <strong>{q.data.resolution || 'Awaiting administrator review'}</strong>
      </>
    );
  if (!pending)
    return (
      <p>No dispute recorded. Only unconfirmed deliveries are eligible.</p>
    );
  return (
    <form onSubmit={submit}>
      <label className="w-100">
        What went wrong?
        <textarea
          className="form-control my-2"
          rows={4}
          name="reason"
          minLength={5}
          maxLength={500}
          required
        />
      </label>
      <p>Only one dispute can be submitted for this order.</p>
      {err && (
        <p className="text-danger" role="alert">
          {err}
        </p>
      )}
      <button className={btn} disabled={busy}>
        Submit dispute
      </button>
    </form>
  );
}
async function load(signal) {
  const [rows, { data }] = await Promise.all([
    orders(signal),
    api.get('/notifications', { signal }),
  ]);
  return {
    rows: rows.filter((o) => ['DELIVERED', 'COMPLETED'].includes(o.status)),
    pending: new Set(data.pendingDeliveries.map((d) => d.order_id)),
  };
}
export default function MyDisputes() {
  const q = useData(load),
    [id, choose] = useState('');
  return (
    <Page
      title="My disputes"
      description="Select an order to view the decision or report a delivery issue."
      icon={Scale}
      query={q}
    >
      <Links items={{ 'Track deliveries': '/buyer/deliveries' }} />
      <Card>
        {!q.data?.rows.length ? (
          'No delivered orders yet.'
        ) : (
          <>
            <label className="w-100 mb-3">
              Order
              <select
                className="form-select mt-2"
                value={id}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Choose an order</option>
                {q.data.rows.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} · {date(o.createdAt)} · {o.status}
                  </option>
                ))}
              </select>
            </label>
            {id && <Case key={id} id={id} pending={q.data.pending.has(id)} />}
          </>
        )}
      </Card>
    </Page>
  );
}
