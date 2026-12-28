import { useState } from 'react';
import { Truck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { Page, Card, useData, btn, date, Links } from '../buyer/BuyerDashboard';
import { ConfirmDialog } from '../../components/common/SharedComponents';
async function jobs(signal) {
  try {
    return (await api.get('/transport/jobs', { signal })).data;
  } catch (e) {
    if (
      e.response?.status === 404 &&
      /register a vehicle/i.test(e.response.data?.message)
    )
      return null;
    throw e;
  }
}
export default function AvailableJobs() {
  const q = useData(jobs),
    [job, select] = useState(null),
    [term, search] = useState(''),
    [msg, notify] = useState('');
  const rows = (q.data || []).filter((j) =>
    j.region.toLowerCase().includes(term.toLowerCase().trim()),
  );
  async function claim() {
    try {
      await api.patch('/transport/jobs/' + job.id + '/claim');
      notify(
        'Job claimed. Open My assignments to see pickup and delivery addresses.',
      );
      select(null);
      q.reload();
    } catch (e) {
      throw new Error(getErrorMessage(e));
    }
  }
  return (
    <Page
      title="Available jobs"
      description="Up to 100 open jobs within your registered vehicle capacity."
      icon={Truck}
      query={q}
    >
      <Links
        items={{
          'My assignments': '/transporter/assignments',
          'Driver profile': '/transporter/driver-profile',
        }}
      />
      {msg && (
        <p className="alert alert-success" role="status">
          {msg}
        </p>
      )}
      {q.data === null ? (
        <Card>Register a vehicle in Driver profile first.</Card>
      ) : (
        <>
          <input
            className="form-control mb-3"
            type="search"
            placeholder="Search pickup region"
            aria-label="Search pickup region"
            value={term}
            onChange={(e) => search(e.target.value)}
          />
          {!rows.length && (
            <Card>No matching jobs. Refresh to check again.</Card>
          )}
          <div className="ac-grid ac-grid-2">
            {rows.map((j) => (
              <Card key={j.id}>
                <h5>{j.region}</h5>
                <p>
                  <strong>{j.weightKg} kg</strong> · Posted {date(j.createdAt)}
                </p>
                <button
                  className={btn}
                  onClick={() => {
                    notify('');
                    select(j);
                  }}
                >
                  Claim job
                </button>
              </Card>
            ))}
          </div>
        </>
      )}
      {job && (
        <ConfirmDialog
          open
          title="Claim job?"
          message={
            'Accept the ' +
            job.weightKg +
            ' kg shipment in ' +
            job.region +
            '? There is no unclaim option.'
          }
          variant="success"
          confirmText="Claim job"
          onConfirm={claim}
          onCancel={() => select(null)}
        />
      )}
    </Page>
  );
}
