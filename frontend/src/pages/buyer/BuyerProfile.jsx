import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { Page, Card, useData, btn, Links } from './BuyerDashboard';
async function mine(signal) {
  try {
    return (await api.get('/orders/buyer-profile/me', { signal })).data;
  } catch (e) {
    if (e.response?.status === 404) return null;
    throw e;
  }
}
export default function BuyerProfile() {
  const q = useData(mine),
    p = q.data;
  const [busy, set] = useState(false),
    [error, fail] = useState('');
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(
      [...new FormData(e.currentTarget)].map(([k, v]) => [k, v.trim()]),
    );
    set(true);
    fail('');
    try {
      await api.post('/orders/buyer-profile', body);
      q.reload();
    } catch (e) {
      fail(getErrorMessage(e));
    } finally {
      set(false);
    }
  }
  return (
    <Page
      title="Buyer profile"
      description="Register your purchasing details once before ordering."
      icon={ClipboardList}
      query={q}
    >
      <Card>
        {p ? (
          <>
            <h4>{p.organizationName}</h4>
            <p>
              {p.buyerType} · {p.location}
            </p>
            <p>Contact · {p.contact}</p>
            <Links items={{ 'Browse crops': '/buyer/marketplace' }} />
          </>
        ) : (
          <form onSubmit={save}>
            <div className="ac-grid ac-grid-2">
              <label>
                Name or organization
                <input
                  className="form-control"
                  name="organizationName"
                  minLength={2}
                  maxLength={150}
                  required
                />
              </label>
              <label>
                Buyer type
                <select name="buyerType" className="form-select">
                  {[
                    'INDIVIDUAL',
                    'RETAILER',
                    'WHOLESALER',
                    'RESTAURANT',
                    'OTHER',
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Location
                <input
                  className="form-control"
                  name="location"
                  minLength={2}
                  maxLength={200}
                  required
                />
              </label>
              <label>
                Contact number
                <input
                  className="form-control"
                  type="tel"
                  name="contact"
                  pattern="[+]?[0-9]{10,15}"
                  placeholder="03001234567"
                  required
                />
              </label>
            </div>
            <p className="mt-3">
              Check your details before saving. Profile editing is unavailable.
            </p>
            {error && (
              <p role="alert" className="text-danger">
                {error}
              </p>
            )}
            <button className={btn} disabled={busy}>
              Create buyer profile
            </button>
          </form>
        )}
      </Card>
    </Page>
  );
}
