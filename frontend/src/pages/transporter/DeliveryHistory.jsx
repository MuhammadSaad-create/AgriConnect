import { useState } from 'react';
import { History } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Page, Card, Links } from '../buyer/BuyerDashboard';

// The server currently only lists active jobs. Keep minimal local receipts.
function key(uid) {
  if (!uid) throw new Error('Missing account');
  return 'agriconnect.deliveries.v1.' + uid;
}
function read(uid) {
  const rows = JSON.parse(localStorage.getItem(key(uid)) || '[]');
  if (!Array.isArray(rows)) throw new Error('Invalid history');
  return rows.filter(
    (r) =>
      typeof r?.order === 'string' &&
      typeof r.when === 'string' &&
      Number.isFinite(r.kg),
  );
}
export function remember(uid, job) {
  try {
    const rows = read(uid).filter((r) => r.order !== job.order_id);
    rows.unshift({
      order: job.order_id,
      kg: Number(job.weight_kg),
      when: new Date().toISOString(),
    });
    localStorage.setItem(key(uid), JSON.stringify(rows.slice(0, 200)));
    return true;
  } catch {
    return false;
  }
}
export default function DeliveryHistory() {
  const { user } = useAuth(),
    [term, search] = useState('');
  let rows;
  try {
    rows = read(user?.id).filter((r) =>
      r.order.toLowerCase().includes(term.trim().toLowerCase()),
    );
  } catch {
    rows = null;
  }
  return (
    <Page
      title="Delivery history"
      description="The latest 200 deliveries recorded by this account in this browser. Clearing site data removes this list."
      icon={History}
    >
      <Links items={{ 'Active deliveries': '/transporter/deliveries' }} />
      <input
        type="search"
        className="form-control mb-3"
        placeholder="Find order ID"
        aria-label="Find order ID"
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      {!rows?.length && (
        <Card>
          {rows
            ? 'No matching local receipts.'
            : 'Browser history storage is unavailable.'}
        </Card>
      )}
      {rows?.map((r) => (
        <Card key={r.order}>
          <strong className="text-success">Delivered · {r.kg} kg</strong>
          <p className="my-2">Order {r.order}</p>
          {new Date(r.when).toLocaleString('en-GB', {
            timeZone: 'Asia/Karachi',
          })}{' '}
          PKT
        </Card>
      ))}
    </Page>
  );
}
