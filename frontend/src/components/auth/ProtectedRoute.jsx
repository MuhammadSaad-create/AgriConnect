import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom';

import {
  Sprout,
  LoaderCircle,
  ShieldAlert,
  RefreshCw,
  LogOut,
} from 'lucide-react';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

import {
  hasToken,
} from '../../services/api';

// ==========================================
// ROLE-BASED DASHBOARD ROUTES
// ==========================================

export const DASHBOARD_ROUTES = {
  [ROLES.ADMIN]: '/admin/dashboard',

  [ROLES.FARMER]: '/farmer/dashboard',

  [ROLES.BUYER]: '/buyer/dashboard',

  [ROLES.TRANSPORTER]: '/transporter/dashboard',
};

// ==========================================
// GET USER DASHBOARD
// ==========================================

export function getDashboardPath(role) {
  if (
    Object.prototype.hasOwnProperty.call(
      DASHBOARD_ROUTES,
      role
    )
  ) {
    return DASHBOARD_ROUTES[role];
  }

  return null;
}

// ==========================================
// AUTHENTICATION LOADING SCREEN
// ==========================================

export function AuthLoadingScreen() {
  return (
    <>
      <style>{`
        .ac-auth-loading {
          min-height: 100vh;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #f5f9f6;
          font-family: 'Inter', sans-serif;
          padding: 25px;
          text-align: center;
        }

        .ac-auth-loading-logo {
          width: 82px;
          height: 82px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #17683d;
          color: #d5f58d;
          border-radius: 24px;
          margin-bottom: 24px;
          box-shadow: 0 12px 30px
            rgba(23,104,61,0.16);
        }

        .ac-auth-loading h1 {
          font-family: 'Poppins', sans-serif;
          font-size: 29px;
          font-weight: 700;
          color: #143b28;
          letter-spacing: -0.8px;
          margin-bottom: 12px;
        }

        .ac-auth-loading-status {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          color: #64776b;
          font-size: 14px;
        }

        .ac-auth-loading-spinner {
          color: #17683d;
          animation: acAuthSpin 0.8s linear infinite;
        }

        @keyframes acAuthSpin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-auth-loading-spinner {
            animation: none;
          }
        }
      `}</style>

      <main
        className="ac-auth-loading"
        role="status"
        aria-live="polite"
      >
        <div className="ac-auth-loading-logo">
          <Sprout size={44} />
        </div>

        <h1>AgriConnect</h1>

        <div className="ac-auth-loading-status">
          <LoaderCircle
            size={20}
            className="ac-auth-loading-spinner"
          />

          Checking your session...
        </div>
      </main>
    </>
  );
}

// ==========================================
// AUTHENTICATION ERROR SCREEN
// ==========================================

function AuthErrorScreen({
  message,
  allowRetry = true,
}) {
  const {
    refreshUser,
    logout,
  } = useAuth();

  return (
    <main
      className="d-flex align-items-center justify-content-center"
      style={{
        minHeight: '100vh',
        background: '#f5f9f6',
        padding: '24px',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <section
        className="text-center bg-white"
        style={{
          width: '100%',
          maxWidth: '450px',
          padding: '40px 30px',
          borderRadius: '22px',
          border: '1px solid #e1eae3',
          boxShadow:
            '0 12px 35px rgba(20,83,45,0.06)',
        }}
      >
        <div
          className="d-flex align-items-center justify-content-center mx-auto mb-4"
          style={{
            width: '75px',
            height: '75px',
            borderRadius: '50%',
            background: '#fff7ed',
            color: '#c2410c',
          }}
        >
          <ShieldAlert size={36} />
        </div>

        <h2
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontSize: '24px',
            fontWeight: 700,
            color: '#143b28',
          }}
        >
          Unable to access your account
        </h2>

        <p
          role="alert"
          className="mt-3 mb-4"
          style={{
            color: '#64776b',
            fontSize: '14px',
            lineHeight: 1.8,
          }}
        >
          {message}
        </p>

        <div className="d-grid gap-3">

          {allowRetry && (
            <button
              type="button"
              className="btn btn-success d-flex align-items-center justify-content-center gap-2"
              onClick={refreshUser}
              style={{
                background: '#17683d',
                borderColor: '#17683d',
                borderRadius: '12px',
                padding: '13px',
                fontWeight: 600,
              }}
            >
              <RefreshCw size={18} />

              Try again
            </button>
          )}

          <button
            type="button"
            className="btn btn-outline-secondary d-flex align-items-center justify-content-center gap-2"
            onClick={logout}
            style={{
              borderRadius: '12px',
              padding: '13px',
              fontWeight: 600,
            }}
          >
            <LogOut size={18} />

            Sign out
          </button>

        </div>
      </section>
    </main>
  );
}

