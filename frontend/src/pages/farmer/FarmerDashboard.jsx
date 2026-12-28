import {
  useEffect,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  Tractor,
  Wheat,
  ShoppingCart,
  Wallet,
  RefreshCw,
  AlertTriangle,
  Clock3,
  CheckCircle2,
  ArrowRight,
  PlusCircle,
  Package,
  Truck,
  TrendingUp,
  ShieldCheck,
  MapPin,
  CircleAlert,
  Store,
  ChartColumn,
  Leaf,
  CreditCard,
} from 'lucide-react';

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  useAuth,
} from '../../context/AuthContext';

import {
  AVAILABLE_ROUTES,
} from '../../components/layout/Sidebar';

import {
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const REFRESH_INTERVAL = 60000;

const CHART_COLORS = {
  Active: '#17683d',
  Inactive: '#dc3545',
  'Sold out': '#e59b21',
};

// ==========================================
// QUICK ACTIONS
// ==========================================

const QUICK_ACTIONS = [
  {
    label: 'Farmer profile',
    path: '/farmer/farm-profile',
    icon: Tractor,
  },

  {
    label: 'Add crop',
    path: '/farmer/add-crop',
    icon: PlusCircle,
  },

  {
    label: 'My crops',
    path: '/farmer/crops',
    icon: Wheat,
  },

  {
    label: 'Incoming orders',
    path: '/farmer/orders',
    icon: ShoppingCart,
  },

  {
    label: 'Transportation',
    path: '/farmer/transport',
    icon: Truck,
  },

  {
    label: 'Payments',
    path: '/farmer/payments',
    icon: Wallet,
  },

  {
    label: 'Marketplace',
    path: '/farmer/marketplace',
    icon: Store,
  },

  {
    label: 'Market prices',
    path: '/farmer/market-prices',
    icon: TrendingUp,
  },
];

// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// FORMAT MONEY
// ==========================================

function formatMoney(value) {
  if (value === null || value === undefined) {
    return '—';
  }

  const amount = String(value);

  if (!/^\d+(\.\d+)?$/.test(amount)) {
    return '—';
  }

  const [whole, decimal = ''] = amount.split('.');

  return (
    'PKR ' +
    BigInt(whole).toLocaleString('en-PK') +
    '.' +
    decimal.padEnd(2, '0').slice(0, 2)
  );
}

// ==========================================
// CALCULATE CONFIRMED PAYMENT TOTAL
// ==========================================

function calculateConfirmedPayments(payments) {
  const totalPaisa = payments
    .filter((payment) =>
      payment.status === 'CONFIRMED'
    )
    .reduce((total, payment) => {

      const amount = String(
        payment.amount || '0'
      );

      const [whole, decimal = ''] =
        amount.split('.');

      return (
        total +
        BigInt(whole) * 100n +
        BigInt(
          decimal.padEnd(2, '0').slice(0, 2)
        )
      );

    }, 0n);

  return (
    (totalPaisa / 100n).toString() +
    '.' +
    (totalPaisa % 100n)
      .toString()
      .padStart(2, '0')
  );
}

// ==========================================
// SAFE NAVIGATION LINK
// ==========================================

function DashboardLink({
  path,
  label,
}) {
  const available =
    AVAILABLE_ROUTES.includes(path);

  if (!available) {
    return (
      <span className="ac-farmer-coming-soon">

        <Clock3 size={14} />

        Coming soon

      </span>
    );
  }

  return (
    <Link
      to={path}
      className="ac-btn ac-btn-secondary ac-btn-sm"
    >

      {label}

      <ArrowRight size={15} />

    </Link>
  );
}

// ==========================================
// QUICK ACTION COMPONENT
// ==========================================

function QuickAction({ item }) {
  const Icon = item.icon;

  const available =
    AVAILABLE_ROUTES.includes(item.path);

  const content = (
    <>
      <div className="ac-farmer-action-icon">

        <Icon
          size={23}
          strokeWidth={1.8}
        />

      </div>

      <span>

        {item.label}

      </span>

      {available ? (

        <ArrowRight size={16} />

      ) : (

        <Clock3 size={15} />

      )}

    </>
  );

  if (!available) {
    return (
      <div
        className="ac-farmer-action disabled"
        aria-disabled="true"
        title="Coming soon"
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={item.path}
      className="ac-farmer-action"
    >
      {content}
    </Link>
  );
}

// ==========================================
// REUSABLE DASHBOARD CARD
// ==========================================

function DashboardCard({
  title,
  icon: Icon,
  action,
  children,
}) {
  return (
    <section className="ac-card ac-farmer-card">

      <div className="ac-card-header">

        <h3 className="d-flex align-items-center gap-2">

          <Icon size={19} />

          {title}

        </h3>

        {action}

      </div>

      <div className="ac-card-body">

        {children}

      </div>

    </section>
  );
}

// ==========================================
// MAIN FARMER DASHBOARD
// ==========================================

export default function FarmerDashboard() {

  const { user } = useAuth();

  // ========================================
  // FARMER DATA STATES
  // ========================================

  const [profile, setProfile] = useState(null);

  const [crops, setCrops] = useState([]);

  const [orders, setOrders] = useState([]);

  const [payments, setPayments] = useState([]);

  const [notifications, setNotifications] =
    useState({});

  // ========================================
  // STATISTICS STATES
  // ========================================

  const [totalCrops, setTotalCrops] =
    useState(0);

  const [activeCrops, setActiveCrops] =
    useState(0);

  const [inactiveCrops, setInactiveCrops] =
    useState(0);

  const [soldOutCrops, setSoldOutCrops] =
    useState(0);

  const [totalOrders, setTotalOrders] =
    useState(0);

  // ========================================
  // INTERFACE STATES
  // ========================================

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  const [lastUpdated, setLastUpdated] =
    useState('');

  // ========================================
  // FETCH FARMER DASHBOARD DATA
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadDashboard() {

      setRefreshing(true);
      setError('');

      try {

        // A newly registered farmer may
        // not have created a farm profile yet.

        const profileRequest = api.get(
          '/crop-listings/farmer-profile/me',
          { signal }
        ).catch((err) => {

          if (err.response?.status === 404) {
            return { data: null };
          }

          throw err;
        });

        const [
          profileResponse,
          cropsResponse,
          activeResponse,
          inactiveResponse,
          soldOutResponse,
          ordersResponse,
          paymentsResponse,
          notificationsResponse,
        ] = await Promise.all([

          // FARMER PROFILE

          profileRequest,

          // RECENT CROP LISTINGS

          api.get('/crop-listings/mine', {
            params: {
              page: 1,
              limit: 5,
            },
            signal,
          }),

          // ACTIVE CROP COUNT

          api.get('/crop-listings/mine', {
            params: {
              page: 1,
              limit: 1,
              status: 'ACTIVE',
            },
            signal,
          }),

          // INACTIVE CROP COUNT

          api.get('/crop-listings/mine', {
            params: {
              page: 1,
              limit: 1,
              status: 'INACTIVE',
            },
            signal,
          }),

          // SOLD OUT CROP COUNT

          api.get('/crop-listings/mine', {
            params: {
              page: 1,
              limit: 1,
              status: 'SOLD_OUT',
            },
            signal,
          }),

          // RECENT ORDERS

          api.get('/orders', {
            params: {
              page: 1,
              limit: 5,
            },
            signal,
          }),

          // PAYMENT HISTORY

          api.get('/payments/history', {
            signal,
          }),

          // FARMER NOTIFICATIONS

          api.get('/notifications', {
            signal,
          }),

        ]);

        if (signal.aborted) return;

        // VALIDATE BACKEND RESPONSES

        const listingResponses = [
          cropsResponse.data,
          activeResponse.data,
          inactiveResponse.data,
          soldOutResponse.data,
        ];

        if (
          listingResponses.some(
            (response) =>
              !Array.isArray(response?.data) ||
              !Number.isInteger(response?.total)
          ) ||
          !Array.isArray(ordersResponse.data?.data) ||
          !Number.isInteger(ordersResponse.data?.total) ||
          !Array.isArray(paymentsResponse.data) ||
          !notificationsResponse.data ||
          !Array.isArray(
            notificationsResponse.data.urgencyAlerts
          ) ||
          !Array.isArray(
            notificationsResponse.data.pendingOrders
          ) ||
          !Array.isArray(
            notificationsResponse.data.pendingPayments
          )
        ) {
          throw new Error(
            'Unexpected farmer dashboard response.'
          );
        }

        // SAVE PROFILE INFORMATION

        setProfile(profileResponse.data);

        // SAVE CROPS

        setCrops(cropsResponse.data.data);

        setTotalCrops(cropsResponse.data.total);

        setActiveCrops(activeResponse.data.total);

        setInactiveCrops(inactiveResponse.data.total);

        setSoldOutCrops(soldOutResponse.data.total);

        // SAVE ORDERS

        setOrders(ordersResponse.data.data);

        setTotalOrders(ordersResponse.data.total);

        // SAVE PAYMENTS

        setPayments(paymentsResponse.data);

        // SAVE NOTIFICATIONS

        setNotifications(notificationsResponse.data);

        // SAVE REFRESH TIME

        setLastUpdated(
          new Date().toLocaleTimeString(
            'en-GB',
            {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: true,
              timeZone: 'Asia/Karachi',
            }
          )
        );

      } catch (err) {

        if (!signal.aborted) {
          setError(getErrorMessage(err));
        }

      } finally {

        if (!signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }

      }
    }

    loadDashboard();

    return () => controller.abort();

  }, [revision, user?.id]);

  // ========================================
  // AUTOMATIC REFRESH
  // ========================================

  useEffect(() => {

    const interval = window.setInterval(() => {

      if (
        document.visibilityState === 'visible' &&
        !refreshing &&
        !loading
      ) {
        setRevision((previous) => previous + 1);
      }

    }, REFRESH_INTERVAL);

    return () => window.clearInterval(interval);

  }, [refreshing, loading]);

  // ========================================
  // MANUAL REFRESH
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // FARMER INFORMATION
  // ========================================

  const firstName = user?.fullName
    ?.trim()
    .split(/\s+/)[0];

  const verified =
    profile?.verificationStatus === 'APPROVED';

  // ========================================
  // NOTIFICATION INFORMATION
  // ========================================

  const urgentCrops =
    notifications.urgencyAlerts || [];

  const pendingOrders =
    notifications.pendingOrders || [];

  const pendingPayments =
    notifications.pendingPayments || [];

  // ========================================
  // PAYMENT STATISTICS
  // ========================================

  const confirmedPayments = payments.filter(
    (payment) => payment.status === 'CONFIRMED'
  );

  const confirmedAmount =
    calculateConfirmedPayments(payments);

  // ========================================
  // CROP DISTRIBUTION CHART DATA
  // ========================================

  const cropChart = [
    {
      name: 'Active',
      value: activeCrops,
    },
    {
      name: 'Inactive',
      value: inactiveCrops,
    },
    {
      name: 'Sold out',
      value: soldOutCrops,
    },
  ].filter((item) => item.value > 0);

  // ========================================
  // INITIAL LOADING
  // ========================================

  if (loading) {
    return (
      <LoadingSpinner
        message="Loading farmer dashboard..."
      />
    );
  }

  // ========================================
  // INITIAL ERROR
  // ========================================

  if (error && !lastUpdated) {
    return (
      <div className="ac-page">

        <ErrorMessage
          message={error}
          onRetry={refresh}
        />

      </div>
    );
  }

  // ========================================
  // MAIN DASHBOARD INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-farmer-banner {
          position: relative;
          overflow: hidden;
          border-radius: 20px;
          background: linear-gradient(
            125deg,
            #0b3c28,
            #17683d
          );
          padding: 32px;
          color: #ffffff;
        }

        .ac-farmer-banner-inner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }

        .ac-farmer-banner h2 {
          font-size: 27px;
          font-weight: 700;
          color: #ffffff;
          margin-bottom: 10px;
          overflow-wrap: anywhere;
        }

        .ac-farmer-banner p {
          color: #d3eadb;
          font-size: 14px;
          line-height: 1.7;
          margin-bottom: 16px;
        }

        .ac-farmer-banner-icon {
          color: #d5f58d;
          opacity: 0.9;
          flex-shrink: 0;
        }

        .ac-farmer-farm-name {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border-radius: 30px;
          background: rgba(255,255,255,0.14);
          border: 1px solid rgba(255,255,255,0.15);
          padding: 8px 14px;
          font-size: 13px;
          font-weight: 500;
          color: #ffffff;
          max-width: 100%;
          overflow-wrap: anywhere;
        }

        .ac-farmer-card {
          min-width: 0;
          overflow: hidden;
        }

        .ac-farmer-verification {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 20px;
          border-radius: 14px;
          flex-wrap: wrap;
        }

        .ac-farmer-verification.approved {
          background: #edf7ef;
          border: 1px solid #cce7d3;
          color: #17683d;
        }

        .ac-farmer-verification.pending {
          background: #fff8e8;
          border: 1px solid #f0dfb3;
          color: #956009;
        }

        .ac-farmer-verification.rejected {
          background: #fff0f0;
          border: 1px solid #efc7c7;
          color: #b4232c;
        }

        .ac-farmer-verification-info {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          min-width: 0;
        }

        .ac-farmer-verification-info strong {
          font-size: 15px;
          display: block;
          margin-bottom: 5px;
        }

        .ac-farmer-verification-info p {
          font-size: 13px;
          margin: 0;
          line-height: 1.7;
        }

        .ac-farmer-actions-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0,1fr));
          gap: 15px;
        }

        .ac-farmer-action {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #ffffff;
          border: 1px solid #e0eae3;
          padding: 17px;
          border-radius: 14px;
          text-decoration: none;
          color: #173d29;
          font-size: 13px;
          font-weight: 600;
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease,
            border-color 0.2s ease;
        }

        .ac-farmer-action span {
          flex: 1;
          min-width: 0;
          overflow-wrap: anywhere;
        }

        .ac-farmer-action:not(.disabled):hover {
          color: #17683d;
          transform: translateY(-3px);
          border-color: #a4cbb0;
          box-shadow: 0 6px 18px
            rgba(17,66,38,0.08);
        }

        .ac-farmer-action.disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .ac-farmer-action-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          min-width: 42px;
          border-radius: 12px;
          background: #edf6ef;
          color: #17683d;
        }

        .ac-farmer-coming-soon {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          color: #77867c;
          font-size: 12px;
          white-space: nowrap;
        }

        .ac-farmer-alert {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 16px;
          border-radius: 12px;
          background: #fff5e8;
          border: 1px solid #f1d7b4;
          color: #93530d;
          margin-bottom: 12px;
        }

        .ac-farmer-alert:last-child {
          margin-bottom: 0;
        }

        .ac-farmer-alert h6 {
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 6px;
          overflow-wrap: anywhere;
        }

        .ac-farmer-alert p {
          font-size: 13px;
          line-height: 1.6;
          margin-bottom: 5px;
        }

        .ac-farmer-chart {
          height: 290px;
          width: 100%;
          min-width: 0;
        }

        .ac-farmer-payment-box {
          background: #f0f8f2;
          border: 1px solid #deebe1;
          padding: 22px;
          border-radius: 15px;
          margin-bottom: 20px;
        }

        .ac-farmer-amount {
          font-size: 27px;
          font-weight: 700;
          color: #17683d;
          margin: 8px 0;
          overflow-wrap: anywhere;
        }

        .ac-farmer-summary-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 15px 0;
          border-bottom: 1px solid #edf1ee;
        }

        .ac-farmer-summary-row:last-child {
          border-bottom: none;
        }

        .ac-farmer-summary-label {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #52665a;
          font-size: 14px;
        }

        .ac-farmer-summary-value {
          font-weight: 700;
          color: #183b29;
          font-size: 17px;
        }

        @media (max-width: 1200px) {
          .ac-farmer-actions-grid {
            grid-template-columns: repeat(2, minmax(0,1fr));
          }
        }

        @media (max-width: 768px) {
          .ac-farmer-banner {
            padding: 23px;
          }

          .ac-farmer-banner h2 {
            font-size: 22px;
          }

          .ac-farmer-banner-icon {
            display: none;
          }

          .ac-farmer-verification {
            padding: 16px;
          }

          .ac-farmer-chart {
            height: 260px;
          }

          .ac-farmer-amount {
            font-size: 22px;
          }
        }

        @media (max-width: 500px) {
          .ac-farmer-actions-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-farmer-action {
            transition: none;
          }

          .ac-farmer-action:hover {
            transform: none;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Farm overview"
        description={
          lastUpdated
            ? `Last updated at ${lastUpdated} PKT`
            : 'Monitor your agricultural business.'
        }
        icon={Tractor}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={refreshing}
          >

            <RefreshCw
              size={16}
              className={
                refreshing ? 'ac-spin' : ''
              }
            />

            {refreshing
              ? 'Refreshing...'
              : 'Refresh'}

          </button>
        }
      />

      {/* BACKGROUND REFRESH ERROR */}

      {error && lastUpdated && (

        <div className="alert alert-warning">

          Could not refresh the dashboard.
          Previously loaded information is displayed.

          <div className="mt-1">
            {error}
          </div>

        </div>

      )}

      {/* WELCOME BANNER */}

      <section className="ac-farmer-banner">

        <div className="ac-farmer-banner-inner">

          <div style={{ minWidth: 0 }}>

            <h2>

              Welcome back
              {firstName ? `, ${firstName}` : ''}!

            </h2>

            <p>

              Manage your crops, monitor incoming orders
              and keep track of your agricultural business.

            </p>

            <div className="d-flex flex-wrap gap-2">

              <span className="ac-farmer-farm-name">

                <Leaf size={17} />

                {profile?.farmName ||
                  'Farm profile not created'}

              </span>

              {profile?.location && (

                <span className="ac-farmer-farm-name">

                  <MapPin size={16} />

                  {profile.location}

                </span>

              )}

            </div>

          </div>

          <Tractor
            size={95}
            strokeWidth={1.4}
            className="ac-farmer-banner-icon"
          />

        </div>

      </section>

      {/* FARMER VERIFICATION STATUS */}

      {!profile ? (

        <section className="ac-farmer-verification pending">

          <div className="ac-farmer-verification-info">

            <CircleAlert
              size={25}
              className="flex-shrink-0"
            />

            <div>

              <strong>
                Complete your farmer profile
              </strong>

              <p>
                Submit your farm information for
                administrator verification before
                publishing crop listings.
              </p>

            </div>

          </div>

          <DashboardLink
            path="/farmer/farm-profile"
            label="Create profile"
          />

        </section>

      ) : verified ? (

        <section className="ac-farmer-verification approved">

          <div className="ac-farmer-verification-info">

            <ShieldCheck
              size={25}
              className="flex-shrink-0"
            />

            <div>

              <strong>
                Verified farmer
              </strong>

              <p>
                Your farm has been approved.
                You can publish agricultural products
                on the marketplace.
              </p>

            </div>

          </div>

          <DashboardLink
            path="/farmer/add-crop"
            label="Add crop"
          />

        </section>

      ) : profile.verificationStatus === 'REJECTED' ? (

        <section className="ac-farmer-verification rejected">

          <div className="ac-farmer-verification-info">

            <AlertTriangle
              size={25}
              className="flex-shrink-0"
            />

            <div>

              <strong>
                Farm verification rejected
              </strong>

              <p>
                Contact the administrator for assistance
                with your farm verification.
              </p>

            </div>

          </div>

          <DashboardLink
            path="/farmer/farm-profile"
            label="View profile"
          />

        </section>

      ) : (

        <section className="ac-farmer-verification pending">

          <div className="ac-farmer-verification-info">

            <Clock3
              size={25}
              className="flex-shrink-0"
            />

            <div>

              <strong>
                Verification pending
              </strong>

              <p>
                Your farmer profile is awaiting
                administrator approval.
              </p>

            </div>

          </div>

          <DashboardLink
            path="/farmer/farm-profile"
            label="View profile"
          />

        </section>

      )}

      {/* DASHBOARD STATISTICS */}

      <div className="ac-grid ac-grid-4">

        <StatCard
          title="Total crops"
          value={totalCrops}
          icon={Wheat}
          color="green"
          description="All crop listings"
        />

        <StatCard
          title="Active crops"
          value={activeCrops}
          icon={Leaf}
          color="blue"
          description="Listings with active status"
        />

        <StatCard
          title="Total orders"
          value={totalOrders}
          icon={ShoppingCart}
          color="purple"
          description="All incoming orders"
        />

        <StatCard
          title="Pending requests"
          value={pendingOrders.length}
          icon={Clock3}
          color="orange"
          description="Awaiting your decision"
        />

      </div>

      {/* QUICK ACTIONS */}

      <DashboardCard
        title="Quick actions"
        icon={PlusCircle}
      >

        <div className="ac-farmer-actions-grid">

          {QUICK_ACTIONS.map((item) => (

            <QuickAction
              key={item.path}
              item={item}
            />

          ))}

        </div>

      </DashboardCard>

      {/* URGENT CROP ALERTS */}

      <DashboardCard
        title={`Crop urgency alerts (${urgentCrops.length})`}
        icon={AlertTriangle}
        action={
          <DashboardLink
            path="/farmer/crops"
            label="View crops"
          />
        }
      >

        {urgentCrops.length ? (

          <>

            {urgentCrops.slice(0, 5).map((crop) => (

              <div
                key={crop.listingId}
                className="ac-farmer-alert"
              >

                <AlertTriangle
                  size={21}
                  className="flex-shrink-0"
                />

                <div>

                  <h6>

                    {crop.cropName}

                  </h6>

                  <p>

                    {crop.message}

                  </p>

                  <small>

                    Remaining stock:
                    {' '}
                    {crop.availableQuantity}
                    {' '}
                    {crop.unit}

                    {' · '}

                    Available until:
                    {' '}
                    {formatDate(crop.availableUntil)}

                  </small>

                </div>

              </div>

            ))}

            {urgentCrops.length > 5 && (

              <div className="mt-3">

                <DashboardLink
                  path="/farmer/notifications"
                  label="View all alerts"
                />

              </div>

            )}

          </>

        ) : (

          <EmptyState
            icon={CheckCircle2}
            title="No urgent crop alerts"
            description="No active crops with unsold stock are approaching their availability deadline within three days."
          />

        )}

      </DashboardCard>

      {/* CHART AND PAYMENT SUMMARY */}

      <div className="ac-grid ac-grid-2">

        {/* CROP DISTRIBUTION */}

        <DashboardCard
          title="Crop distribution"
          icon={ChartColumn}
        >

          {cropChart.length ? (

            <div className="ac-farmer-chart">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <PieChart>

                  <Pie
                    data={cropChart}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="48%"
                    outerRadius="75%"
                    paddingAngle={3}
                  >

                    {cropChart.map((entry) => (

                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[entry.name]}
                      />

                    ))}

                  </Pie>

                  <Tooltip />

                  <Legend />

                </PieChart>

              </ResponsiveContainer>

            </div>

          ) : (

            <EmptyState
              icon={Wheat}
              title="No crops listed"
              description="Your crop distribution chart will appear after you publish crop listings."
            />

          )}

        </DashboardCard>

        {/* PAYMENT SUMMARY */}

        <DashboardCard
          title="Payment overview"
          icon={Wallet}
          action={
            <DashboardLink
              path="/farmer/payments"
              label="Payments"
            />
          }
        >

          <div className="ac-farmer-payment-box">

            <div className="ac-text-muted ac-text-small">

              Confirmed payment value

            </div>

            <div className="ac-farmer-amount">

              {formatMoney(confirmedAmount)}

            </div>

            <div className="ac-text-muted ac-text-small">

              Based on the latest {payments.length}
              {' '}payment records, up to 100.

            </div>

          </div>

          <div className="ac-farmer-summary-row">

            <div className="ac-farmer-summary-label">

              <CheckCircle2
                size={17}
                color="#17683d"
              />

              Confirmed payments

            </div>

            <span className="ac-farmer-summary-value">

              {confirmedPayments.length}

            </span>

          </div>

          <div className="ac-farmer-summary-row">

            <div className="ac-farmer-summary-label">

              <CreditCard
                size={17}
                color="#e59b21"
              />

              Awaiting confirmation

            </div>

            <span className="ac-farmer-summary-value">

              {pendingPayments.length}

            </span>

          </div>

          <div className="ac-farmer-summary-row">

            <div className="ac-farmer-summary-label">

              <ShoppingCart
                size={17}
                color="#2563eb"
              />

              Pending order requests

            </div>

            <span className="ac-farmer-summary-value">

              {pendingOrders.length}

            </span>

          </div>

        </DashboardCard>

      </div>

      {/* RECENT INCOMING ORDERS */}

      <DashboardCard
        title="Recent incoming orders"
        icon={ShoppingCart}
        action={
          <DashboardLink
            path="/farmer/orders"
            label="View all"
          />
        }
      >

        {orders.length ? (

          <div className="ac-table-wrapper">

            <table className="ac-table">

              <thead>

                <tr>
                  <th scope="col">Order number</th>
                  <th scope="col">Order date</th>
                  <th scope="col">Requested delivery</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                </tr>

              </thead>

              <tbody>

                {orders.map((order) => (

                  <tr key={order.id}>

                    <td>

                      <div className="ac-table-primary-text">

                        {order.orderNumber}

                      </div>

                    </td>

                    <td>

                      {formatDate(order.createdAt)}

                    </td>

                    <td>

                      {formatDate(
                        order.requestedDeliveryDate
                      )}

                    </td>

                    <td className="fw-semibold ac-text-success">

                      {formatMoney(order.totalAmount)}

                    </td>

                    <td>

                      <StatusBadge
                        status={order.status}
                      />

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        ) : (

          <EmptyState
            icon={Package}
            title="No incoming orders"
            description="Buyer orders will appear here when customers order your crops."
          />

        )}

      </DashboardCard>

      {/* RECENT CROP LISTINGS */}

      <DashboardCard
        title="Recent crop listings"
        icon={Wheat}
        action={
          <DashboardLink
            path="/farmer/crops"
            label="View all"
          />
        }
      >

        {crops.length ? (

          <div className="ac-table-wrapper">

            <table className="ac-table">

              <thead>

                <tr>
                  <th scope="col">Crop</th>
                  <th scope="col">Available stock</th>
                  <th scope="col">Price</th>
                  <th scope="col">Available until</th>
                  <th scope="col">Status</th>
                </tr>

              </thead>

              <tbody>

                {crops.map((crop) => (

                  <tr key={crop.id}>

                    <td>

                      <div className="ac-table-primary-text">

                        {crop.title}

                      </div>

                      <div className="ac-table-secondary-text">

                        {crop.category?.name || '—'}

                      </div>

                    </td>

                    <td>

                      {Number(
                        crop.quantityAvailable
                      ).toLocaleString('en-PK')}

                      {' '}

                      {crop.unit}

                    </td>

                    <td>

                      <strong className="ac-text-success">

                        {formatMoney(crop.pricePerUnit)}

                      </strong>

                      <div className="ac-table-secondary-text">

                        Per {crop.unit}

                      </div>

                    </td>

                    <td>

                      {formatDate(crop.availableUntil)}

                    </td>

                    <td>

                      <StatusBadge
                        status={crop.status}
                      />

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        ) : (

          <EmptyState
            icon={Wheat}
            title="No crop listings yet"
            description={
              verified
                ? 'Publish your first crop to start receiving orders.'
                : 'Complete your farmer verification before publishing crops.'
            }
          />

        )}

      </DashboardCard>

    </div>
  );
}