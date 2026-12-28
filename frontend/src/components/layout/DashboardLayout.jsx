import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Link,
  NavLink,
  Outlet,
  useLocation,
} from 'react-router-dom';

import {
  Sprout,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutDashboard,
  LogOut,
  LoaderCircle,
  ShieldCheck,
  Tractor,
  ShoppingBasket,
  Truck,
  UserRound,
} from 'lucide-react';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

import {
  getDashboardPath,
} from '../auth/ProtectedRoute';

// ==========================================
// USER ROLE CONFIGURATION
// ==========================================

const roleConfig = {
  [ROLES.ADMIN]: {
    title: 'Administrator',
    icon: ShieldCheck,
  },

  [ROLES.FARMER]: {
    title: 'Farmer',
    icon: Tractor,
  },

  [ROLES.BUYER]: {
    title: 'Buyer',
    icon: ShoppingBasket,
  },

  [ROLES.TRANSPORTER]: {
    title: 'Transporter',
    icon: Truck,
  },
};

// ==========================================
// GENERATE USER INITIALS
// ==========================================

function getInitials(fullName) {
  if (!fullName?.trim()) {
    return 'AC';
  }

  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
}

// ==========================================
// DASHBOARD LAYOUT
// ==========================================

export default function DashboardLayout({
  children,
  title = 'Dashboard',
  description = '',
  sidebar = null,
  headerActions = null,
}) {
  const {
    user,
    logout,
  } = useAuth();

  const location = useLocation();

  const mobileDialogRef = useRef(null);

  const [collapsed, setCollapsed] =
    useState(false);

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(
      '(max-width: 991px)'
    ).matches
  );

  // ========================================
  // CURRENT USER INFORMATION
  // ========================================

  const currentRole = roleConfig[user?.role];

  const RoleIcon =
    currentRole?.icon || UserRound;

  const dashboardPath =
    getDashboardPath(user?.role) || '/';

  const initials = getInitials(user?.fullName);

  // ========================================
  // RESPONSIVE SCREEN DETECTION
  // ========================================

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      '(max-width: 991px)'
    );

    function handleScreenChange(event) {
      setIsMobile(event.matches);

      if (!event.matches) {
        setMobileOpen(false);
      }
    }

    mediaQuery.addEventListener(
      'change',
      handleScreenChange
    );

    return () => {
      mediaQuery.removeEventListener(
        'change',
        handleScreenChange
      );
    };
  }, []);

  // ========================================
  // CLOSE MOBILE MENU ON PAGE CHANGE
  // ========================================

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // ========================================
  // MOBILE MENU MANAGEMENT
  // ========================================

  useEffect(() => {
    const dialog = mobileDialogRef.current;

    if (!isMobile || !dialog) {
      return;
    }

    if (mobileOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }

      const previousOverflow =
        document.body.style.overflow;

      document.body.style.overflow = 'hidden';

      return () => {
        document.body.style.overflow =
          previousOverflow;
      };
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [mobileOpen, isMobile]);

  // ========================================
  // SIDEBAR TOGGLE
  // ========================================

  function toggleSidebar() {
    if (isMobile) {
      setMobileOpen(true);
    } else {
      setCollapsed((previous) => !previous);
    }
  }

  // ========================================
  // LOGOUT MANAGEMENT
  // ========================================

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  const compact = collapsed && !isMobile;

  // ========================================
  // SIDEBAR CONTENT
  // ========================================

  const sidebarContent = (
    <>
      {/* APPLICATION BRAND */}

      <div className="ac-layout-brand">

        <Link
          to={dashboardPath}
          className="ac-layout-brand-link"
          aria-label="AgriConnect dashboard"
          onClick={() => setMobileOpen(false)}
        >
          <div className="ac-layout-brand-icon">
            <Sprout size={27} />
          </div>

          {!compact && (
            <span>AgriConnect</span>
          )}
        </Link>

        {isMobile && (
          <button
            type="button"
            className="ac-layout-mobile-close"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X size={23} />
          </button>
        )}

      </div>

      {/* CURRENT USER ROLE */}

      <div className="ac-layout-role-wrapper">

        <div
          className="ac-layout-role"
          title={currentRole?.title}
        >
          <RoleIcon size={20} />

          {!compact && (
            <span>
              {currentRole?.title || 'User'} Panel
            </span>
          )}
        </div>

      </div>

      {/* NAVIGATION MENU */}

      <nav
        className="ac-layout-navigation"
        aria-label="Dashboard navigation"
        onClick={(event) => {
          if (event.target.closest('a')) {
            setMobileOpen(false);
          }
        }}
      >

        {!compact && (
          <div className="ac-layout-menu-heading">
            MAIN MENU
          </div>
        )}

        <NavLink
          to={dashboardPath}
          end
          title="Dashboard"
          aria-label="Dashboard"
          className={({ isActive }) =>
            `ac-layout-nav-link ${
              isActive ? 'active' : ''
            }`
          }
        >
          <LayoutDashboard size={21} />

          {!compact && (
            <span>Dashboard</span>
          )}

        </NavLink>

        {/* ROLE-SPECIFIC NAVIGATION */}

        {typeof sidebar === 'function'
          ? sidebar({ collapsed: compact })
          : sidebar}

      </nav>

      {/* SIDEBAR FOOTER */}

      <div className="ac-layout-sidebar-footer">

        <div className="ac-layout-sidebar-user">

          <div className="ac-layout-sidebar-avatar">
            {initials}
          </div>

          {!compact && (
            <div className="ac-layout-sidebar-details">

              <div className="ac-layout-sidebar-name">
                {user?.fullName || 'User'}
              </div>

              <div className="ac-layout-sidebar-email">
                {user?.email}
              </div>

            </div>
          )}

        </div>

        <button
          type="button"
          className="ac-layout-logout"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Logout"
          aria-label="Logout"
        >

          {loggingOut ? (
            <LoaderCircle
              size={20}
              className="ac-layout-spinner"
            />
          ) : (
            <LogOut size={20} />
          )}

          {!compact && (
            <span>
              {loggingOut
                ? 'Signing out...'
                : 'Logout'}
            </span>
          )}

        </button>

      </div>
    </>
  );

  // ========================================
  // DASHBOARD INTERFACE
  // ========================================

  return (
    <>
      <style>{`
        .ac-layout {
          --ac-sidebar-width: 265px;
          --ac-sidebar-background: #103d2c;
          --ac-primary: #17683d;
          --ac-accent: #d5f58d;
          --ac-background: #f5f8f5;
          --ac-border: #e0e9e2;
          --ac-text: #183c2b;
          --ac-muted: #718078;

          min-height: 100vh;
          min-height: 100dvh;
          background: var(--ac-background);
          color: var(--ac-text);
          font-family: 'Inter', sans-serif;
        }

        .ac-layout,
        .ac-layout *,
        .ac-layout *::before,
        .ac-layout *::after {
          box-sizing: border-box;
        }

        .ac-layout.is-collapsed {
          --ac-sidebar-width: 88px;
        }

        /* SIDEBAR */

        .ac-layout-sidebar {
          position: fixed;
          left: 0;
          top: 0;
          bottom: 0;
          width: var(--ac-sidebar-width);
          background: var(--ac-sidebar-background);
          color: white;
          display: flex;
          flex-direction: column;
          transition: width 0.25s ease;
          z-index: 1030;
          overflow: hidden;
        }

        /* BRAND */

        .ac-layout-brand {
          min-height: 82px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 23px;
          border-bottom: 1px solid
            rgba(255,255,255,0.09);
        }

        .ac-layout-brand-link {
          display: flex;
          align-items: center;
          gap: 11px;
          color: white;
          text-decoration: none;
          font-family: 'Poppins', sans-serif;
          font-size: 22px;
          font-weight: 700;
          letter-spacing: -0.8px;
          white-space: nowrap;
        }

        .ac-layout-brand-link:hover {
          color: white;
        }

        .ac-layout-brand-icon {
          width: 42px;
          min-width: 42px;
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--ac-accent);
          color: #15472f;
          border-radius: 13px;
        }

        /* ROLE BADGE */

        .ac-layout-role-wrapper {
          padding: 22px 18px 10px;
        }

        .ac-layout-role {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 13px 15px;
          border-radius: 12px;
          background: rgba(255,255,255,0.08);
          color: #d5f58d;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
        }

        .ac-layout-role svg {
          flex-shrink: 0;
        }

        /* SIDEBAR NAVIGATION */

        .ac-layout-navigation {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 16px 15px;
          scrollbar-width: thin;
          scrollbar-color:
            rgba(255,255,255,0.2) transparent;
        }

        .ac-layout-menu-heading {
          color: #91b8a4;
          font-size: 11px;
          letter-spacing: 1.5px;
          font-weight: 600;
          padding: 10px 15px 14px;
          white-space: nowrap;
        }

        .ac-layout-nav-link {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 13px;
          min-height: 48px;
          padding: 13px 15px;
          border-radius: 11px;
          text-decoration: none;
          color: #d3e5da;
          font-size: 14px;
          font-weight: 500;
          margin-bottom: 6px;
          transition:
            background 0.2s ease,
            color 0.2s ease;
          white-space: nowrap;
        }

        .ac-layout-nav-link svg {
          flex-shrink: 0;
        }

        .ac-layout-nav-link:hover {
          background: rgba(255,255,255,0.09);
          color: white;
        }

        .ac-layout-nav-link.active {
          background: #d5f58d;
          color: #143e28;
          font-weight: 600;
        }

        /* SIDEBAR USER AREA */

        .ac-layout-sidebar-footer {
          padding: 18px 15px;
          border-top: 1px solid
            rgba(255,255,255,0.09);
        }

        .ac-layout-sidebar-user {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 8px;
          margin-bottom: 13px;
          min-width: 0;
        }

        .ac-layout-sidebar-avatar {
          width: 40px;
          min-width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #d5f58d;
          color: #16452f;
          font-size: 14px;
          font-weight: 700;
        }

        .ac-layout-sidebar-details {
          min-width: 0;
          flex: 1;
        }

        .ac-layout-sidebar-name {
          font-size: 13px;
          font-weight: 600;
          color: white;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ac-layout-sidebar-email {
          font-size: 11px;
          margin-top: 4px;
          color: #a8c7b6;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ac-layout-logout {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 13px 15px;
          background: transparent;
          color: #fecaca;
          border: 1px solid
            rgba(254,202,202,0.16);
          border-radius: 11px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s ease;
        }

        .ac-layout-logout:hover {
          background: rgba(239,68,68,0.14);
          color: #fee2e2;
        }

        .ac-layout-logout:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }

        /* COLLAPSED SIDEBAR */

        .ac-layout.is-collapsed
        .ac-layout-brand {
          justify-content: center;
          padding: 0;
        }

        .ac-layout.is-collapsed
        .ac-layout-role-wrapper {
          padding: 22px 15px 10px;
        }

        .ac-layout.is-collapsed
        .ac-layout-role,
        .ac-layout.is-collapsed
        .ac-layout-nav-link,
        .ac-layout.is-collapsed
        .ac-layout-logout,
        .ac-layout.is-collapsed
        .ac-layout-sidebar-user {
          justify-content: center;
          padding-left: 0;
          padding-right: 0;
        }

        /* MAIN APPLICATION AREA */

        .ac-layout-main {
          min-height: 100vh;
          min-height: 100dvh;
          margin-left: var(--ac-sidebar-width);
          display: flex;
          flex-direction: column;
          transition: margin-left 0.25s ease;
          min-width: 0;
        }

        /* TOP NAVIGATION HEADER */

        .ac-layout-header {
          position: sticky;
          top: 0;
          z-index: 1020;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          background: white;
          min-height: 82px;
          padding: 15px 30px;
          border-bottom: 1px solid var(--ac-border);
        }

        .ac-layout-header-left {
          display: flex;
          align-items: center;
          gap: 18px;
          min-width: 0;
        }

        .ac-layout-toggle {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          min-width: 42px;
          height: 42px;
          border: 1px solid #e1eae3;
          background: white;
          color: #315b42;
          cursor: pointer;
          border-radius: 11px;
          transition: all 0.2s ease;
        }

        .ac-layout-toggle:hover {
          color: #17683d;
          background: #edf7ef;
          border-color: #cee4d3;
        }

        .ac-layout-page-title {
          font-family: 'Poppins', sans-serif;
          font-size: 21px;
          font-weight: 600;
          letter-spacing: -0.6px;
          color: #173d29;
          margin: 0;
        }

        .ac-layout-page-description {
          color: #718078;
          font-size: 12px;
          margin: 5px 0 0;
        }

        .ac-layout-header-right {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .ac-layout-header-user {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .ac-layout-header-avatar {
          width: 43px;
          min-width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #e9f5eb;
          color: #17683d;
          border: 1px solid #d7ebdc;
          font-size: 14px;
          font-weight: 700;
        }

        .ac-layout-header-name {
          font-size: 14px;
          font-weight: 600;
          color: #183c2b;
          max-width: 180px;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
        }

        .ac-layout-header-role {
          margin-top: 3px;
          font-size: 12px;
          color: #718078;
        }

        /* MAIN PAGE CONTENT */

        .ac-layout-content {
          flex: 1;
          padding: 30px;
          width: 100%;
          min-width: 0;
        }

        .ac-layout-content-inner {
          width: 100%;
          max-width: 1600px;
          margin: 0 auto;
        }

        /* FOOTER */

        .ac-layout-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          background: white;
          border-top: 1px solid var(--ac-border);
          color: #718078;
          padding: 20px 30px;
          font-size: 12px;
          flex-wrap: wrap;
        }

        .ac-layout-footer-brand {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #17683d;
          font-weight: 600;
        }

        /* MOBILE SIDEBAR */

        .ac-layout-mobile-dialog {
          width: min(300px, 88vw);
          max-width: none;
          height: 100vh;
          height: 100dvh;
          max-height: none;
          margin: 0;
          padding: 0;
          border: none;
          background: #103d2c;
          color: white;
          overflow: hidden;
        }

        .ac-layout-mobile-dialog[open] {
          display: flex;
          flex-direction: column;
          animation: acLayoutSlideIn 0.25s ease;
        }

        .ac-layout-mobile-dialog::backdrop {
          background: rgba(8,28,18,0.45);
          backdrop-filter: blur(3px);
        }

        .ac-layout-mobile-close {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border: none;
          background: rgba(255,255,255,0.10);
          color: white;
          border-radius: 9px;
          cursor: pointer;
        }

        .ac-layout-spinner {
          animation: acLayoutSpin 0.8s linear infinite;
        }

        @keyframes acLayoutSpin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @keyframes acLayoutSlideIn {
          from {
            transform: translateX(-100%);
          }

          to {
            transform: translateX(0);
          }
        }

        /* TABLET RESPONSIVENESS */

        @media (max-width: 991px) {
          .ac-layout-main {
            margin-left: 0;
          }

          .ac-layout-header {
            min-height: 72px;
            padding: 14px 22px;
          }

          .ac-layout-content {
            padding: 23px;
          }

          .ac-layout-footer {
            padding: 18px 22px;
          }
        }

        /* MOBILE RESPONSIVENESS */

        @media (max-width: 650px) {
          .ac-layout-header {
            gap: 10px;
            padding: 13px 16px;
          }

          .ac-layout-header-left {
            gap: 12px;
          }

          .ac-layout-header-right {
            gap: 10px;
          }

          .ac-layout-page-title {
            font-size: 18px;
          }

          .ac-layout-page-description {
            display: none;
          }

          .ac-layout-header-user-details {
            display: none;
          }

          .ac-layout-header-avatar {
            width: 38px;
            min-width: 38px;
            height: 38px;
            font-size: 13px;
          }

          .ac-layout-toggle {
            width: 39px;
            min-width: 39px;
            height: 39px;
          }

          .ac-layout-content {
            padding: 17px;
          }

          .ac-layout-footer {
            justify-content: center;
            text-align: center;
            padding: 18px 15px;
          }
        }

        /* ACCESSIBILITY */

        .ac-layout button:focus-visible,
        .ac-layout a:focus-visible {
          outline: 3px solid #86c98f;
          outline-offset: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-layout *,
          .ac-layout *::before,
          .ac-layout *::after {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div
        className={
          `ac-layout ${
            compact ? 'is-collapsed' : ''
          }`
        }
      >

        {/* DESKTOP SIDEBAR */}

        {!isMobile && (
          <aside
            id="dashboard-sidebar"
            className="ac-layout-sidebar"
          >
            {sidebarContent}
          </aside>
        )}

        {/* MOBILE SIDEBAR */}

        {isMobile && (
          <dialog
            id="dashboard-sidebar"
            ref={mobileDialogRef}
            className="ac-layout-mobile-dialog"
            aria-label="Navigation menu"
            onCancel={() => setMobileOpen(false)}
            onClose={() => setMobileOpen(false)}
            onClick={(event) => {
              if (
                event.target === event.currentTarget &&
                event.clientX >=
                  event.currentTarget.getBoundingClientRect()
                    .right
              ) {
                setMobileOpen(false);
              }
            }}
          >
            {sidebarContent}
          </dialog>
        )}

        {/* MAIN APPLICATION AREA */}

        <div className="ac-layout-main">

          {/* HEADER */}

          <header className="ac-layout-header">

            <div className="ac-layout-header-left">

              {/* SIDEBAR TOGGLE BUTTON */}

              <button
                type="button"
                className="ac-layout-toggle"
                onClick={toggleSidebar}
                aria-controls="dashboard-sidebar"
                aria-expanded={
                  isMobile
                    ? mobileOpen
                    : !collapsed
                }
                aria-label={
                  isMobile
                    ? 'Open navigation'
                    : collapsed
                      ? 'Expand sidebar'
                      : 'Collapse sidebar'
                }
              >
                {isMobile ? (
                  <Menu size={23} />
                ) : collapsed ? (
                  <PanelLeftOpen size={21} />
                ) : (
                  <PanelLeftClose size={21} />
                )}
              </button>

              {/* PAGE INFORMATION */}

              <div>

                <h1 className="ac-layout-page-title">
                  {title}
                </h1>

                {description && (
                  <p className="ac-layout-page-description">
                    {description}
                  </p>
                )}

              </div>

            </div>

            {/* HEADER ACTIONS */}

            <div className="ac-layout-header-right">

              {headerActions}

              {/* CURRENT USER */}

              <div className="ac-layout-header-user">

                <div className="ac-layout-header-avatar">
                  {initials}
                </div>

                <div className="ac-layout-header-user-details">

                  <div className="ac-layout-header-name">
                    {user?.fullName || 'User'}
                  </div>

                  <div className="ac-layout-header-role">
                    {currentRole?.title || 'User'}
                  </div>

                </div>
              </div>

            </div>

          </header>

          {/* DYNAMIC PAGE CONTENT */}

          <main className="ac-layout-content">

            <div className="ac-layout-content-inner">

              {children ?? <Outlet />}

            </div>

          </main>

          {/* FOOTER */}

          <footer className="ac-layout-footer">

            <div>
              © {new Date().getFullYear()} AgriConnect.
              All rights reserved.
            </div>

            <div className="ac-layout-footer-brand">
              <Sprout size={16} />

              Agricultural Marketplace
            </div>

          </footer>

        </div>
      </div>
    </>
  );
}