// ==========================================
// PROTECTED ROUTE
// ==========================================

export default function ProtectedRoute({
  allowedRoles = [],
  children,
}) {
  const {
    user,
    loading,
    isAuthenticated,
    authError,
  } = useAuth();

  const location = useLocation();

  // Wait for authentication verification
  if (loading) {
    return <AuthLoadingScreen />;
  }

  // Handle session verification failures
  if (!isAuthenticated && hasToken()) {
    return (
      <AuthErrorScreen
        message={
          authError ||
          'Unable to verify your session. Please try again.'
        }
      />
    );
  }

  // Redirect users who are not logged in
  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  // Find the user's dashboard
  const dashboardPath = getDashboardPath(
    user.role
  );

  // Handle unsupported account roles
  if (!dashboardPath) {
    return (
      <AuthErrorScreen
        message="Your account role is not supported. Please contact the administrator."
        allowRetry={false}
      />
    );
  }

  // Check role-based access permissions
  if (
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user.role)
  ) {
    // Prevent redirect loops
    if (location.pathname === dashboardPath) {
      return (
        <AuthErrorScreen
          message="Your account does not have permission to access this page."
          allowRetry={false}
        />
      );
    }

    return (
      <Navigate
        to={dashboardPath}
        replace
      />
    );
  }

  // Allow authorized access
  return children ?? <Outlet />;
}

// ==========================================
// GUEST ROUTE
// ==========================================

export function GuestRoute({ children }) {
  const {
    user,
    loading,
    isAuthenticated,
    authError,
  } = useAuth();

  // Wait for session verification
  if (loading) {
    return <AuthLoadingScreen />;
  }

  // Handle temporary verification failures
  if (!isAuthenticated && hasToken()) {
    return (
      <AuthErrorScreen
        message={
          authError ||
          'Unable to verify your session. Please try again.'
        }
      />
    );
  }

  // Redirect logged-in users
  if (isAuthenticated && user) {
    const dashboardPath = getDashboardPath(
      user.role
    );

    if (!dashboardPath) {
      return (
        <AuthErrorScreen
          message="Your account role is not supported. Please contact the administrator."
          allowRetry={false}
        />
      );
    }

    return (
      <Navigate
        to={dashboardPath}
        replace
      />
    );
  }

  // Allow guests to access login and registration
  return children ?? <Outlet />;
}

// ==========================================
// AUTOMATIC DASHBOARD REDIRECTION
// ==========================================

export function DashboardRedirect() {
  const {
    user,
    loading,
    isAuthenticated,
    authError,
  } = useAuth();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!isAuthenticated && hasToken()) {
    return (
      <AuthErrorScreen
        message={
          authError ||
          'Unable to verify your session. Please try again.'
        }
      />
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  const dashboardPath = getDashboardPath(
    user.role
  );

  if (!dashboardPath) {
    return (
      <AuthErrorScreen
        message="Your account role is not supported. Please contact the administrator."
        allowRetry={false}
      />
    );
  }

  return (
    <Navigate
      to={dashboardPath}
      replace
    />
  );
}