import {
  Suspense,
  useEffect,
  useState,
} from 'react';

import {
  Link,
  Route,
  Routes,
} from 'react-router-dom';

import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Database,
  Globe,
  RefreshCw,
  Server,
  ShieldCheck,
  ShoppingBasket,
  Tractor,
  Truck,
} from 'lucide-react';

// ==========================================
// AUTHENTICATION CONTEXT
// ==========================================

import {
  AuthProvider,
  ROLES,
  useAuth,
} from './context/AuthContext';

// ==========================================
// AUTHENTICATION PAGES
// ==========================================

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// ==========================================
// PROTECTED ROUTES
// ==========================================

import ProtectedRoute, {
  DASHBOARD_ROUTES,
  DashboardRedirect,
  GuestRoute,
} from './components/auth/ProtectedRoute';

// ==========================================
// DASHBOARD COMPONENTS
// ==========================================

import DashboardLayout from
  './components/layout/DashboardLayout';

import Sidebar, {
  PAGE_ROUTES,
  DASHBOARD_COMPONENTS,
} from './components/layout/Sidebar';

import HeaderActions from
  './components/layout/HeaderActions';

// ==========================================
// SHARED COMPONENTS
// ==========================================

import {
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  StatusBadge,
} from './components/common/SharedComponents';

// ==========================================
// API SERVICES
// ==========================================

import {
  getErrorMessage,
  getSystemHealth,
} from './services/api';

// ==========================================
// ROLE CONFIGURATION
// ==========================================

const panels = {
  [ROLES.ADMIN]: {
    title: 'Administrator Dashboard',
    icon: ShieldCheck,
    description:
      'Review accounts, verify farmers and oversee marketplace activity.',
  },

  [ROLES.FARMER]: {
    title: 'Farmer Dashboard',
    icon: Tractor,
    description:
      'Manage crop listings, review incoming orders and track payments.',
  },

  [ROLES.BUYER]: {
    title: 'Buyer Dashboard',
    icon: ShoppingBasket,
    description:
      'Explore crops, compare market prices and track your orders.',
  },

  [ROLES.TRANSPORTER]: {
    title: 'Transporter Dashboard',
    icon: Truck,
    description:
      'Find transport jobs and manage pickups and deliveries.',
  },
};

// ==========================================
// SIDEBAR INTEGRATION
// ==========================================

function renderSidebar({ collapsed }) {
  return <Sidebar collapsed={collapsed} />;
}

// ==========================================
// ROLE-BASED DASHBOARD LAYOUT
// ==========================================

function RoleLayout({ role }) {
  return (
    <ProtectedRoute allowedRoles={[role]}>

      <DashboardLayout
        title={panels[role].title}
        sidebar={renderSidebar}
        headerActions={<HeaderActions />}
      />

    </ProtectedRoute>
  );
}

// ==========================================
// LAZY PAGE LOADING
// ==========================================

function PageLoader({ children }) {
  return (
    <Suspense
      fallback={
        <LoadingSpinner message="Loading page..." />
      }
    >
      {children}
    </Suspense>
  );
}

// ==========================================
// SYSTEM CONNECTIVITY
// ==========================================

function SystemConnectivity() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);
  const [lastChecked, setLastChecked] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function checkHealth() {
      setChecking(true);
      setError('');

      try {
        const data = await getSystemHealth();

        if (active) {
          setHealth(data);
        }
      } catch (err) {
        if (active) {
          setHealth(null);
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLastChecked(
            new Date().toLocaleTimeString()
          );

          setChecking(false);
        }
      }
    }

    checkHealth();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  function refresh() {
    setRefreshKey((key) => key + 1);
  }

  const services = [
    {
      name: 'Backend server',
      icon: Server,
      status: health?.status,
      ok: health?.status === 'Healthy',
    },

    {
      name: 'PostgreSQL database',
      icon: Database,
      status: health?.database,
      ok: health?.database === 'Connected',
    },
  ];

  return (
    <section
      className="ac-card"
      aria-busy={checking}
    >

      <div className="ac-card-header">

        <h3>System connectivity</h3>

        <button
          type="button"
          className="ac-btn ac-btn-secondary ac-btn-sm"
          onClick={refresh}
          disabled={checking}
        >
          <RefreshCw
            size={16}
            className={checking ? 'ac-spin' : ''}
          />

          {checking
            ? 'Checking...'
            : 'Refresh status'}
        </button>

      </div>

      <div
        className="ac-card-body"
        aria-live="polite"
      >

        {checking ? (

          <LoadingSpinner
            message="Checking connectivity..."
          />

        ) : error ? (

          <ErrorMessage
            message={error}
            onRetry={refresh}
          />

        ) : (

          <div className="ac-grid ac-grid-2">

            {services.map(
              ({ name, icon: Icon, status, ok }) => {

                const Indicator = ok
                  ? CheckCircle2
                  : CircleAlert;

                return (
                  <div
                    key={name}
                    className="d-flex align-items-center gap-3"
                  >

                    <div className="ac-avatar">
                      <Icon size={21} />
                    </div>

                    <div>

                      <div className="ac-text-muted ac-text-small">
                        {name}
                      </div>

                      <strong
                        className={
                          ok
                            ? 'ac-text-success'
                            : 'ac-text-warning'
                        }
                      >
                        {status || 'Unable to verify'}
                      </strong>

                    </div>

                    <Indicator
                      size={20}
                      className={
                        ok
                          ? 'ms-auto ac-text-success'
                          : 'ms-auto ac-text-warning'
                      }
                    />

                  </div>
                );
              }
            )}

          </div>
        )}

      </div>

      {lastChecked && !checking && (
        <div className="ac-card-footer ac-text-muted ac-text-small">
          Last checked at {lastChecked}
        </div>
      )}

    </section>
  );
}

