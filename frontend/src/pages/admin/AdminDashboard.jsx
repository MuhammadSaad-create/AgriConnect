import {
  useEffect,
  useState,
} from 'react';

import {
  Activity,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Users,
  Wallet,
  Wheat,
} from 'lucide-react';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import api from '../../services/api';

import {
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../components/common/SharedComponents';

// ==========================================
// BACKEND API ENDPOINTS
// ==========================================

const sources = [
  [
    'users',
    '/users',
    'Accounts',
  ],

  [
    'farms',
    '/crop-listings/farmer-profiles',
    'Farmer verification',
  ],

  [
    'listings',
    '/crop-listings?limit=1',
    'Crop listings',
  ],

  [
    'orders',
    '/reports/orders',
    'Orders',
  ],

  [
    'payments',
    '/reports/payments',
    'Payments',
  ],

  [
    'prices',
    '/market-prices',
    'Market prices',
  ],

  [
    'logs',
    '/audit-logs',
    'Recent activity',
  ],
];

// ==========================================
// PAKISTANI CURRENCY FORMATTER
// ==========================================

const money = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  currencyDisplay: 'code',
});

// ==========================================
// CALCULATE TOTAL VALUES
// ==========================================

function sum(rows, field) {
  return rows?.reduce(
    (total, row) => total + Number(row[field]),
    0
  );
}

// ==========================================
// REUSABLE DASHBOARD CARD
// ==========================================

function Card({ title, children }) {
  return (
    <section className="ac-card">

      <div className="ac-card-header">
        <h3>{title}</h3>
      </div>

      <div className="ac-card-body">
        {children}
      </div>

    </section>
  );
}

// ==========================================
// HANDLE EMPTY OR UNAVAILABLE DATA
// ==========================================

function DataBlock({
  rows,
  empty,
  children,
}) {
  if (!rows) {
    return (
      <p className="ac-text-warning mb-0">
        Data unavailable.
      </p>
    );
  }

  if (!rows.length) {
    return (
      <p className="ac-text-muted mb-0">
        {empty}
      </p>
    );
  }

  return children;
}

// ==========================================
// PENDING REVIEW LIST
// ==========================================

function ReviewList({
  title,
  rows,
  nameKey,
  detailKey,
}) {
  return (
    <Card
      title={
        title + ' (' + (rows?.length ?? '—') + ')'
      }
    >

      <DataBlock
        rows={rows}
        empty="Nothing is waiting for review."
      >

        {rows?.slice(0, 5).map((row) => (
          <div
            key={row.id}
            className="d-flex align-items-center justify-content-between gap-2 py-2"
          >

            <div className="ac-wrap-text">

              <strong>
                {row[nameKey]}
              </strong>

              <div className="ac-text-muted ac-text-small">
                {row[detailKey]}
              </div>

            </div>

            <StatusBadge status="PENDING" />

          </div>
        ))}

        {rows?.length > 5 && (
          <small>
            Showing the five newest requests.
          </small>
        )}

      </DataBlock>

    </Card>
  );
}

// ==========================================
// USER ROLE DISTRIBUTION CHART
// ==========================================

function RoleChart({ users }) {
  const roles = [
    ['FARMER', 'Farmers'],
    ['BUYER', 'Buyers'],
    ['TRANSPORTER', 'Transporters'],
    ['ADMIN', 'Admins'],
  ];

  const counts = roles.map(([role, name]) => ({
    name,

    count: users?.filter(
      (user) => user.role === role
    ).length,
  }));

  return (
    <Card title="Accounts by role">

      <DataBlock
        rows={users}
        empty="No accounts found."
      >

        <ResponsiveContainer
          width="100%"
          height={225}
        >

          <BarChart
            data={counts}
            layout="vertical"
            margin={{
              right: 35,
            }}
          >

            <CartesianGrid
              horizontal={false}
              stroke="#e7eee9"
            />

            <XAxis
              type="number"
              allowDecimals={false}
            />

            <YAxis
              type="category"
              dataKey="name"
              width={90}
              tick={{
                fontSize: 12,
              }}
            />

            <Tooltip
              cursor={{
                fill: '#f0f7f1',
              }}
            />

            <Bar
              dataKey="count"
              name="Accounts"
              fill="#17683d"
              barSize={21}
              radius={[0, 6, 6, 0]}
              label={{
                position: 'right',
              }}
            />

          </BarChart>

        </ResponsiveContainer>

      </DataBlock>

    </Card>
  );
}

// ==========================================
// PREPARE MARKET PRICE DATA
// ==========================================

// The backend returns the newest 100 records.
// Separate prices by crop, market, city,
// quality grade and measurement unit.

