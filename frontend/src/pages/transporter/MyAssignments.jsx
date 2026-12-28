import { ListChecks } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Page, Card, useData, btn, date } from '../buyer/BuyerDashboard';
import { StatusBadge } from '../../components/common/SharedComponents';

export async function mine(signal) {
  return (await api.get('/transport/mine', { signal })).data;
}
export function Job({ job, children }) {
  return (
    <Card>
      <div className="d-flex flex-wrap gap-2 justify-content-between">
        <strong>
          {job.weight_kg} kg · Requested for {date(job.requested_delivery_date)}
        </strong>
        <StatusBadge status={job.status} />
      </div>
      <small className="ac-text-muted">Order {job.order_id}</small>
      <div className="ac-grid ac-grid-2 my-3">
        <div>
          <strong>Pickup</strong>
          <div>{job.pickup}</div>
        </div>
        <div>
          <strong>Destination</strong>
          <div>{job.delivery_address}</div>
        </div>
      </div>
      {children}
    </Card>
  );
}
export function Action({ job }) {
  return (
    <Link
      className={btn}
      to={
        '/transporter/confirmations?order=' + encodeURIComponent(job.order_id)
      }
    >
      {job.status === 'ASSIGNED' ? 'Review pickup' : 'Record delivery'}
    </Link>
  );
}
export default function MyAssignments() {
  const q = useData(mine);
  return (
    <Page
      title="My assignments"
      description="Your claimed jobs, from collection to delivery."
      icon={ListChecks}
      query={q}
    >
      {!q.data?.length && (
        <Card>
          No current assignments.{' '}
          <Link to="/transporter/jobs">Browse jobs</Link>
        </Card>
      )}
      {q.data?.map((j) => (
        <Job job={j} key={j.id}>
          <Action job={j} />
        </Job>
      ))}
    </Page>
  );
}