// ==========================================
// DEFAULT DASHBOARD HOME
// ==========================================

function DashboardHome() {
  const { user } = useAuth();

  const {
    icon: RoleIcon,
    description,
  } = panels[user.role];

  const firstName = user.fullName
    ?.trim()
    .split(/\s+/)[0];

  return (
    <div className="ac-page">

      {/* WELCOME BANNER */}

      <section
        className="ac-page-section d-flex align-items-center justify-content-between gap-3"
        style={{
          background:
            'linear-gradient(125deg, #0b3c28, #17683d)',
          color: 'white',
          borderRadius: 'var(--ac-radius-lg)',
          padding: 'clamp(22px, 4vw, 40px)',
        }}
      >

        <div
          className="ac-wrap-text"
          style={{ minWidth: 0 }}
        >

          <h2 className="fw-bold mb-2">
            Welcome back
            {firstName ? ', ' + firstName : ''}!
          </h2>

          <p
            className="mb-0"
            style={{ color: '#d5ebdc' }}
          >
            {description}
          </p>

        </div>

        <RoleIcon
          className="d-none d-md-block flex-shrink-0"
          size={64}
          color="var(--ac-accent)"
          strokeWidth={1.6}
        />

      </section>

      {/* ACCOUNT OVERVIEW */}

      <section className="ac-card ac-page-section">

        <div className="ac-card-header">

          <h3>Account overview</h3>

          <StatusBadge status={user.status} />

        </div>

        <dl className="ac-card-body ac-grid ac-grid-3 mb-0">

          <div>

            <dt className="ac-text-muted ac-text-small mb-1">
              Full name
            </dt>

            <dd className="ac-wrap-text mb-0">
              {user.fullName}
            </dd>

          </div>

          <div>

            <dt className="ac-text-muted ac-text-small mb-1">
              Email address
            </dt>

            <dd className="ac-wrap-text mb-0">
              {user.email}
            </dd>

          </div>

          <div>

            <dt className="ac-text-muted ac-text-small mb-1">
              Account role
            </dt>

            <dd className="mb-0">

              <StatusBadge
                status={user.role}
                showDot={false}
              />

            </dd>

          </div>

        </dl>

      </section>

      <SystemConnectivity />

    </div>
  );
}

// ==========================================
// AUTOMATIC DASHBOARD SELECTOR
// ==========================================

function RoleDashboard({ role }) {
  const Dashboard = DASHBOARD_COMPONENTS[role];

  if (!Dashboard) {
    return <DashboardHome />;
  }

  return (
    <PageLoader>
      <Dashboard />
    </PageLoader>
  );
}

// ==========================================
// 404 ERROR PAGE
// ==========================================

function NotFoundPage() {
  return (
    <main className="container min-vh-100 d-flex align-items-center justify-content-center">

      <div className="ac-card text-center p-4">

        <EmptyState
          icon={Globe}
          title="404 — Page not found"
          description="Check the address or return to AgriConnect."
        />

        <Link
          to="/"
          className="ac-btn ac-btn-primary"
        >
          Return home
          <ArrowRight size={17} />
        </Link>

      </div>

    </main>
  );
}

// ==========================================
// MAIN APPLICATION
// ==========================================

export default function App() {
  return (
    <AuthProvider>

      <Routes>

        {/* DEFAULT ROUTES */}

        <Route
          path="/"
          element={<DashboardRedirect />}
        />

        <Route
          path="/dashboard"
          element={<DashboardRedirect />}
        />

        {/* AUTHENTICATION ROUTES */}

        <Route element={<GuestRoute />}>

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/register"
            element={<Register />}
          />

        </Route>

        {/* AUTOMATIC ROLE-BASED ROUTES */}

        {Object.keys(panels).map((role) => (

          <Route
            key={role}
            element={<RoleLayout role={role} />}
          >

            {/* ROLE DASHBOARD */}

            <Route
              path={DASHBOARD_ROUTES[role]}
              element={
                <RoleDashboard role={role} />
              }
            />

            {/* AUTOMATICALLY DETECTED PAGES */}

            {PAGE_ROUTES
              .filter((item) => item.role === role)
              .map(({ path, Component }) => (

                <Route
                  key={path}
                  path={path}
                  element={
                    <PageLoader>
                      <Component />
                    </PageLoader>
                  }
                />

              ))}

          </Route>

        ))}

        {/* INVALID URL HANDLING */}

        <Route
          path="*"
          element={<NotFoundPage />}
        />

      </Routes>

    </AuthProvider>
  );
}