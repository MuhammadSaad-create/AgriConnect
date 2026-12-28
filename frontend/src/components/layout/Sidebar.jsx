import { lazy } from 'react';

import { NavLink } from 'react-router-dom';

import {
  Users,
  UserCheck,
  UserRound,
  ShieldCheck,
  FolderTree,
  Wheat,
  ShoppingBasket,
  ShoppingCart,
  Package,
  Truck,
  MapPin,
  ClipboardList,
  CreditCard,
  Wallet,
  TrendingUp,
  ChartColumn,
  FileText,
  Bell,
  Settings,
  Sparkles,
  Scale,
  History,
  Tractor,
  Store,
  CirclePlus,
  BadgeCheck,
  Clock3,
  Route,
  PackageCheck,
  ListChecks,
  ChartNoAxesCombined,
} from 'lucide-react';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

// ==========================================
// AUTOMATIC PAGE DISCOVERY
// ==========================================

const pageFiles = import.meta.glob(
  '../../pages/*/*.jsx'
);

// ==========================================
// ADMINISTRATOR NAVIGATION
// ==========================================

const adminMenu = [
  {
    section: 'User Management',
    items: [
      {
        label: 'All Users',
        path: '/admin/users',
        file: 'admin/UserManagement',
        icon: Users,
      },
      {
        label: 'Account Approvals',
        path: '/admin/approvals',
        file: 'admin/AccountApprovals',
        icon: UserCheck,
      },
      {
        label: 'Farmer Verification',
        path: '/admin/farmers',
        file: 'admin/FarmerVerification',
        icon: BadgeCheck,
      },
    ],
  },

  {
    section: 'Marketplace',
    items: [
      {
        label: 'Crop Categories',
        path: '/admin/categories',
        file: 'admin/CropCategories',
        icon: FolderTree,
      },
      {
        label: 'Crop Listings',
        path: '/admin/listings',
        file: 'admin/CropListings',
        icon: Wheat,
      },
      {
        label: 'Market Prices',
        path: '/admin/market-prices',
        file: 'admin/MarketPrices',
        icon: TrendingUp,
      },
    ],
  },

  {
    section: 'Operations',
    items: [
      {
        label: 'All Orders',
        path: '/admin/orders',
        file: 'admin/AllOrders',
        icon: ShoppingCart,
      },
      {
        label: 'Disputes',
        path: '/admin/disputes',
        file: 'admin/Disputes',
        icon: Scale,
      },
    ],
  },

  {
    section: 'Analytics',
    items: [
      {
        label: 'Reports & Analytics',
        path: '/admin/reports',
        file: 'admin/Reports',
        icon: ChartColumn,
      },
      {
        label: 'Audit Logs',
        path: '/admin/audit-logs',
        file: 'admin/AuditLogs',
        icon: FileText,
      },
    ],
  },

  {
    section: 'Account',
    items: [
      {
        label: 'Notifications',
        path: '/admin/notifications',
        file: 'shared/Notifications',
        icon: Bell,
      },
      {
        label: 'My Profile',
        path: '/admin/profile',
        file: 'shared/MyProfile',
        icon: UserRound,
      },
    ],
  },
];

// ==========================================
// FARMER NAVIGATION
// ==========================================

