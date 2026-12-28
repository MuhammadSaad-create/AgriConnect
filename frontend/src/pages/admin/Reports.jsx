import {
  useEffect,
  useState,
} from 'react';

import {
  ChartColumn,
  RefreshCw,
  ShoppingCart,
  CheckCircle2,
  Wallet,
  Truck,
  Printer,
  Wheat,
  CreditCard,
  Package,
  TrendingUp,
  BarChart3,
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  StatCard,
  StatusBadge,
  Pagination,
  SearchBar,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const COLORS = [
  '#17683d',
  '#2563eb',
  '#e59b21',
  '#8b5cf6',
  '#dc3545',
  '#0891b2',
  '#65a30d',
  '#ea580c',
  '#64748b',
];

// ==========================================
// FORMAT NUMBERS
// ==========================================

function formatNumber(value) {
  return Number(value || 0).toLocaleString('en-PK');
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
// EXACT PAYMENT TOTAL
// ==========================================

function calculatePaymentTotal(payments) {
  const totalPaisa = payments.reduce(
    (total, payment) => {
      const amount = String(
        payment.confirmed_pkr || '0'
      );

      const [whole, decimal = ''] =
        amount.split('.');

      return (
        total +
        BigInt(whole) * 100n +
        BigInt(decimal.padEnd(2, '0').slice(0, 2))
      );
    },
    0n
  );

  return (
    (totalPaisa / 100n).toString() +
    '.' +
    (totalPaisa % 100n)
      .toString()
      .padStart(2, '0')
  );
}

// ==========================================
// FORMAT LABELS
// ==========================================

function formatLabel(value) {
  return String(value || 'Unknown')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// REUSABLE REPORT CARD
// ==========================================

function ReportCard({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <section className="ac-card ac-report-card">

      <div className="ac-card-header">

        <div>

          <h3 className="d-flex align-items-center gap-2">

            <Icon size={20} />

            {title}

          </h3>

          {description && (
            <div className="ac-text-muted ac-text-small mt-1">
              {description}
            </div>
          )}

        </div>

      </div>

      <div className="ac-card-body">

        {children}

      </div>

    </section>
  );
}

// ==========================================
// EMPTY REPORT COMPONENT
// ==========================================

function EmptyReport({
  message = 'Data will appear when transactions are recorded.',
}) {
  return (
    <EmptyState
      icon={BarChart3}
      title="No report data available"
      description={message}
    />
  );
}

// ==========================================
// MAIN REPORTS COMPONENT
// ==========================================

export default function Reports() {

  // ========================================
  // DATA STATES
  // ========================================

  const [orders, setOrders] = useState([]);

  const [payments, setPayments] = useState([]);

  const [logistics, setLogistics] = useState([]);

  const [prices, setPrices] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  const [lastUpdated, setLastUpdated] =
    useState('');

  // SEARCH AND PAGINATION

  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);

  // ========================================
  // FETCH ALL REPORTS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadReports() {
      setLoading(true);
      setError('');

      try {
        const [
          orderResponse,
          paymentResponse,
          logisticsResponse,
          priceResponse,
        ] = await Promise.all([

          api.get('/reports/orders', {
            signal,
          }),

          api.get('/reports/payments', {
            signal,
          }),

          api.get('/reports/logistics', {
            signal,
          }),

          api.get('/reports/prices', {
            signal,
          }),

        ]);

        if (
          !Array.isArray(orderResponse.data) ||
          !Array.isArray(paymentResponse.data) ||
          !Array.isArray(logisticsResponse.data) ||
          !Array.isArray(priceResponse.data)
        ) {
          throw new Error(
            'Unexpected reports response.'
          );
        }

        if (!signal.aborted) {
          setOrders(orderResponse.data);

          setPayments(paymentResponse.data);

          setLogistics(logisticsResponse.data);

          setPrices(priceResponse.data);

          setLastUpdated(
            new Date().toLocaleString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
              timeZone: 'Asia/Karachi',
            })
          );
        }

      } catch (err) {
        if (!signal.aborted) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadReports();

    return () => controller.abort();

  }, [revision]);

  // ========================================
  // REFRESH REPORTS
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // PRINT REPORT
  // ========================================

  function printReport() {
    window.print();
  }

  // ========================================
  // ORDER STATISTICS
  // ========================================

  const totalOrders = orders.reduce(
    (total, item) =>
      total + Number(item.orders),
    0
  );

  const completedOrders = Number(
    orders.find(
      (item) => item.status === 'COMPLETED'
    )?.orders || 0
  );

  const completionRate = totalOrders
    ? (
        (completedOrders / totalOrders) * 100
      ).toFixed(1)
    : '0.0';

  // ========================================
  // PAYMENT STATISTICS
  // ========================================

  const confirmedPayments = payments.reduce(
    (total, item) =>
      total + Number(item.records),
    0
  );

  const totalPayments =
    calculatePaymentTotal(payments);

  // ========================================
  // LOGISTICS STATISTICS
  // ========================================

  const totalBookings = logistics.reduce(
    (total, item) =>
      total + Number(item.bookings),
    0
  );

  const confirmedDeliveries = logistics.reduce(
    (total, item) =>
      total + Number(item.buyer_confirmations),
    0
  );

  const totalWeight = logistics.reduce(
    (total, item) =>
      total + Number(item.declared_kg || 0),
    0
  );

  // ========================================
  // ORDER CHART DATA
  // ========================================

  const orderChart = orders.map((item) => ({
    name: formatLabel(item.status),
    value: Number(item.orders),
  }));

  // ========================================
  // PAYMENT CHART DATA
  // ========================================

  const paymentChart = payments.map((item) => ({
    name: formatLabel(item.method),
    amount: Number(item.confirmed_pkr),
    records: Number(item.records),
  }));

  // ========================================
  // LOGISTICS CHART DATA
  // ========================================

  const logisticsChart = logistics.map(
    (item) => ({
      name: formatLabel(item.status),
      bookings: Number(item.bookings),
      confirmations: Number(
        item.buyer_confirmations
      ),
    })
  );

  // ========================================
  // CROP PRICE SEARCH
  // ========================================

  const term = search.trim().toLowerCase();

  const filteredPrices = prices.filter((item) =>

    [
      item.title,
      item.unit,
      item.quality_grade,
    ].some((value) =>
      String(value || '')
        .toLowerCase()
        .includes(term)
    )

  );

  // ========================================
  // PRICE PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(filteredPrices.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, lastPage);

  const start = (currentPage - 1) * PAGE_SIZE;

  const visiblePrices = filteredPrices.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page ac-reports-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-report-card {
          min-width: 0;
          overflow: hidden;
        }

        .ac-report-chart {
          width: 100%;
          height: 320px;
          min-width: 0;
        }

        .ac-report-summary {
          background: linear-gradient(
            125deg,
            #0b3c28,
            #17683d
          );
          color: #ffffff;
          border-radius: 18px;
          padding: 26px;
        }

        .ac-report-summary h3 {
          color: #ffffff;
          margin-bottom: 8px;
          font-weight: 600;
        }

        .ac-report-summary p {
          color: #d3ebdc;
          margin-bottom: 0;
        }

        .ac-report-progress {
          height: 10px;
          background: rgba(255,255,255,0.18);
          overflow: hidden;
          border-radius: 20px;
          margin-top: 18px;
        }

        .ac-report-progress-value {
          height: 100%;
          background: #d5f58d;
          border-radius: 20px;
          transition: width 0.5s ease;
        }

        .ac-report-rate {
          color: #d5f58d;
          font-size: 34px;
          font-weight: 700;
        }

        .ac-report-note {
          color: #6b7c73;
          font-size: 13px;
          line-height: 1.7;
        }

        .ac-report-metric {
          padding: 15px;
          background: #f4f8f5;
          border: 1px solid #e1ebe4;
          border-radius: 12px;
        }

        .ac-report-metric strong {
          display: block;
          font-size: 20px;
          color: #164b30;
          margin-top: 6px;
          overflow-wrap: anywhere;
        }

        .ac-report-print-only {
          display: none;
        }

        @media (max-width: 768px) {
          .ac-report-chart {
            height: 280px;
          }

          .ac-report-summary {
            padding: 20px;
          }

          .ac-report-rate {
            font-size: 28px;
          }
        }

        @media print {
          body {
            background: white !important;
          }

          .ac-layout-sidebar,
          .ac-layout-header,
          .ac-report-no-print,
          .ac-reports-page button,
          .ac-report-screen-only {
            display: none !important;
          }

          .ac-report-print-only {
            display: block !important;
          }

          .ac-report-card {
            overflow: visible !important;
            box-shadow: none !important;
            margin-bottom: 20px;
          }

          .ac-report-summary {
            background: white !important;
            color: black !important;
            border: 1px solid #ddd;
          }

          .ac-report-summary h3,
          .ac-report-summary p,
          .ac-report-rate {
            color: black !important;
          }

          .ac-report-progress {
            display: none;
          }

          .ac-reports-page .ac-table-wrapper {
            overflow: visible !important;
          }

          .ac-reports-page table {
            min-width: 0 !important;
            width: 100% !important;
            font-size: 10px;
          }

          .ac-reports-page tr {
            break-inside: avoid;
          }

          .ac-report-chart {
            break-inside: avoid;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Reports & analytics"
        description="Monitor marketplace performance, financial activity and transportation operations."
        icon={ChartColumn}
        actions={
          <div className="d-flex gap-2 flex-wrap ac-report-no-print">

            <button
              type="button"
              className="ac-btn ac-btn-secondary"
              onClick={refresh}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? 'ac-spin' : ''}
              />

              Refresh
            </button>

            <button
              type="button"
              className="ac-btn ac-btn-primary"
              onClick={printReport}
              disabled={loading || !!error}
            >
              <Printer size={16} />
              Print report
            </button>

          </div>
        }
      />

      {/* LOADING STATE */}

      {loading ? (

        <LoadingSpinner
          message="Generating marketplace reports..."
        />

      ) : error ? (

        <ErrorMessage
          message={error}
          onRetry={refresh}
        />

      ) : (

        <>

          {/* REPORT TIMESTAMP */}

          <div className="ac-text-muted ac-text-small">

            All-time marketplace report · Updated
            {' '}
            {lastUpdated} PKT

          </div>

          {/* STATISTICS CARDS */}

          <div className="ac-grid ac-grid-4">

            <StatCard
              title="Total orders"
              value={formatNumber(totalOrders)}
              icon={ShoppingCart}
              color="blue"
              description="Across all order statuses"
            />

            <StatCard
              title="Completed orders"
              value={formatNumber(completedOrders)}
              icon={CheckCircle2}
              color="green"
              description={`${completionRate}% completion rate`}
            />

            <StatCard
              title="Confirmed payments"
              value={formatNumber(confirmedPayments)}
              icon={Wallet}
              color="purple"
              description="Confirmed transactions"
            />

            <StatCard
              title="Transport bookings"
              value={formatNumber(totalBookings)}
              icon={Truck}
              color="orange"
              description="All transportation requests"
            />

          </div>

          {/* PERFORMANCE SUMMARY */}

          <section className="ac-report-summary">

            <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">

              <div>

                <h3>Order completion rate</h3>

                <p>

                  {formatNumber(completedOrders)}
                  {' '}of{' '}
                  {formatNumber(totalOrders)}
                  {' '}orders completed

                </p>

              </div>

              <div className="ac-report-rate">
                {completionRate}%
              </div>

            </div>

            <div
              className="ac-report-progress"
              role="progressbar"
              aria-label="Order completion rate"
              aria-valuenow={Number(completionRate)}
              aria-valuemin={0}
              aria-valuemax={100}
            >

              <div
                className="ac-report-progress-value"
                style={{
                  width: `${completionRate}%`,
                }}
              />

            </div>

          </section>

          {/* ADDITIONAL STATISTICS */}

          <div className="ac-grid ac-grid-3">

            <div className="ac-report-metric">

              <div className="ac-text-muted ac-text-small">
                Confirmed payment value
              </div>

              <strong>
                {formatMoney(totalPayments)}
              </strong>

            </div>

            <div className="ac-report-metric">

              <div className="ac-text-muted ac-text-small">
                Declared transport weight
              </div>

              <strong>
                {formatNumber(totalWeight)} KG
              </strong>

            </div>

            <div className="ac-report-metric">

              <div className="ac-text-muted ac-text-small">
                Buyer-confirmed deliveries
              </div>

              <strong>
                {formatNumber(confirmedDeliveries)}
              </strong>

            </div>

          </div>

          {/* CHARTS */}

          <div className="ac-grid ac-grid-2">

            {/* ORDER DISTRIBUTION */}

            <ReportCard
              title="Order distribution"
              description="Orders grouped by their current status."
              icon={ShoppingCart}
            >

              {orderChart.length ? (

                <div className="ac-report-chart">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <PieChart>

                      <Pie
                        data={orderChart}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="48%"
                        outerRadius="72%"
                        paddingAngle={3}
                      >

                        {orderChart.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={
                              COLORS[index % COLORS.length]
                            }
                          />
                        ))}

                      </Pie>

                      <Tooltip
                        formatter={(value) =>
                          formatNumber(value)
                        }
                      />

                      <Legend />

                    </PieChart>

                  </ResponsiveContainer>

                </div>

              ) : (

                <EmptyReport
                  message="Order distribution will appear after buyers place orders."
                />

              )}

            </ReportCard>

            {/* PAYMENTS CHART */}

            <ReportCard
              title="Payment methods"
              description="Confirmed payment value by payment method."
              icon={CreditCard}
            >

              {paymentChart.length ? (

                <div className="ac-report-chart">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <BarChart
                      data={paymentChart}
                      margin={{
                        top: 15,
                        right: 15,
                        left: 10,
                        bottom: 10,
                      }}
                    >

                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e3ebe5"
                      />

                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis
                        width={80}
                        tick={{ fontSize: 11 }}
                        tickFormatter={(value) =>
                          new Intl.NumberFormat(
                            'en',
                            { notation: 'compact' }
                          ).format(value)
                        }
                      />

                      <Tooltip
                        formatter={(value) =>
                          [
                            formatMoney(value),
                            'Confirmed amount',
                          ]
                        }
                      />

                      <Bar
                        dataKey="amount"
                        name="Confirmed amount"
                        fill="#17683d"
                        radius={[7, 7, 0, 0]}
                        maxBarSize={65}
                      />

                    </BarChart>

                  </ResponsiveContainer>

                </div>

              ) : (

                <EmptyReport
                  message="Payment analytics will appear after payments are confirmed."
                />

              )}

            </ReportCard>

          </div>

          {/* ORDER STATUS REPORT */}

          <ReportCard
            title="Order summary"
            description="Order counts and recorded values grouped by status."
            icon={Package}
          >

            {orders.length ? (

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Status</th>
                      <th scope="col">Orders</th>
                      <th scope="col">Percentage</th>
                      <th scope="col">Order value</th>
                    </tr>

                  </thead>

                  <tbody>

                    {orders.map((item) => (

                      <tr key={item.status}>

                        <td>
                          <StatusBadge status={item.status} />
                        </td>

                        <td>
                          {formatNumber(item.orders)}
                        </td>

                        <td>
                          {totalOrders
                            ? (
                                Number(item.orders) /
                                totalOrders *
                                100
                              ).toFixed(1)
                            : '0.0'}
                          %
                        </td>

                        <td className="fw-semibold">
                          {formatMoney(item.order_value_pkr)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            ) : (

              <EmptyReport />

            )}

            <p className="ac-report-note mt-3 mb-0">
              Order values include orders in their respective
              statuses. Confirmed payments are reported separately.
            </p>

          </ReportCard>

          {/* FINANCIAL REPORT */}

          <ReportCard
            title="Payment summary"
            description="Financial records for confirmed transactions."
            icon={Wallet}
          >

            {payments.length ? (

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Payment method</th>
                      <th scope="col">Transactions</th>
                      <th scope="col">Confirmed amount</th>
                    </tr>

                  </thead>

                  <tbody>

                    {payments.map((item) => (

                      <tr key={item.method}>

                        <td className="fw-semibold">
                          {formatLabel(item.method)}
                        </td>

                        <td>
                          {formatNumber(item.records)}
                        </td>

                        <td className="ac-text-success fw-semibold">
                          {formatMoney(item.confirmed_pkr)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                  <tfoot>

                    <tr>

                      <td className="fw-bold">
                        Total
                      </td>

                      <td className="fw-bold">
                        {formatNumber(confirmedPayments)}
                      </td>

                      <td className="fw-bold ac-text-success">
                        {formatMoney(totalPayments)}
                      </td>

                    </tr>

                  </tfoot>

                </table>

              </div>

            ) : (

              <EmptyReport
                message="No confirmed payments have been recorded."
              />

            )}

          </ReportCard>

          {/* LOGISTICS REPORT */}

          <ReportCard
            title="Logistics performance"
            description="Transportation bookings and buyer confirmations."
            icon={Truck}
          >

            {logisticsChart.length ? (

              <>

                <div className="ac-report-chart mb-4">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <BarChart
                      data={logisticsChart}
                      margin={{
                        top: 15,
                        right: 20,
                        left: 0,
                        bottom: 10,
                      }}
                    >

                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e3ebe5"
                      />

                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                      />

                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11 }}
                      />

                      <Tooltip />

                      <Legend />

                      <Bar
                        dataKey="bookings"
                        name="Transport bookings"
                        fill="#2563eb"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={55}
                      />

                      <Bar
                        dataKey="confirmations"
                        name="Buyer confirmations"
                        fill="#17683d"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={55}
                      />

                    </BarChart>

                  </ResponsiveContainer>

                </div>

                <div className="ac-table-wrapper">

                  <table className="ac-table">

                    <thead>

                      <tr>
                        <th scope="col">Status</th>
                        <th scope="col">Bookings</th>
                        <th scope="col">Weight (KG)</th>
                        <th scope="col">Buyer confirmations</th>
                      </tr>

                    </thead>

                    <tbody>

                      {logistics.map((item) => (

                        <tr key={item.status}>

                          <td>
                            <StatusBadge status={item.status} />
                          </td>

                          <td>
                            {formatNumber(item.bookings)}
                          </td>

                          <td>
                            {formatNumber(item.declared_kg)}
                          </td>

                          <td>
                            {formatNumber(
                              item.buyer_confirmations
                            )}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </>

            ) : (

              <EmptyReport
                message="Transportation statistics will appear when bookings are created."
              />

            )}

          </ReportCard>

          {/* CROP PRICE ANALYTICS */}

          <ReportCard
            title="Crop selling price analysis"
            description="Weighted selling prices calculated from completed orders."
            icon={Wheat}
          >

            <div className="ac-toolbar ac-report-no-print">

              <SearchBar
                value={search}
                onChange={(value) => {
                  setSearch(value);
                  setPage(1);
                }}
                placeholder="Search crop, unit or grade"
                ariaLabel="Search crop price reports"
              />

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>

            </div>

            {filteredPrices.length ? (

              <>

                <div className="ac-table-wrapper ac-report-screen-only">

                  <table className="ac-table">

                    <thead>

                      <tr>
                        <th scope="col">Crop</th>
                        <th scope="col">Unit</th>
                        <th scope="col">Grade</th>
                        <th scope="col">Samples</th>
                        <th scope="col">Weighted price</th>
                      </tr>

                    </thead>

                    <tbody>

                      {visiblePrices.map((item, index) => (

                        <tr
                          key={
                            `${item.title}-${item.unit}-${item.quality_grade}-${index}`
                          }
                        >

                          <td>

                            <div className="d-flex align-items-center gap-2">

                              <Wheat
                                size={17}
                                color="#17683d"
                              />

                              <span className="fw-semibold">
                                {item.title}
                              </span>

                            </div>

                          </td>

                          <td>{item.unit}</td>

                          <td>
                            Grade {item.quality_grade}
                          </td>

                          <td>
                            {formatNumber(item.samples)}
                          </td>

                          <td className="ac-text-success fw-semibold">

                            {formatMoney(
                              item.weighted_price_pkr
                            )}

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

                {/* PRINT ALL MATCHING PRICE ROWS */}

                <div className="ac-report-print-only">

                  <table className="ac-table">

                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Unit</th>
                        <th>Grade</th>
                        <th>Samples</th>
                        <th>Weighted price</th>
                      </tr>
                    </thead>

                    <tbody>

                      {filteredPrices.map((item, index) => (

                        <tr key={index}>

                          <td>{item.title}</td>

                          <td>{item.unit}</td>

                          <td>{item.quality_grade}</td>

                          <td>{item.samples}</td>

                          <td>
                            {formatMoney(
                              item.weighted_price_pkr
                            )}
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

                <div className="ac-report-no-print">

                  <Pagination
                    currentPage={currentPage}
                    totalItems={filteredPrices.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />

                </div>

              </>

            ) : (

              <EmptyReport
                message={
                  prices.length
                    ? 'No crop prices match your search.'
                    : 'Selling price analytics will appear after orders are completed.'
                }
              />

            )}

            <div className="ac-report-note mt-3">

              <TrendingUp
                size={15}
                className="me-1"
              />

              Weighted price is calculated by dividing
              the total selling value by the total quantity
              sold for each crop, unit and quality grade.
              The report includes up to 100 crop groups.

            </div>

          </ReportCard>

        </>
      )}

    </div>
  );
}