import { MapPin } from 'lucide-react';
import { Page, Card, useData, Links } from '../buyer/BuyerDashboard';
import { mine, Job, Action } from './MyAssignments';
export default function ActiveDeliveries() {
  const q = useData(mine),
    active = q.data?.filter((j) => j.status === 'IN_TRANSIT') || [];
  return (
    <Page
      title="Active deliveries"
      description="Shipments collected and currently on the way to buyers."
      icon={MapPin}
      query={q}
    >
      <Links
        items={{
          'All assignments': '/transporter/assignments',
          'Delivery history': '/transporter/history',
        }}
      />
      {!active.length && (
        <Card>
          No shipments in transit. Confirm pickup on an assigned job to start a
          delivery.
        </Card>
      )}
      {active.map((j) => (
        <Job key={j.id} job={j}>
          <Action job={j} />
        </Job>
      ))}
    </Page>
  );
}
