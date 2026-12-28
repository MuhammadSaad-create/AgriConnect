import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Link,
  useLocation,
} from 'react-router-dom';

import {
  Bell,
  BellOff,
  ChevronDown,
  UserRound,
  LogOut,
  RefreshCw,
  LoaderCircle,
  AlertTriangle,
  AlertCircle,
  ShoppingCart,
  CreditCard,
  Truck,
  ShieldCheck,
  Scale,
  PackageCheck,
  ClipboardList,
  Mail,
  X,
} from 'lucide-react';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  AVAILABLE_ROUTES,
} from './Sidebar';

// ==========================================
// ROLE-BASED PROFILE ROUTES
// ==========================================

const profileRoutes = {
  [ROLES.ADMIN]: '/admin/profile',

  [ROLES.FARMER]: '/farmer/profile',

  [ROLES.BUYER]: '/buyer/profile',

  [ROLES.TRANSPORTER]: '/transporter/profile',
};

// ==========================================
// FORMAT STATUS
// ==========================================

function formatStatus(status) {
  if (!status) {
    return 'Updated';
  }

  return status
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// FORMAT NOTIFICATION DATA
// ==========================================

function formatNotifications(data) {
  const notifications = [];

  if (!data) {
    return notifications;
  }

  // ========================================
  // FARMER URGENCY ALERTS
  // ========================================

  (data.urgencyAlerts || []).forEach((item) => {
    notifications.push({
      id: `crop-${item.listingId}`,

      title: 'Urgent crop alert',

      message: item.message,

      icon: AlertTriangle,

      type: 'danger',

      path: '/farmer/crops',
    });
  });

  // ========================================
  // FARMER PENDING ORDERS
  // ========================================

  (data.pendingOrders || []).forEach((item) => {
    notifications.push({
      id: `order-${item.id}`,

      title: 'New order request',

      message:
        `Order ${item.order_number} is awaiting your decision.`,

      icon: ShoppingCart,

      type: 'success',

      path: '/farmer/orders',
    });
  });

  // ========================================
  // FARMER PENDING PAYMENTS
  // ========================================

  (data.pendingPayments || []).forEach((item) => {
    notifications.push({
      id: `payment-${item.id}`,

      title: 'Payment confirmation',

      message:
        `Payment for order ${item.order_number} requires confirmation.`,

      icon: CreditCard,

      type: 'warning',

      path: '/farmer/payments',
    });
  });

  // ========================================
  // BUYER ORDER UPDATES
  // ========================================

  (data.orderUpdates || []).forEach((item) => {
    notifications.push({
      id: `update-${item.id}`,

      title: 'Order status updated',

      message:
        `Order ${item.order_number} is now ${formatStatus(item.status)}.`,

      icon: ClipboardList,

      type: 'info',

      path: '/buyer/orders',
    });
  });

  // ========================================
  // BUYER DELIVERY CONFIRMATION
  // ========================================

  (data.pendingDeliveries || []).forEach((item) => {
    notifications.push({
      id: `delivery-${item.id}`,

      title: 'Delivery confirmation',

      message:
        `Please confirm delivery of order ${item.order_number}.`,

      icon: PackageCheck,

      type: 'success',

      path: '/buyer/deliveries',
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
        `A ${item.weight_kg} kg transport job is available in ${item.region}.`,

      icon: Truck,

      type: 'success',

      path: '/transporter/jobs',
    });
  });

  // ========================================
  // TRANSPORTER ASSIGNED JOBS
  // ========================================

  (data.assignedJobs || []).forEach((item) => {
    notifications.push({
      id: `assigned-job-${item.id}`,

      title: 'Assigned transport job',

      message:
        `Your job in ${item.region} is ${formatStatus(item.status)}.`,

      icon: Truck,

      type: 'info',

      path: '/transporter/assignments',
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

      icon: Scale,

      type: 'danger',

      path: '/admin/disputes',
    });
  });

  // ========================================
  // ADMINISTRATOR FARMER VERIFICATION
  // ========================================

  (data.pendingFarmers || []).forEach((item) => {
    notifications.push({
      id: `farmer-${item.id}`,

      title: 'Farmer verification',

      message:
        'A farmer profile is awaiting verification.',

      icon: ShieldCheck,

      type: 'warning',

      path: '/admin/farmers',
    });
  });

  return notifications;
}

// ==========================================
// NOTIFICATION ITEM COMPONENT
// ==========================================

function NotificationItem({
  notification,
  onClose,
}) {
  const Icon = notification.icon;

  const available = AVAILABLE_ROUTES.includes(
    notification.path
  );

  const content = (
    <>
      <div
        className={
          `ac-notification-icon ${notification.type}`
        }
      >
        <Icon size={19} />
      </div>

      <div className="ac-notification-content">

        <div className="ac-notification-title">
          {notification.title}
        </div>

        <p className="ac-notification-message">
          {notification.message}
        </p>

      </div>
    </>
  );

  if (available) {
    return (
      <Link
        to={notification.path}
        className="ac-notification-item"
        onClick={onClose}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="ac-notification-item">
      {content}
    </div>
  );
}

// ==========================================
// MAIN HEADER ACTIONS COMPONENT
// ==========================================

export default function HeaderActions() {
  const {
    user,
    logout,
  } = useAuth();

  const location = useLocation();

  const containerRef = useRef(null);

  const requestRef = useRef(null);

  const bellRef = useRef(null);

  const accountRef = useRef(null);

  const [activeDropdown, setActiveDropdown] =
    useState(null);

  const [notifications, setNotifications] =
    useState([]);

  const [notificationCount, setNotificationCount] =
    useState(0);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] = useState('');

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState(null);

  const profilePath = profileRoutes[user?.role];

  const profileAvailable =
    AVAILABLE_ROUTES.includes(profilePath);

  // ========================================
  // FETCH NOTIFICATIONS
  // ========================================

  const fetchNotifications = useCallback(
    async () => {
      if (!user?.id) {
        return;
      }

      // Cancel any previous unfinished request
      requestRef.current?.abort();

      const controller = new AbortController();

      requestRef.current = controller;

      setLoading(true);
      setError('');

      try {
        const response = await api.get(
          '/notifications',
          {
            signal: controller.signal,
          }
        );

        if (controller.signal.aborted) {
          return;
        }

        const data = response.data;

        const formatted =
          formatNotifications(data);

        setNotifications(formatted);

        setNotificationCount(
          data.totalNotifications ??
          formatted.length
        );

        setLastUpdated(
          new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
        );
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            getErrorMessage(requestError)
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [user?.id]
  );

  // ========================================
  // AUTOMATIC NOTIFICATION REFRESH
  // ========================================

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    setNotifications([]);
    setNotificationCount(0);
    setLastUpdated(null);

    fetchNotifications();

    const interval = window.setInterval(() => {
      if (
        document.visibilityState === 'visible'
      ) {
        fetchNotifications();
      }
    }, 60000);

    function handleVisibilityChange() {
      if (
        document.visibilityState === 'visible'
      ) {
        fetchNotifications();
      }
    }

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    );

    return () => {
      window.clearInterval(interval);

      requestRef.current?.abort();

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );
    };
  }, [user?.id, fetchNotifications]);

  // ========================================
  // CLOSE DROPDOWN ON OUTSIDE CLICK
  // ========================================

  useEffect(() => {
    if (!activeDropdown) {
      return;
    }

    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setActiveDropdown(null);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        if (activeDropdown === 'notifications') {
          bellRef.current?.focus();
        } else {
          accountRef.current?.focus();
        }

        setActiveDropdown(null);
      }
    }

    document.addEventListener(
      'pointerdown',
      handleOutsideClick
    );

    document.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      );

      document.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [activeDropdown]);

  // ========================================
  // CLOSE DROPDOWN ON PAGE CHANGE
  // ========================================

  useEffect(() => {
    setActiveDropdown(null);
  }, [location.pathname]);

  // ========================================
  // TOGGLE DROPDOWN
  // ========================================

  function toggleDropdown(name) {
    setActiveDropdown((previous) =>
      previous === name ? null : name
    );
  }

  // ========================================
  // LOGOUT
  // ========================================

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    requestRef.current?.abort();

    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setActiveDropdown(null);
    }
  }

  if (!user) {
    return null;
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <>
      <style>{`
        /* HEADER ACTIONS */

        .ac-header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'Inter', sans-serif;
        }

        .ac-header-action-button {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          border: 1px solid #e1eae3;
          background: #ffffff;
          color: #315b42;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .ac-header-action-button:hover,
        .ac-header-action-button.active {
          background: #edf7ef;
          border-color: #cde7d3;
          color: #17683d;
        }

        /* NOTIFICATION COUNT */

        .ac-notification-badge {
          position: absolute;
          top: -6px;
          right: -6px;
          min-width: 20px;
          height: 20px;
          padding: 0 5px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #dc2626;
          border: 2px solid white;
          border-radius: 20px;
          color: white;
          font-size: 10px;
          font-weight: 700;
          line-height: 1;
        }

        /* DROPDOWN CONTAINER */

        .ac-header-dropdown {
          position: absolute;
          top: calc(100% + 9px);
          right: 25px;
          z-index: 1040;
          width: min(385px, calc(100vw - 30px));
          background: white;
          border: 1px solid #e1eae3;
          border-radius: 17px;
          box-shadow:
            0 16px 45px rgba(16,61,44,0.13);
          overflow: hidden;
          animation: acDropdownOpen 0.18s ease;
        }

        @keyframes acDropdownOpen {
          from {
            opacity: 0;
            transform: translateY(-7px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* DROPDOWN HEADER */

        .ac-dropdown-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 19px 20px;
          border-bottom: 1px solid #edf1ee;
        }

        .ac-dropdown-heading h3 {
          font-family: 'Poppins', sans-serif;
          font-size: 16px;
          font-weight: 600;
          color: #173d29;
          margin: 0;
        }

        .ac-dropdown-heading-left {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .ac-dropdown-total {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 25px;
          height: 24px;
          padding: 0 7px;
          border-radius: 8px;
          background: #e9f6ec;
          color: #17683d;
          font-size: 12px;
          font-weight: 600;
        }

        .ac-dropdown-controls {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .ac-dropdown-control {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border: none;
          background: transparent;
          color: #718078;
          border-radius: 8px;
          cursor: pointer;
        }

        .ac-dropdown-control:hover {
          background: #edf7ef;
          color: #17683d;
        }

        .ac-dropdown-control:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        /* NOTIFICATION LIST */

        .ac-notification-list {
          max-height: min(380px, 52vh);
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: #c9ddce transparent;
        }

        .ac-notification-item {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          padding: 16px 19px;
          text-decoration: none;
          border-bottom: 1px solid #eff3ef;
          transition: background 0.2s ease;
          color: inherit;
        }

        a.ac-notification-item:hover {
          background: #f3f9f4;
          color: inherit;
        }

        .ac-notification-item:last-child {
          border-bottom: none;
        }

        .ac-notification-icon {
          min-width: 39px;
          width: 39px;
          height: 39px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
        }

        .ac-notification-icon.success {
          background: #eaf7ed;
          color: #15803d;
        }

        .ac-notification-icon.warning {
          background: #fff7e6;
          color: #b45309;
        }

        .ac-notification-icon.danger {
          background: #fef2f2;
          color: #dc2626;
        }

        .ac-notification-icon.info {
          background: #eff6ff;
          color: #2563eb;
        }

        .ac-notification-content {
          flex: 1;
          min-width: 0;
        }

        .ac-notification-title {
          font-size: 13px;
          color: #173d29;
          font-weight: 600;
          margin-bottom: 5px;
        }

        .ac-notification-message {
          color: #718078;
          line-height: 1.6;
          font-size: 12px;
          margin: 0;
          overflow-wrap: anywhere;
        }

        /* EMPTY AND LOADING STATES */

        .ac-notification-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 38px 24px;
          gap: 12px;
        }

        .ac-notification-empty-icon {
          width: 60px;
          height: 60px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #edf7ef;
          color: #17683d;
        }

        .ac-notification-empty strong {
          color: #173d29;
          font-size: 14px;
        }

        .ac-notification-empty p {
          font-size: 12px;
          margin: 0;
          color: #718078;
          line-height: 1.6;
        }

        .ac-notification-error {
          padding: 14px 18px;
          display: flex;
          gap: 10px;
          align-items: flex-start;
          color: #b91c1c;
          background: #fef2f2;
          font-size: 12px;
          line-height: 1.6;
        }

        .ac-notification-error svg {
          flex-shrink: 0;
        }

        /* DROPDOWN FOOTER */

        .ac-dropdown-footer {
          padding: 13px 20px;
          background: #f8fbf8;
          border-top: 1px solid #edf1ee;
          text-align: center;
          color: #718078;
          font-size: 11px;
        }

        /* ACCOUNT DROPDOWN */

        .ac-account-dropdown {
          width: min(295px, calc(100vw - 30px));
        }

        .ac-account-information {
          padding: 21px 20px;
          border-bottom: 1px solid #edf1ee;
          background: #f7fbf8;
        }

        .ac-account-name {
          font-family: 'Poppins', sans-serif;
          font-size: 15px;
          font-weight: 600;
          color: #173d29;
          margin-bottom: 7px;
          overflow-wrap: anywhere;
        }

        .ac-account-email {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #718078;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .ac-account-email svg {
          flex-shrink: 0;
        }

        .ac-account-role {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #e7f4e9;
          color: #17683d;
          padding: 6px 10px;
          border-radius: 8px;
          margin-top: 13px;
          font-size: 11px;
          font-weight: 600;
        }

        .ac-account-menu {
          padding: 9px;
        }

        .ac-account-menu-item {
          display: flex;
          align-items: center;
          gap: 11px;
          width: 100%;
          padding: 13px 14px;
          background: transparent;
          border: none;
          color: #315b42;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          text-align: left;
          border-radius: 10px;
          transition: background 0.2s ease;
        }

        .ac-account-menu-item:hover {
          background: #edf7ef;
          color: #17683d;
        }

        .ac-account-menu-item:disabled {
          color: #8b9b90;
          cursor: not-allowed;
        }

        .ac-account-menu-item.logout {
          color: #dc2626;
        }

        .ac-account-menu-item.logout:hover {
          background: #fef2f2;
        }

        .ac-account-coming-soon {
          margin-left: auto;
          color: #8b9b90;
          font-size: 10px;
        }

        .ac-header-spinner {
          animation: acHeaderSpin 0.8s linear infinite;
        }

        @keyframes acHeaderSpin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        /* RESPONSIVE DESIGN */

        @media (max-width: 650px) {
          .ac-header-actions {
            gap: 7px;
          }

          .ac-header-action-button {
            width: 37px;
            height: 37px;
            border-radius: 10px;
          }

          .ac-header-dropdown {
            right: 12px;
            max-width: calc(100vw - 24px);
          }

          .ac-dropdown-heading {
            padding: 16px;
          }

          .ac-notification-item {
            padding: 15px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-header-actions * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div
        className="ac-header-actions"
        ref={containerRef}
      >

        {/* NOTIFICATION BELL */}

        <button
          ref={bellRef}
          type="button"
          className={
            `ac-header-action-button ${
              activeDropdown === 'notifications'
                ? 'active'
                : ''
            }`
          }
          aria-label={
            `Notifications, ${notificationCount} available`
          }
          aria-expanded={
            activeDropdown === 'notifications'
          }
          title="Notifications"
          onClick={() => {
            if (activeDropdown !== 'notifications') {
              fetchNotifications();
            }

            toggleDropdown('notifications');
          }}
        >

          <Bell size={21} />

          {notificationCount > 0 && (
            <span className="ac-notification-badge">
              {notificationCount > 99
                ? '99+'
                : notificationCount}
            </span>
          )}

        </button>

        {/* ACCOUNT DROPDOWN BUTTON */}

        <button
          ref={accountRef}
          type="button"
          className={
            `ac-header-action-button ${
              activeDropdown === 'account'
                ? 'active'
                : ''
            }`
          }
          aria-label="Account menu"
          aria-expanded={
            activeDropdown === 'account'
          }
          title="Account menu"
          onClick={() => toggleDropdown('account')}
        >
          <ChevronDown size={20} />
        </button>

        {/* NOTIFICATION DROPDOWN */}

        {activeDropdown === 'notifications' && (
          <section
            className="ac-header-dropdown"
            aria-label="Notifications"
          >

            <div className="ac-dropdown-heading">

              <div className="ac-dropdown-heading-left">

                <h3>Notifications</h3>

                <span className="ac-dropdown-total">
                  {notificationCount}
                </span>

              </div>

              <div className="ac-dropdown-controls">

                <button
                  type="button"
                  className="ac-dropdown-control"
                  aria-label="Refresh notifications"
                  title="Refresh notifications"
                  disabled={loading}
                  onClick={fetchNotifications}
                >
                  <RefreshCw
                    size={17}
                    className={
                      loading
                        ? 'ac-header-spinner'
                        : ''
                    }
                  />
                </button>

                <button
                  type="button"
                  className="ac-dropdown-control"
                  aria-label="Close notifications"
                  onClick={() => setActiveDropdown(null)}
                >
                  <X size={19} />
                </button>

              </div>
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div
                className="ac-notification-error"
                role="alert"
              >
                <AlertCircle size={17} />

                <span>{error}</span>
              </div>
            )}

            <div className="ac-notification-list">

              {/* INITIAL LOADING */}

              {loading && notifications.length === 0 && (
                <div className="ac-notification-empty">

                  <LoaderCircle
                    size={30}
                    color="#17683d"
                    className="ac-header-spinner"
                  />

                  <p>Loading notifications...</p>

                </div>
              )}

              {/* EMPTY NOTIFICATIONS */}

              {!loading &&
                !error &&
                notifications.length === 0 && (
                  <div className="ac-notification-empty">

                    <div className="ac-notification-empty-icon">
                      <BellOff size={27} />
                    </div>

                    <strong>You're all caught up!</strong>

                    <p>
                      You have no notifications at the moment.
                    </p>

                  </div>
                )}

              {/* NOTIFICATION ITEMS */}

              {notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onClose={() => setActiveDropdown(null)}
                />
              ))}

            </div>

            {/* LAST REFRESH TIME */}

            <div className="ac-dropdown-footer">
              {lastUpdated
                ? `Last updated at ${lastUpdated}`
                : 'Notifications'}
            </div>

          </section>
        )}

        {/* ACCOUNT DROPDOWN */}

        {activeDropdown === 'account' && (
          <section
            className="ac-header-dropdown ac-account-dropdown"
            aria-label="Account options"
          >

            <div className="ac-account-information">

              <div className="ac-account-name">
                {user.fullName}
              </div>

              <div className="ac-account-email">
                <Mail size={14} />

                <span>{user.email}</span>
              </div>

              <div className="ac-account-role">
                <ShieldCheck size={14} />

                {formatStatus(user.role)}
              </div>

            </div>

            <div className="ac-account-menu">

              {/* PROFILE */}

              {profileAvailable ? (
                <Link
                  to={profilePath}
                  className="ac-account-menu-item"
                  onClick={() => setActiveDropdown(null)}
                >
                  <UserRound size={18} />

                  My Profile
                </Link>
              ) : (
                <button
                  type="button"
                  className="ac-account-menu-item"
                  disabled
                >
                  <UserRound size={18} />

                  My Profile

                  <span className="ac-account-coming-soon">
                    Coming soon
                  </span>
                </button>
              )}

              {/* LOGOUT */}

              <button
                type="button"
                className="ac-account-menu-item logout"
                disabled={loggingOut}
                onClick={handleLogout}
              >

                {loggingOut ? (
                  <LoaderCircle
                    size={18}
                    className="ac-header-spinner"
                  />
                ) : (
                  <LogOut size={18} />
                )}

                {loggingOut
                  ? 'Signing out...'
                  : 'Logout'}

              </button>

            </div>

          </section>
        )}

      </div>
    </>
  );
}