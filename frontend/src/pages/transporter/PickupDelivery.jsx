import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ConfirmDialog } from '../../components/common/SharedComponents';
import {
  Page,
  Card,
  useData,
  btn,
  light,
  Links,
} from '../buyer/BuyerDashboard';
import { mine, Job } from './MyAssignments';
import { remember } from './DeliveryHistory';
export default function PickupDelivery() {
  const { user } = useAuth(),
    q = useData(mine);
  const [params, change] = useSearchParams(),
    id = params.get('order');
  const rows = (q.data || []).filter((j) => !id || j.order_id === id);
  const [action, select] = useState(null),
    [msg, notify] = useState(''),
    [error, fail] = useState('');
  function review(e, job) {
    e.preventDefault();
    fail('');
    notify('');
    const pickup = job.status === 'ASSIGNED';
    const evidence = String(
      new FormData(e.currentTarget).get('evidence') || '',
    ).trim();
    if (!pickup && evidence.length < 3)
      return fail('Provide a delivery note of at least three characters.');
    select({ job, evidence, pickup });
  }
  async function confirm() {
    const { job, pickup, evidence } = action;
    const path = '/delivery/' + job.order_id;
    try {
      if (pickup) {
        await api.patch(path + '/pickup');
        notify('Pickup recorded. The shipment is now in transit.');
      } else {
        await api.post(path + '/deliver', { evidence });
        const saved = remember(user?.id, job);
        notify(
          saved
            ? 'Delivery recorded. A local receipt was saved.'
            : 'Delivery recorded on the server. Local receipt storage failed.',
        );
      }
      select(null);
      change({}, { replace: true });
      q.reload();
    } catch (e) {
      throw new Error(getErrorMessage(e));
    }
  }
  return (
    <Page
      title="Pickup & delivery"
      description="Confirm collection at pickup and record evidence after handover."
      icon={PackageCheck}
      query={q}
    >
      <Links
        items={{
          'My assignments': '/transporter/assignments',
          'Delivery history': '/transporter/history',
        }}
      />
      {id && (
        <button className={light + ' mb-3'} onClick={() => change({})}>
          Show all assignments
        </button>
      )}
      {msg && (
        <p className="alert alert-success" role="status">
          {msg}
        </p>
      )}
      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      {!rows.length && <Card>No matching active assignments.</Card>}
      {rows.map((j) => (
        <Job key={j.id} job={j}>
          <form onSubmit={(e) => review(e, j)}>
            {j.status === 'IN_TRANSIT' && (
              <label className="w-100 mb-3">
                Delivery evidence
                <textarea
                  className="form-control"
                  required
                  name="evidence"
                  placeholder="Enter a handover note or receipt reference"
                  minLength={3}
                  maxLength={180}
                />
              </label>
            )}
            <button className={btn}>
              {j.status === 'ASSIGNED' ? 'Confirm pickup' : 'Mark delivered'}
            </button>
          </form>
        </Job>
      ))}
      {action && (
        <ConfirmDialog
          open
          title={action.pickup ? 'Confirm collection?' : 'Confirm handover?'}
          message={
            action.pickup
              ? 'Confirm you collected ' +
                action.job.weight_kg +
                ' kg from ' +
                action.job.pickup +
                '?'
              : 'Mark order ' +
                action.job.order_id +
                ' as delivered with evidence “' +
                action.evidence +
                '”?'
          }
          variant="success"
          confirmText={action.pickup ? 'Collected' : 'Delivered'}
          onCancel={() => select(null)}
          onConfirm={confirm}
        />
      )}
    </Page>
  );
}
