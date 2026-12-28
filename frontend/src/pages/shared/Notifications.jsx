import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  Bell,
  RefreshCw,
  AlertTriangle,
  ShoppingCart,
  CreditCard,
  ClipboardList,
  PackageCheck,
  Truck,
  Scale,
  ShieldCheck,
  ArrowRight,
  Clock3,
  BellRing,
  Info,
  CircleAlert,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

import {
  AVAILABLE_ROUTES,
} from '../../components/layout/Sidebar';

import {
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  Pagination,
  SearchBar,
  StatCard,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const REFRESH_INTERVAL = 60000;

// ==========================================
// ROLE NAMES
// ==========================================

const ROLE_NAMES = {
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.FARMER]: 'Farmer',
  [ROLES.BUYER]: 'Buyer',
  [ROLES.TRANSPORTER]: 'Transporter',
};

// ==========================================
// NOTIFICATION COLOURS
// ==========================================

const TYPE_CONFIG = {
  danger: {
    label: 'Urgent',
    background: '#fdebec',
    color: '#b4232c',
    border: '#efb8be',
  },

  warning: {
    label: 'Action required',
    background: '#fff3df',
    color: '#a15c07',
    border: '#f0d39d',
  },

  success: {
    label: 'Available',
    background: '#e6f6eb',
    color: '#17683d',
    border: '#b9dfc5',
  },

  info: {
    label: 'Update',
    background: '#e8f1ff',
    color: '#2458b8',
    border: '#bcd4f8',
  },
};

// ==========================================
// FORMAT STATUS
// ==========================================

