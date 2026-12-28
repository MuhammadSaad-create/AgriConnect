import { Truck } from 'lucide-react';
import api from '../../services/api';
import { Page, Card, Metrics, Links, useData } from '../buyer/BuyerDashboard';
import { mine, Job, Action } from './MyAssignments';
async function load(signal) {
  const [jobs, notes] = await Promise.all([
    mine(signal),
    api.get('/notifications', { signal }),
  ]);
  return { jobs, count: notes.data.availableJobs.length };
}
export default function TransporterDashboard() {
  const q = useData(load),
    jobs = q.data?.jobs || [];
  return (
    <Page
      title="Transport overview"
      description="Plan today's pickups and complete your deliveries."
      icon={Truck}
      query={q}
    >
      <Metrics
        values={{
          'Available jobs': q.data?.count || 0,
          'Awaiting pickup': jobs.filter((j) => j.status === 'ASSIGNED').length,
          'In transit': jobs.filter((j) => j.status === 'IN_TRANSIT').length,
        }}
      />
      <Links
        items={{
          'Available jobs': '/transporter/jobs',
          'Driver profile': '/transporter/driver-profile',
          'All assignments': '/transporter/assignments',
          'Delivery history': '/transporter/history',
        }}
      />
      <h5>Current assignments</h5>
      {!jobs.length && (
        <Card>
          Register your vehicle and claim an eligible job to get started.
        </Card>
      )}
      {jobs.slice(0, 3).map((j) => (
        <Job key={j.id} job={j}>
          <Action job={j} />
        </Job>
      ))}
    </Page>
  );
}