const farmerMenu = [
  {
    section: 'Farm Management',
    items: [
      {
        label: 'Farmer Profile',
        path: '/farmer/farm-profile',
        file: 'farmer/FarmerProfile',
        icon: Tractor,
      },
      {
        label: 'My Crops',
        path: '/farmer/crops',
        file: 'farmer/MyCrops',
        icon: Wheat,
      },
      {
        label: 'Add Crop',
        path: '/farmer/add-crop',
        file: 'farmer/AddCrop',
        icon: CirclePlus,
      },
    ],
  },

  {
    section: 'Business',
    items: [
      {
        label: 'Incoming Orders',
        path: '/farmer/orders',
        file: 'farmer/IncomingOrders',
        icon: Package,
      },
      {
        label: 'Transportation',
        path: '/farmer/transport',
        file: 'farmer/Transportation',
        icon: Truck,
      },
      {
        label: 'Payments',
        path: '/farmer/payments',
        file: 'shared/Payments',
        icon: Wallet,
      },
    ],
  },

  {
    section: 'Market Insights',
    items: [
      {
        label: 'Marketplace',
        path: '/farmer/marketplace',
        file: 'shared/Marketplace',
        icon: Store,
      },
      {
        label: 'Market Prices',
        path: '/farmer/market-prices',
        file: 'shared/MarketPrices',
        icon: TrendingUp,
      },
      {
        label: 'Price Trends',
        path: '/farmer/price-trends',
        file: 'farmer/PriceTrends',
        icon: ChartNoAxesCombined,
      },
    ],
  },

  {
    section: 'Account',
    items: [
      {
        label: 'Notifications',
        path: '/farmer/notifications',
        file: 'shared/Notifications',
        icon: Bell,
      },
      {
        label: 'My Profile',
        path: '/farmer/profile',
        file: 'shared/MyProfile',
        icon: UserRound,
      },
    ],
  },
];

// ==========================================
// BUYER NAVIGATION
// ==========================================

const buyerMenu = [
  {
    section: 'Marketplace',
    items: [
      {
        label: 'Browse Crops',
        path: '/buyer/marketplace',
        file: 'shared/Marketplace',
        icon: ShoppingBasket,
      },
      {
        label: 'Smart Matching',
        path: '/buyer/smart-matching',
        file: 'buyer/SmartMatching',
        icon: Sparkles,
      },
      {
        label: 'Market Prices',
        path: '/buyer/market-prices',
        file: 'shared/MarketPrices',
        icon: TrendingUp,
      },
      {
        label: 'Price Comparison',
        path: '/buyer/price-comparison',
        file: 'buyer/PriceComparison',
        icon: ChartColumn,
      },
    ],
  },

  {
    section: 'Purchases',
    items: [
      {
        label: 'My Orders',
        path: '/buyer/orders',
        file: 'buyer/MyOrders',
        icon: ShoppingCart,
      },
      {
        label: 'Track Deliveries',
        path: '/buyer/deliveries',
        file: 'buyer/TrackDeliveries',
        icon: MapPin,
      },
      {
        label: 'Payments',
        path: '/buyer/payments',
        file: 'shared/Payments',
        icon: CreditCard,
      },
      {
        label: 'My Disputes',
        path: '/buyer/disputes',
        file: 'buyer/MyDisputes',
        icon: Scale,
      },
    ],
  },

  {
    section: 'Account',
    items: [
      {
        label: 'Buyer Profile',
        path: '/buyer/buyer-profile',
        file: 'buyer/BuyerProfile',
        icon: ClipboardList,
      },
      {
        label: 'Notifications',
        path: '/buyer/notifications',
        file: 'shared/Notifications',
        icon: Bell,
      },
      {
        label: 'My Profile',
        path: '/buyer/profile',
        file: 'shared/MyProfile',
        icon: UserRound,
      },
    ],
  },
];

// ==========================================
// TRANSPORTER NAVIGATION
// ==========================================