function priceSeries(rows) {
  const groups = new Map();

  for (const row of rows ?? []) {
    const {
      categoryId,
      cropName,
      marketName,
      city,
      qualityGrade,
      unit,
    } = row;

    const key = JSON.stringify([
      categoryId,
      cropName,
      marketName,
      city,
      qualityGrade,
      unit,
    ]);

    if (!groups.has(key)) {
      groups.set(key, {
        key,

        label: [
          cropName,
          marketName,
          city,
          qualityGrade,
          unit,
        ].join(' · '),

        unit,

        dates: new Map(),
      });
    }

    const dates = groups.get(key).dates;

    // Keep the latest recorded price for each date.

    if (!dates.has(row.priceDate)) {
      dates.set(
        row.priceDate,
        Number(row.price)
      );
    }
  }

  return [...groups.values()];
}

// ==========================================
// MARKET PRICE LINE CHART
// ==========================================

function PriceChart({ rows }) {
  const [selected, setSelected] =
    useState('');

  const groups = priceSeries(rows);

  const group =
    groups.find((item) => item.key === selected)
    ?? groups[0];

  const points = group
    ? [...group.dates]
        .reverse()
        .map(([date, price]) => ({
          date,
          price,
        }))
    : [];

  return (
    <Card title="Market prices">

      <DataBlock
        rows={rows}
        empty="Add a market price to see the first quote here."
      >

        {/* MARKET PRICE FILTER */}

        <select
          className="ac-select mb-2"
          aria-label="Crop, market, city, grade and unit"
          value={group?.key ?? ''}
          onChange={(event) => {
            setSelected(event.target.value);
          }}
        >

          {groups.map((item) => (
            <option
              key={item.key}
              value={item.key}
            >
              {item.label}
            </option>
          ))}

        </select>

        <div className="ac-text-muted ac-text-small mb-2">
          Latest quote per date from the 100 most
          recent market records
        </div>

        {/* INTERACTIVE LINE GRAPH */}

        <ResponsiveContainer
          width="100%"
          height={185}
        >

          <LineChart
            data={points}
            margin={{
              top: 12,
              right: 20,
            }}
          >

            <CartesianGrid
              vertical={false}
              stroke="#e7eee9"
            />

            <XAxis
              dataKey="date"
              tickFormatter={(date) =>
                date.slice(5)
              }
              tick={{
                fontSize: 11,
              }}
              minTickGap={22}
            />

            <YAxis
              width={60}
              tick={{
                fontSize: 11,
              }}
            />

            <Tooltip
              formatter={(value) => [
                money.format(value),
                'Price per ' + group?.unit,
              ]}
            />

            <Line
              dataKey="price"
              stroke="#17683d"
              strokeWidth={3}
              dot={{
                r: 4,
              }}
            />

          </LineChart>

        </ResponsiveContainer>

        {/* LATEST PRICE */}

        {points.length > 0 && (
          <small>

            {points.at(-1).date}
            {' · '}

            {money.format(
              points.at(-1).price
            )}

            {' '}per {group.unit}

          </small>
        )}

      </DataBlock>

    </Card>
  );
}

// ==========================================
// MAIN ADMINISTRATOR DASHBOARD
// ==========================================

