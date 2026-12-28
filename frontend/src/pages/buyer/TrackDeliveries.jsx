import { useState } from 'react';
import { MapPin } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { ConfirmDialog } from '../../components/common/SharedComponents';
import {
  Page,
  Card,
  useData,
  orders,
  OrderTitle,
  date,
  btn,
  Links,
} from './BuyerDashboard';
async function track(signal) {
  const [rows, { data }] = await Promise.all([
    orders(signal),
    api.get('/notifications', { signal }),
  ]);
  return {
    rows: rows.filter((o) =>
      [
        'PROCESSING',
        'READY_FOR_PICKUP',
        'IN_TRANSIT',
        'DELIVERED',
        'COMPLETED',
      ].includes(o.status),
    ),
    pending: new Set(data.pendingDeliveries.map((d) => d.order_id)),
  };
}
export default function TrackDeliveries() {
  const q = useData(track),
    [order, select] = useState(null),
    [message, notify] = useState('');
  async function confirm() {
    try {
      await api.patch('/delivery/' + order.id + '/confirm');
      notify(
        'Receipt confirmed for ' +
          order.orderNumber +
          '. You can now record payment.',
      );
      select(null);
      q.reload();
    } catch (e) {
      throw new Error(getErrorMessage(e));
    }
  }
  return (
    <Page
      title="Track deliveries"
      description="Refresh to check progress. Report any delivery issue before confirming receipt."
      icon={MapPin}
      query={q}
    >
      <Links
        items={{
          'My disputes': '/buyer/disputes',
          Payments: '/buyer/payments',
        }}
      />
      {message && (
        <p className="alert alert-success" role="status">
          {message}
        </p>
      )}
      {!q.data?.rows.length && <Card>No deliveries to track yet.</Card>}
      {q.data?.rows.map((o) => (
        <Card key={o.id}>
          <OrderTitle o={o} />
          <p>
            Requested for {date(o.requestedDeliveryDate)} · {o.deliveryAddress}
          </p>
          {o.status === 'DELIVERED' &&
            (q.data.pending.has(o.id) ? (
              <button className={btn} onClick={() => select(o)}>
                Confirm receipt
              </button>
            ) : (
              <small>
                Check disputes or payments if receipt confirmation is
                unavailable.
              </small>
            ))}
        </Card>
      ))}
      {order && (
        <ConfirmDialog
          open
          title="Confirm receipt?"
          message={
            'Confirm only if you received and inspected ' +
            order.orderNumber +
            '. You cannot open a dispute after confirmation.'
          }
          variant="success"
          confirmText="I received it"
          onCancel={() => select(null)}
          onConfirm={confirm}
        />
      )}
    </Page>
  );
}