const transporterMenu = [
  {
    section: 'Driver Management',
    items: [
      {
        label: 'Driver Profile',
        path: '/transporter/driver-profile',
        file: 'transporter/DriverProfile',
        icon: ShieldCheck,
      },
      {
        label: 'Available Jobs',
        path: '/transporter/jobs',
        file: 'transporter/AvailableJobs',
        icon: Truck,
      },
      {
        label: 'My Assignments',
        path: '/transporter/assignments',
        file: 'transporter/MyAssignments',
        icon: ListChecks,
      },
    ],
  },

  {
    section: 'Delivery Management',
    items: [
      {
        label: 'Active Deliveries',
        path: '/transporter/deliveries',
        file: 'transporter/ActiveDeliveries',
        icon: Route,
      },
      {
        label: 'Pickup & Delivery',
        path: '/transporter/confirmations',
        file: 'transporter/PickupDelivery',
        icon: PackageCheck,
      },
      {
        label: 'Delivery History',
        path: '/transporter/history',
        file: 'transporter/DeliveryHistory',
        icon: History,
      },
    ],
  },

  {
    section: 'Account',
    items: [
      {
        label: 'Notifications',
        path: '/transporter/notifications',
        file: 'shared/Notifications',
        icon: Bell,
      },
      {
        label: 'My Profile',
        path: '/transporter/profile',
        file: 'shared/MyProfile',
        icon: UserRound,
      },
    ],
  },
];

// ==========================================
// ROLE-BASED MENU CONFIGURATION
// ==========================================

export const ROLE_MENUS = {
  [ROLES.ADMIN]: adminMenu,
  [ROLES.FARMER]: farmerMenu,
  [ROLES.BUYER]: buyerMenu,
  [ROLES.TRANSPORTER]: transporterMenu,
};

export function getRoleMenu(role) {
  return ROLE_MENUS[role] || [];
}

// ==========================================
// AUTOMATIC PAGE LOADER
// ==========================================

const componentCache = new Map();

function resolvePage(file) {
  const path = `../../pages/${file}.jsx`;

  const loader = pageFiles[path];

  if (!loader) {
    return null;
  }

  if (!componentCache.has(path)) {
    componentCache.set(
      path,
      lazy(loader)
    );
  }

  return componentCache.get(path);
}

// ==========================================
// AUTOMATIC DASHBOARD DISCOVERY
// ==========================================

export const DASHBOARD_COMPONENTS = {
  [ROLES.ADMIN]:
    resolvePage('admin/AdminDashboard'),

  [ROLES.FARMER]:
    resolvePage('farmer/FarmerDashboard'),

  [ROLES.BUYER]:
    resolvePage('buyer/BuyerDashboard'),

  [ROLES.TRANSPORTER]:
    resolvePage('transporter/TransporterDashboard'),
};

// ==========================================
// AUTOMATIC ROLE ROUTES
// ==========================================

export const PAGE_ROUTES = Object.entries(
  ROLE_MENUS
).flatMap(([role, sections]) =>
  sections.flatMap((section) =>
    section.items
      .map((item) => ({
        role,
        path: item.path,
        Component: resolvePage(item.file),
      }))
      .filter((item) => item.Component)
  )
);

// ==========================================
// AUTOMATIC AVAILABLE ROUTES
// ==========================================

export const AVAILABLE_ROUTES = [
  '/admin/dashboard',
  '/farmer/dashboard',
  '/buyer/dashboard',
  '/transporter/dashboard',

  ...PAGE_ROUTES.map((item) => item.path),
];

// ==========================================
// SIDEBAR ITEM
// ==========================================

function SidebarItem({
  item,
  collapsed,
  availableRoutes,
}) {
  const Icon = item.icon || Settings;

  const available = availableRoutes.includes(
    item.path
  );

  if (!available) {
    return (
      <div
        className="ac-layout-nav-link ac-sidebar-disabled"
        title={`${item.label} — Coming soon`}
        role="link"
        aria-disabled="true"
        aria-label={`${item.label}, coming soon`}
      >

        <Icon
          size={20}
          strokeWidth={1.8}
        />

        {!collapsed && (
          <>
            <span className="ac-sidebar-label">
              {item.label}
            </span>

            <span className="ac-sidebar-pending">
              <Clock3 size={14} />
            </span>
          </>
        )}

      </div>
    );
  }

  return (
    <NavLink
      to={item.path}
      title={item.label}
      aria-label={item.label}
      className={({ isActive }) =>
        `ac-layout-nav-link ac-sidebar-link ${
          isActive ? 'active' : ''
        }`
      }
    >

      <Icon
        size={20}
        strokeWidth={1.8}
      />

      {!collapsed && (
        <span className="ac-sidebar-label">
          {item.label}
        </span>
      )}

    </NavLink>
  );
}