export default function AdminDashboard() {
  const [data, setData] = useState({});

  const [failed, setFailed] =
    useState([]);

  const [busy, setBusy] =
    useState(true);

  const [updated, setUpdated] =
    useState('');

  const [revision, setRevision] =
    useState(0);

  // ========================================
  // REFRESH DASHBOARD
  // ========================================

  function refresh() {
    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // RETRIEVE DASHBOARD DATA
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function load() {
      setBusy(true);

      // Execute all requests in parallel.

      const results = await Promise.allSettled(
        sources.map(([, path]) =>
          api.get(path, { signal })
        )
      );

      if (signal.aborted) {
        return;
      }

      const next = {};

      const errors = [];

      // Process each API response independently.

      results.forEach((result, index) => {
        const [key, , label] = sources[index];

        const body =
          result.status === 'fulfilled'
            ? result.value.data
            : null;

        const valid =
          key === 'listings'
            ? Number.isInteger(body?.total)
            : Array.isArray(body);

        if (valid) {
          next[key] = body;
        } else {
          errors.push(label);
        }
      });

      setData(next);

      setFailed(errors);

      setUpdated(
        new Date().toLocaleTimeString()
      );

      setBusy(false);
    }

    load();

    return () => {
      controller.abort();
    };
  }, [revision]);

  // ========================================
  // INITIAL LOADING SCREEN
  // ========================================

  if (busy && !updated) {
    return (
      <LoadingSpinner
        message="Loading administrator dashboard..."
      />
    );
  }

  // ========================================
  // EXTRACT BACKEND DATA
  // ========================================

  const {
    users,
    farms,
    listings,
    orders,
    payments,
    prices,
    logs,
  } = data;

  // Active user accounts
  const active = users?.filter(
    (user) => user.status === 'ACTIVE'
  ).length;

  // Accounts awaiting approval
  const pending = users?.filter(
    (user) => user.status === 'PENDING'
  );

  // Farmer profiles awaiting verification
  const pendingFarms = farms?.filter(
    (farm) =>
      farm.verificationStatus === 'PENDING'
  );

  // ========================================
  // ADMINISTRATOR INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE HEADER */}

      <PageHeader
        title="Marketplace overview"
        description={
          'Last checked at ' + updated
        }
        icon={TrendingUp}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-primary"
            onClick={refresh}
            disabled={busy}
          >

            <RefreshCw
              size={17}
              className={busy ? 'ac-spin' : ''}
            />

            {busy
              ? 'Refreshing...'
              : 'Refresh'}

          </button>
        }
      />

      {/* PARTIAL API ERROR HANDLING */}

      {failed.length > 0 && (
        <ErrorMessage
          message={
            'Could not load ' +
            failed.join(', ') +
            '.'
          }
          onRetry={
            busy ? undefined : refresh
          }
        />
      )}

      {/* ==================================== */}
      {/* DASHBOARD STATISTICS                 */}
      {/* ==================================== */}

      <div className="ac-grid ac-grid-4 ac-page-section">

        {/* TOTAL USERS */}

        <StatCard
          title="Registered users"
          value={users?.length}
          icon={Users}
          description={
            users
              ? active + ' active accounts'
              : 'Unavailable'
          }
        />

        {/* TOTAL CROP LISTINGS */}

        <StatCard
          title="Crop listings"
          value={listings?.total}
          icon={Wheat}
          color="orange"
          description="All listing statuses"
        />

        {/* TOTAL ORDERS */}

        <StatCard
          title="Total orders"
          value={sum(orders, 'orders')}
          icon={ShoppingCart}
          color="blue"
          description="Across all order statuses"
        />

        {/* CONFIRMED PAYMENTS */}

        <StatCard
          title="Confirmed payments"
          value={sum(payments, 'records')}
          icon={Wallet}
          color="purple"
          description="Number of confirmed transactions"
        />

      </div>

      {/* ==================================== */}
      {/* ADMINISTRATIVE REVIEWS AND CHARTS    */}
      {/* ==================================== */}

      <div className="ac-grid ac-grid-2 ac-page-section">

        {/* PENDING ACCOUNT APPROVALS */}

        <ReviewList
          title="Pending accounts"
          rows={pending}
          nameKey="fullName"
          detailKey="role"
        />

        {/* FARMER VERIFICATION REQUESTS */}

        <ReviewList
          title="Farmer verifications"
          rows={pendingFarms}
          nameKey="farmName"
          detailKey="location"
        />

        {/* USER ROLE CHART */}

        <RoleChart users={users} />

        {/* MARKET PRICE CHART */}

        <PriceChart rows={prices} />

        {/* ================================== */}
        {/* ORDER STATISTICS                   */}
        {/* ================================== */}

        <Card title="Orders by status">

          <DataBlock
            rows={orders}
            empty="No orders have been placed yet."
          >

            {orders?.map((row) => (
              <div
                key={row.status}
                className="d-flex flex-wrap justify-content-between gap-2 py-2"
              >

                <StatusBadge
                  status={row.status}
                />

                <span>

                  {row.orders}

                  {' · '}

                  {money.format(
                    row.order_value_pkr
                  )}

                </span>

              </div>
            ))}

          </DataBlock>

        </Card>

        {/* ================================== */}
        {/* PAYMENT STATISTICS                 */}
        {/* ================================== */}

        <Card title="Confirmed payments by method">

          <DataBlock
            rows={payments}
            empty="No payments have been confirmed yet."
          >

            {payments?.map((row) => (
              <div
                key={row.method}
                className="d-flex flex-wrap justify-content-between gap-2 py-2"
              >

                <StatusBadge
                  status={row.method}
                  showDot={false}
                />

                <span>

                  {row.records}

                  {' · '}

                  {money.format(
                    row.confirmed_pkr
                  )}

                </span>

              </div>
            ))}

          </DataBlock>

        </Card>

      </div>

      {/* ==================================== */}
      {/* RECENT SYSTEM ACTIVITY               */}
      {/* ==================================== */}

      <Card title="Recent activity">

        <DataBlock
          rows={logs}
          empty="No activity has been recorded yet."
        >

          {logs?.slice(0, 6).map((log) => (
            <div
              key={log.id}
              className="d-flex align-items-center gap-3 py-3 border-bottom flex-wrap"
            >

              <Activity
                size={19}
                className="ac-text-primary"
              />

              <div className="flex-grow-1 ac-wrap-text">

                <strong>
                  {log.actor_name}
                </strong>

                <div>
                  {log.summary}
                </div>

              </div>

              <time
                className="ac-text-muted ac-text-small"
                dateTime={log.created_at}
              >

                {new Date(
                  log.created_at
                ).toLocaleString('en-PK')}

              </time>

            </div>
          ))}

        </DataBlock>

      </Card>

    </div>
  );
}