function formatStatus(status) {
  return String(status || 'Updated')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

function formatDateTime(value) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// FORMAT NOTIFICATIONS
// ==========================================

function formatNotifications(data) {
  const notifications = [];

  if (!data) return notifications;

  // ========================================
  // FARMER CROP URGENCY ALERTS
  // ========================================

  (data.urgencyAlerts || []).forEach((item) => {

    notifications.push({
      id: `crop-${item.listingId}`,

      title: 'Urgent crop alert',

      message:
        item.message ||
        'Your crop availability deadline is approaching.',

      details:
        `${item.availableQuantity} ${item.unit} remaining. ` +
        `Available until ${item.availableUntil}.`,

      category: 'Crop alerts',

      icon: AlertTriangle,

      type: 'danger',

      path: '/farmer/crops',

      button: 'View crops',

      date: null,
    });

  });

  // ========================================
  // FARMER ORDER REQUESTS
  // ========================================

  (data.pendingOrders || []).forEach((item) => {

    notifications.push({
      id: `order-${item.id}`,

      title: 'New order request',

      message:
        `Order ${item.order_number} is awaiting your decision.`,

      details:
        `Order amount: PKR ${item.total_amount}`,

      category: 'Orders',

      icon: ShoppingCart,

      type: 'warning',

      path: '/farmer/orders',

      button: 'Review orders',

      date: item.created_at,
    });

  });

  // ========================================
  // FARMER PAYMENT CONFIRMATIONS
  // ========================================

  (data.pendingPayments || []).forEach((item) => {

    notifications.push({
      id: `payment-${item.id}`,

      title: 'Payment confirmation required',

      message:
        `Payment for order ${item.order_number} requires confirmation.`,

      details:
        `Reported amount: PKR ${item.amount}`,

      category: 'Payments',

      icon: CreditCard,

      type: 'warning',

      path: '/farmer/payments',

      button: 'View payments',

      date: null,
    });

  });

  // ========================================
  // BUYER ORDER UPDATES
  // ========================================

  (data.orderUpdates || []).forEach((item) => {

    notifications.push({
      id: `order-update-${item.id}`,

      title: 'Order status updated',

      message:
        `Order ${item.order_number} is now ${formatStatus(item.status)}.`,

      details:
        `Order amount: PKR ${item.total_amount}`,

      category: 'Orders',

      icon: ClipboardList,

      type: 'info',

      path: '/buyer/orders',

      button: 'View orders',

      date: item.updated_at,
    });

  });

  // ========================================
  // BUYER DELIVERY CONFIRMATIONS
  // ========================================

  (data.pendingDeliveries || []).forEach((item) => {

    notifications.push({
      id: `delivery-${item.id}`,

      title: 'Delivery confirmation',

      message:
        `Please confirm delivery of order ${item.order_number}.`,

      details:
        'Check the received products before confirming delivery.',

      category: 'Deliveries',

      icon: PackageCheck,

      type: 'warning',

      path: '/buyer/deliveries',

      button: 'View deliveries',

      date: item.created_at,
    });

  });

  // ========================================
  // TRANSPORTER AVAILABLE JOBS
  // ========================================

  (data.availableJobs || []).forEach((item) => {

    notifications.push({
      id: `available-job-${item.id}`,

      title: 'Transport job available',

      message:
        `A ${item.weight_kg} kg transportation job is available in ${item.region}.`,

      details:
        'Review the transportation request before claiming it.',

      category: 'Available jobs',

      icon: Truck,

      type: 'success',

      path: '/transporter/jobs',

      button: 'View jobs',

      date: item.created_at,
    });

  });

  // ========================================
  // TRANSPORTER ASSIGNED JOBS
  // ========================================

  (data.assignedJobs || []).forEach((item) => {

    notifications.push({
      id: `assigned-job-${item.id}`,

      title: 'Assigned transportation job',

      message:
        `Your job in ${item.region} is ${formatStatus(item.status)}.`,

      details:
        `Pickup: ${item.pickup}. Weight: ${item.weight_kg} KG.`,

      category: 'Assignments',

      icon: Truck,

      type: 'info',

      path: '/transporter/assignments',

      button: 'View assignments',

      date: null,
    });

  });

  // ========================================
  // ADMINISTRATOR OPEN DISPUTES
  // ========================================

  (data.openDisputes || []).forEach((item) => {

    notifications.push({
      id: `dispute-${item.id}`,

      title: 'Open dispute',

      message:
        item.reason ||
        'A dispute requires administrator review.',

      details:
        `Order ID: ${item.order_id}`,

      category: 'Disputes',

      icon: Scale,

      type: 'danger',

      path: '/admin/disputes',

      button: 'Review disputes',

      date: item.created_at,
    });

  });

  // ========================================
  // ADMINISTRATOR FARMER VERIFICATIONS
  // ========================================

  (data.pendingFarmers || []).forEach((item) => {

    notifications.push({
      id: `farmer-${item.id}`,

      title: 'Farmer verification pending',

      message:
        'A farmer profile is awaiting administrator verification.',

      details:
        `Farmer profile ID: ${item.id}`,

      category: 'Farmer verification',

      icon: ShieldCheck,

      type: 'warning',

      path: '/admin/farmers',

      button: 'Verify farmers',

      date: null,
    });

  });

  return notifications;
}

// ==========================================
// NOTIFICATION CARD COMPONENT
// ==========================================

function NotificationCard({ notification }) {

  const Icon = notification.icon;

  const config =
    TYPE_CONFIG[notification.type] ||
    TYPE_CONFIG.info;

  const available = AVAILABLE_ROUTES.includes(
    notification.path
  );

  return (
    <article
      className="ac-notice-card"
      style={{
        borderLeftColor: config.color,
      }}
    >

      {/* NOTIFICATION ICON */}

      <div
        className="ac-notice-icon"
        style={{
          backgroundColor: config.background,
          color: config.color,
        }}
      >

        <Icon
          size={23}
          strokeWidth={1.8}
        />

      </div>

      {/* NOTIFICATION INFORMATION */}

      <div className="ac-notice-content">

        <div className="ac-notice-heading">

          <h5>
            {notification.title}
          </h5>

          <span
            className="ac-notice-badge"
            style={{
              backgroundColor: config.background,
              color: config.color,
            }}
          >
            {config.label}
          </span>

        </div>

        <p className="ac-notice-message">

          {notification.message}

        </p>

        {notification.details && (

          <div className="ac-notice-details">

            {notification.details}

          </div>

        )}

        {/* CATEGORY AND TIMESTAMP */}

        <div className="ac-notice-meta">

          <span>
            {notification.category}
          </span>

          {notification.date && (

            <span className="d-flex align-items-center gap-1">

              <Clock3 size={13} />

              {formatDateTime(notification.date)}

            </span>

          )}

        </div>

      </div>

      {/* NAVIGATION BUTTON */}

      <div className="ac-notice-action">

        {available ? (

          <Link
            to={notification.path}
            className="ac-btn ac-btn-secondary ac-btn-sm"
          >

            {notification.button}

            <ArrowRight size={15} />

          </Link>

        ) : (

          <span className="ac-notice-coming-soon">

            <Clock3 size={14} />

            Coming soon

          </span>

        )}

      </div>

    </article>
  );
}

// ==========================================
// MAIN NOTIFICATIONS COMPONENT
// ==========================================

export default function Notifications() {

  const { user } = useAuth();

  // ========================================
  // DATA STATES
  // ========================================

  const [notifications, setNotifications] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState('');

  const [lastUpdated, setLastUpdated] =
    useState('');

  // ========================================
  // SEARCH AND FILTER STATES
  // ========================================

  const [search, setSearch] =
    useState('');

  const [category, setCategory] =
    useState('');

  const [type, setType] =
    useState('');

  const [page, setPage] =
    useState(1);

  // ========================================
  // REQUEST MANAGEMENT
  // ========================================

  const requestRef = useRef(null);

  // ========================================
  // FETCH NOTIFICATIONS
  // ========================================

  const fetchNotifications = useCallback(

    async (initial = false) => {

      if (!user?.id) return;

      // Cancel previous unfinished request

      requestRef.current?.abort();

      const controller = new AbortController();

      requestRef.current = controller;

      const { signal } = controller;

      if (initial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError('');

      try {

        const { data } = await api.get(
          '/notifications',
          { signal }
        );

        if (signal.aborted) return;

        if (
          !data ||
          typeof data !== 'object' ||
          Array.isArray(data) ||
          data.role !== user.role
        ) {
          throw new Error(
            'Unexpected notification response.'
          );
        }

        const formatted =
          formatNotifications(data);

        setNotifications(formatted);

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

          requestRef.current = null;
        }

      }
    },

    [user?.id, user?.role]
  );

  // ========================================
  // AUTOMATIC NOTIFICATION REFRESH
  // ========================================

  useEffect(() => {

    setNotifications([]);
    setLastUpdated('');
    setSearch('');
    setCategory('');
    setType('');
    setPage(1);

    fetchNotifications(true);

    const interval = window.setInterval(() => {

      if (
        document.visibilityState === 'visible' &&
        !requestRef.current
      ) {
        fetchNotifications();
      }

    }, REFRESH_INTERVAL);

    // Refresh when user returns to browser tab

    function handleVisibilityChange() {

      if (
        document.visibilityState === 'visible' &&
        !requestRef.current
      ) {
        fetchNotifications();
      }

    }

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    // Cleanup when leaving the page

    return () => {

      window.clearInterval(interval);

      requestRef.current?.abort();

      requestRef.current = null;

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );

    };

  }, [fetchNotifications]);

  // ========================================
  // AVAILABLE NOTIFICATION CATEGORIES
  // ========================================

  const categories = Array.from(
    new Set(
      notifications.map(
        (notification) => notification.category
      )
    )
  ).sort();

  // ========================================
  // NOTIFICATION STATISTICS
  // ========================================

  const urgentCount = notifications.filter(
    (notification) =>
      notification.type === 'danger'
  ).length;

  const actionCount = notifications.filter(
    (notification) =>
      notification.type === 'warning'
  ).length;

  const updateCount = notifications.filter(
    (notification) =>
      notification.type === 'info' ||
      notification.type === 'success'
  ).length;

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const term = search.trim().toLowerCase();

  const filtered = notifications.filter(
    (notification) => {

      const matchesSearch = [

        notification.title,
        notification.message,
        notification.details,
        notification.category,

      ].some((value) =>

        String(value || '')
          .toLowerCase()
          .includes(term)

      );

      const matchesCategory =
        !category ||
        notification.category === category;

      const matchesType =
        !type ||
        notification.type === type;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesType
      );

    }
  );

  // ========================================
  // PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    lastPage
  );

  const start =
    (currentPage - 1) * PAGE_SIZE;

  const visible = filtered.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // RESET FILTERS
  // ========================================

  function resetFilters() {
    setSearch('');
    setCategory('');
    setType('');
    setPage(1);
  }

  // ========================================
  // MAIN USER INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-notice-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .ac-notice-card {
          display: flex;
          align-items: flex-start;
          gap: 18px;
          padding: 20px;
          background: #ffffff;
          border: 1px solid #e2eae4;
          border-left: 4px solid #17683d;
          border-radius: 14px;
          transition:
            box-shadow 0.2s ease,
            transform 0.2s ease;
        }

        .ac-notice-card:hover {
          box-shadow: 0 6px 18px
            rgba(17, 66, 38, 0.07);
          transform: translateY(-2px);
        }

        .ac-notice-icon {
          width: 48px;
          height: 48px;
          min-width: 48px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .ac-notice-content {
          flex: 1;
          min-width: 0;
        }

        .ac-notice-heading {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 8px;
        }

        .ac-notice-heading h5 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #183b29;
        }

        .ac-notice-badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          font-size: 11px;
          font-weight: 600;
          border-radius: 20px;
          white-space: nowrap;
        }

        .ac-notice-message {
          font-size: 14px;
          line-height: 1.7;
          color: #35493c;
          margin-bottom: 6px;
          overflow-wrap: anywhere;
        }

        .ac-notice-details {
          font-size: 13px;
          color: #64776a;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .ac-notice-meta {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 18px;
          margin-top: 12px;
          font-size: 12px;
          color: #728478;
        }

        .ac-notice-action {
          align-self: center;
          flex-shrink: 0;
        }

        .ac-notice-coming-soon {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: #76857b;
          background: #f0f4f1;
          border-radius: 8px;
          padding: 8px 12px;
        }

        .ac-notice-live {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          padding: 14px 18px;
          border-radius: 12px;
          background: #edf7ef;
          border: 1px solid #d5e9da;
          color: #17683d;
          font-size: 13px;
        }

        .ac-notice-live-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #22a05b;
          box-shadow: 0 0 0 4px
            rgba(34, 160, 91, 0.12);
        }

        .ac-notice-count {
          background: #e8f4ec;
          color: #17683d;
          border-radius: 30px;
          padding: 5px 12px;
          font-size: 13px;
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .ac-notice-card {
            flex-wrap: wrap;
            gap: 12px;
            padding: 16px;
          }

          .ac-notice-icon {
            width: 42px;
            height: 42px;
            min-width: 42px;
          }

          .ac-notice-content {
            flex: 1;
            min-width: 160px;
          }

          .ac-notice-action {
            width: 100%;
          }

          .ac-notice-action .ac-btn {
            width: 100%;
            justify-content: center;
          }

          .ac-notice-heading h5 {
            font-size: 15px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-notice-card {
            transition: none;
          }

          .ac-notice-card:hover {
            transform: none;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Notifications"
        description={`View important updates and activities for your ${
          ROLE_NAMES[user?.role] || 'AgriConnect'
        } account.`}
        icon={Bell}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            disabled={loading || refreshing}
            onClick={() => fetchNotifications()}
          >

            <RefreshCw
              size={16}
              className={
                loading || refreshing
                  ? 'ac-spin'
                  : ''
              }
            />

            {refreshing
              ? 'Refreshing...'
              : 'Refresh'}

          </button>
        }
      />

      {/* AUTOMATIC REFRESH INFORMATION */}

      {!loading && !error && (

        <div className="ac-notice-live">

          <span className="ac-notice-live-dot" />

          <span>

            Automatic refresh every 60 seconds

          </span>

          {lastUpdated && (

            <span className="ms-auto">

              Last checked at {lastUpdated} PKT

            </span>

          )}

        </div>

      )}

      {/* NOTIFICATION STATISTICS */}

      {(!error || lastUpdated) && (

        <div className="ac-grid ac-grid-4">

          <StatCard
            title="Total notifications"
            value={notifications.length}
            icon={BellRing}
            color="green"
            description="Current account notifications"
            loading={loading}
          />

          <StatCard
            title="Urgent alerts"
            value={urgentCount}
            icon={CircleAlert}
            color="red"
            description="High priority activities"
            loading={loading}
          />

          <StatCard
            title="Action required"
            value={actionCount}
            icon={Clock3}
            color="orange"
            description="Waiting for your response"
            loading={loading}
          />

          <StatCard
            title="General updates"
            value={updateCount}
            icon={Info}
            color="blue"
            description="Updates and opportunities"
            loading={loading}
          />

        </div>

      )}

      {/* BACKGROUND REFRESH ERROR */}

      {error && lastUpdated && (

        <div className="alert alert-warning" role="alert">

          Notifications could not be refreshed.
          Showing previously loaded information.

          <div className="mt-1">
            {error}
          </div>

        </div>

      )}

      {/* NOTIFICATIONS CARD */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>Notification centre</h3>

          {!loading && (!error || lastUpdated) && (

            <span className="ac-notice-count">

              {filtered.length}

              {filtered.length === 1
                ? ' notification'
                : ' notifications'}

            </span>

          )}

        </div>

        <div className="ac-card-body">

          {/* SEARCH AND FILTER TOOLBAR */}

          <div className="ac-toolbar">

            <SearchBar
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search notifications"
              ariaLabel="Search notifications"
            />

            <div className="ac-toolbar-right">

              {/* CATEGORY FILTER */}

              <select
                className="ac-filter-select"
                aria-label="Filter by category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setPage(1);
                }}
              >

                <option value="">
                  All categories
                </option>

                {category &&
                  !categories.includes(category) && (

                  <option value={category}>
                    {category}
                  </option>

                )}

                {categories.map((item) => (

                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>

                ))}

              </select>

              {/* PRIORITY FILTER */}

              <select
                className="ac-filter-select"
                aria-label="Filter by notification type"
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setPage(1);
                }}
              >

                <option value="">
                  All types
                </option>

                <option value="danger">
                  Urgent
                </option>

                <option value="warning">
                  Action required
                </option>

                <option value="success">
                  Available
                </option>

                <option value="info">
                  Updates
                </option>

              </select>

              {/* RESET FILTERS */}

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={resetFilters}
              >
                Reset
              </button>

            </div>

          </div>

          {/* LOADING STATE */}

          {loading ? (

            <LoadingSpinner
              message="Loading notifications..."
            />

          ) : error && !lastUpdated ? (

            <ErrorMessage
              message={error}
              onRetry={() =>
                fetchNotifications(true)
              }
            />

          ) : !filtered.length ? (

            <EmptyState
              icon={Bell}
              title={
                search || category || type
                  ? 'No matching notifications'
                  : 'You are all caught up'
              }
              description={
                search || category || type
                  ? 'Try another search or clear your filters.'
                  : 'New activities and important updates will appear here.'
              }
              actionLabel={
                search || category || type
                  ? 'Clear filters'
                  : 'Refresh'
              }
              onAction={
                search || category || type
                  ? resetFilters
                  : () => fetchNotifications()
              }
            />

          ) : (

            <>

              {/* NOTIFICATION LIST */}

              <div className="ac-notice-list">

                {visible.map((notification) => (

                  <NotificationCard
                    key={notification.id}
                    notification={notification}
                  />

                ))}

              </div>

              {/* PAGINATION */}

              <Pagination
                currentPage={currentPage}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />

            </>

          )}

        </div>

      </section>

    </div>
  );
}