// ==========================================
// SIDEBAR SECTION
// ==========================================

function SidebarSection({
  section,
  collapsed,
  availableRoutes,
}) {
  return (
    <div
      className="ac-sidebar-section"
      role="group"
      aria-label={section.section}
    >

      {!collapsed ? (
        <div className="ac-sidebar-section-heading">
          {section.section}
        </div>
      ) : (
        <div className="ac-sidebar-divider" />
      )}

      {section.items.map((item) => (
        <SidebarItem
          key={item.path}
          item={item}
          collapsed={collapsed}
          availableRoutes={availableRoutes}
        />
      ))}

    </div>
  );
}

// ==========================================
// MAIN SIDEBAR
// ==========================================

export default function Sidebar({
  collapsed = false,
  availableRoutes = AVAILABLE_ROUTES,
}) {
  const { user } = useAuth();

  const menu = getRoleMenu(user?.role);

  if (!user) return null;

  return (
    <>
      <style>{`
        .ac-sidebar-section {
          margin-top: 15px;
        }

        .ac-sidebar-section-heading {
          color: #9dbfac;
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 1.3px;
          text-transform: uppercase;
          padding: 10px 15px 12px;
          white-space: nowrap;
          font-family: 'Inter', sans-serif;
        }

        .ac-sidebar-divider {
          height: 1px;
          background: rgba(255,255,255,0.13);
          margin: 15px 9px;
        }

        .ac-layout-navigation .ac-sidebar-link,
        .ac-layout-navigation .ac-sidebar-disabled {
          min-height: 46px;
          position: relative;
          font-size: 13px;
          font-weight: 500;
          gap: 12px;
          padding-top: 12px;
          padding-bottom: 12px;
        }

        .ac-sidebar-label {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ac-layout-navigation
        .ac-sidebar-link.active {
          background: #d5f58d;
          color: #143e28;
          font-weight: 600;
          box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        }

        .ac-layout-navigation
        .ac-sidebar-link.active svg {
          color: #143e28;
        }

        .ac-layout-navigation
        .ac-sidebar-link:not(.active):hover {
          background: rgba(255,255,255,0.10);
          color: #ffffff;
        }

        .ac-sidebar-link svg {
          transition: transform 0.2s ease;
        }

        .ac-sidebar-link:hover svg {
          transform: translateX(2px);
        }

        .ac-layout-navigation
        .ac-sidebar-disabled {
          color: #a5beaf;
          background: transparent;
          cursor: not-allowed;
          user-select: none;
        }

        .ac-layout-navigation
        .ac-sidebar-disabled:hover {
          background: rgba(255,255,255,0.03);
          color: #b8cfc1;
        }

        .ac-sidebar-pending {
          width: 21px;
          min-width: 21px;
          height: 21px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.07);
          color: #b9cebf;
        }

        .ac-layout.is-collapsed
        .ac-sidebar-section {
          margin-top: 10px;
        }

        .ac-layout.is-collapsed
        .ac-sidebar-link,
        .ac-layout.is-collapsed
        .ac-sidebar-disabled {
          justify-content: center;
          padding-left: 0;
          padding-right: 0;
        }

        @media (max-width: 991px) {
          .ac-layout-navigation
          .ac-sidebar-link,
          .ac-layout-navigation
          .ac-sidebar-disabled {
            min-height: 49px;
            font-size: 14px;
          }

          .ac-sidebar-section-heading {
            font-size: 11px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-sidebar-link svg {
            transition: none;
          }

          .ac-sidebar-link:hover svg {
            transform: none;
          }
        }
      `}</style>

      {menu.map((section) => (
        <SidebarSection
          key={section.section}
          section={section}
          collapsed={collapsed}
          availableRoutes={availableRoutes}
        />
      ))}

    </>
  );
}