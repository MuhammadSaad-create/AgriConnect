import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { Page, Card, useData, btn, Links } from '../buyer/BuyerDashboard';
import { useAuth } from '../../context/AuthContext';
async function registered(signal) {
  try {
    await api.get('/transport/jobs', { signal });
    return true;
  } catch (e) {
    if (
      e.response?.status === 404 &&
      /register a vehicle/i.test(e.response.data?.message)
    )
      return false;
    throw e;
  }
}
export default function DriverProfile() {
  const q = useData(registered),
    { user } = useAuth();
  const [busy, set] = useState(false),
    [err, fail] = useState(''),
    [vehicle, save] = useState(null);
  async function register(e) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const body = {
      vehicle: f.get('vehicle').trim(),
      registration: f.get('registration').trim().toUpperCase(),
      capacityKg: Number(f.get('capacityKg')),
    };
    if (body.vehicle.length < 2) return fail('Enter the vehicle type.');
    set(true);
    fail('');
    try {
      const { data } = await api.post('/transport/profile', body);
      save(data);
      q.reload();
    } catch (e) {
      fail(getErrorMessage(e));
    } finally {
      set(false);
    }
  }
  return (
    <Page
      title="Driver profile"
      description="Register one vehicle to see jobs within its capacity."
      icon={ShieldCheck}
      query={q}
    >
      <Card>
        <h5>{user?.fullName}</h5>
        {q.data ? (
          <>
            <p className="text-success">Your vehicle is registered.</p>
            {vehicle ? (
              <p>
                {vehicle.vehicle} · {vehicle.registration} ·{' '}
                {vehicle.capacityKg} kg
              </p>
            ) : (
              <p>
                Vehicle details cannot be retrieved through the current driver
                API.
              </p>
            )}
            <Links items={{ 'Browse jobs': '/transporter/jobs' }} />
          </>
        ) : (
          <form onSubmit={register}>
            <div className="ac-grid ac-grid-3">
              <label>
                Vehicle type
                <input
                  name="vehicle"
                  className="form-control"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Pickup truck"
                />
              </label>
              <label>
                Registration
                <input
                  name="registration"
                  className="form-control text-uppercase"
                  pattern="[a-zA-Z0-9\\-]{3,30}"
                  placeholder="ABC-123"
                  required
                />
              </label>
              <label>
                Capacity (kg)
                <input
                  name="capacityKg"
                  className="form-control"
                  type="number"
                  min="1"
                  max="100000"
                  required
                />
              </label>
            </div>
            <p className="mt-3">
              Check the registration and capacity carefully. You cannot edit
              these details here after saving.
            </p>
            {err && (
              <p role="alert" className="text-danger">
                {err}
              </p>
            )}
            <button className={btn} disabled={busy}>
              Register vehicle
            </button>
          </form>
        )}
      </Card>
    </Page>
  );
}
