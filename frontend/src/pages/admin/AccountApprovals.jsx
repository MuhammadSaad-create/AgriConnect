import {
  Clock3,
  Tractor,
  ShoppingBasket,
  Truck,
} from 'lucide-react';

import {
  ROLES,
} from '../../context/AuthContext';

import {
  StatCard,
} from '../../components/common/SharedComponents';

import UserManagement from './UserManagement';

// ==========================================
// ACCOUNT APPROVAL STATISTICS
// ==========================================

function ApprovalStats({ rows }) {

  // Count pending accounts by role

  const count = (role) =>
    rows.filter(
      (user) => user.role === role
    ).length;

  return (
    <div className="ac-grid ac-grid-4 ac-page-section">

      {/* TOTAL PENDING ACCOUNTS */}

      <StatCard
        title="Pending accounts"
        value={rows.length}
        icon={Clock3}
        color="orange"
        description="Awaiting administrator review"
      />

      {/* PENDING FARMERS */}

      <StatCard
        title="Farmers"
        value={count(ROLES.FARMER)}
        icon={Tractor}
        color="green"
        description="Pending farmer registrations"
      />

      {/* PENDING BUYERS */}

      <StatCard
        title="Buyers"
        value={count(ROLES.BUYER)}
        icon={ShoppingBasket}
        color="blue"
        description="Pending buyer registrations"
      />

      {/* PENDING TRANSPORTERS */}

      <StatCard
        title="Transporters"
        value={count(ROLES.TRANSPORTER)}
        icon={Truck}
        color="purple"
        description="Pending transporter registrations"
      />

    </div>
  );
}

// ==========================================
// ACCOUNT APPROVALS PAGE
// ==========================================

export default function AccountApprovals() {
  return (
    <UserManagement
      approvalsOnly
      Summary={ApprovalStats}
    />
  );
}