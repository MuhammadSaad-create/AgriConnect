import {
  useEffect,
  useState,
} from 'react';

import {
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Search,
  Wheat,
  MapPin,
  ChartColumn,
  ChartNoAxesCombined,
  CircleDollarSign,
  CalendarDays,
  Info,
  Minus,
  Activity,
  History,
  SlidersHorizontal,
} from 'lucide-react';

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  PageHeader,
  StatCard,
  LoadingSpinner,
  ErrorMessage,
  EmptyState,
  Pagination,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const INITIAL_FILTERS = {
  cropName: '',
  city: '',
  unit: '',
  qualityGrade: '',
  fromDate: '',
  toDate: '',
};

const UNITS = [
  'KG',
  'GRAM',
  'TON',
  'MAUND',
];

const GRADES = [
  'A',
  'B',
  'C',
];

// ==========================================
// FORMAT CURRENCY
// ==========================================

function formatCurrency(value) {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return '—';
  }

  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {
  if (!value) {
    return '—';
  }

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
// SHORT DATE FOR CHART
// ==========================================

function shortDate(value) {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// FORMAT NAMES
// ==========================================

function formatName(value) {
  return String(value || '')
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// GROUP COMPARABLE PRICE RECORDS
// ==========================================

function groupRecords(records) {
  const groups = new Map();

  records.forEach((record) => {
    const key = JSON.stringify([
      record.cropName,
      record.city,
      record.unit,
      record.qualityGrade,
    ]);

    if (!groups.has(key)) {
      groups.set(key, {
        key,

        label:
          `${formatName(record.city)} · ` +
          `${record.unit} · ` +
          `Grade ${record.qualityGrade}`,

        records: [],
      });
    }

    groups.get(key).records.push({
      ...record,

      averagePrice: Number(
        record.averagePrice
      ),

      minimumPrice: Number(
        record.minimumPrice
      ),

      maximumPrice: Number(
        record.maximumPrice
      ),

      totalRecords: Number(
        record.totalRecords
      ),
    });
  });

  return Array.from(groups.values()).map(
    (group) => ({
      ...group,

      records: group.records.sort(
        (a, b) =>
          new Date(a.date) - new Date(b.date)
      ),
    })
  );
}

// ==========================================
// CUSTOM CHART TOOLTIP
// ==========================================

function PriceTooltip({
  active,
  payload,
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const record = payload[0].payload;

  return (
    <div className="ac-trend-tooltip">

      <div className="fw-bold mb-2">

        {formatDate(record.date)}

      </div>

      <div className="ac-text-muted ac-text-small mb-2">

        {formatName(record.city)}
        {' · '}
        {record.unit}
        {' · Grade '}
        {record.qualityGrade}

      </div>

      <div className="d-flex justify-content-between gap-3 mb-1">

        <span style={{ color: '#16a34a' }}>
          Minimum
        </span>

        <strong>

          {formatCurrency(
            record.minimumPrice
          )}

        </strong>

      </div>

      <div className="d-flex justify-content-between gap-3 mb-1">

        <span style={{ color: '#2563eb' }}>
          Average
        </span>

        <strong>

          {formatCurrency(
            record.averagePrice
          )}

        </strong>

      </div>

      <div className="d-flex justify-content-between gap-3">

        <span style={{ color: '#ea580c' }}>
          Maximum
        </span>

        <strong>

          {formatCurrency(
            record.maximumPrice
          )}

        </strong>

      </div>

    </div>
  );
}

// ==========================================
// MAIN PRICE TRENDS COMPONENT
// ==========================================

export default function PriceTrends() {

  // ========================================
  // DATA STATES
  // ========================================

  const [groups, setGroups] =
    useState([]);

  const [selectedGroup, setSelectedGroup] =
    useState('');

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState('');

  const [revision, setRevision] =
    useState(0);

  const [lastUpdated, setLastUpdated] =
    useState('');

  // ========================================
  // FILTER STATES
  // ========================================

  const [filters, setFilters] =
    useState(INITIAL_FILTERS);

  const [appliedFilters, setAppliedFilters] =
    useState(null);

  const [filterError, setFilterError] =
    useState('');

  // ========================================
  // INTERFACE STATES
  // ========================================

  const [chartType, setChartType] =
    useState('line');

  const [page, setPage] =
    useState(1);

  // ========================================
  // FETCH HISTORICAL PRICE TRENDS
  // ========================================

  useEffect(() => {
    if (!appliedFilters) {
      return;
    }

    const controller = new AbortController();

    const { signal } = controller;

    async function loadTrends() {
      setLoading(true);

      setError('');

      try {
        const params = {};

        Object.entries(appliedFilters).forEach(
          ([key, value]) => {
            const cleaned = String(value).trim();

            if (cleaned !== '') {
              params[key] = cleaned;
            }
          }
        );

        const { data } = await api.get(
          '/market-prices/trends',
          {
            params,
            signal,
          }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            'Unexpected price trends response.'
          );
        }

        if (!signal.aborted) {
          const groupedData =
            groupRecords(data);

          setGroups(groupedData);

          setSelectedGroup((previous) =>
            groupedData.some(
              (group) => group.key === previous
            )
              ? previous
              : groupedData[0]?.key || ''
          );

          setPage(1);

          setLastUpdated(
            new Date().toLocaleTimeString(
              'en-PK',
              {
                timeZone: 'Asia/Karachi',
              }
            )
          );
        }
      } catch (err) {
        if (!signal.aborted) {
          setError(
            getErrorMessage(err)
          );
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTrends();

    return () => {
      controller.abort();
    };
  }, [appliedFilters, revision]);

  // ========================================
  // REFRESH DATA
  // ========================================

  function refresh() {
    if (!appliedFilters) {
      return;
    }

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // HANDLE FORM INPUT
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFilterError('');
  }

  // ========================================
  // SEARCH PRICE TRENDS
  // ========================================

  function handleSearch(event) {
    event.preventDefault();

    const cropName =
      filters.cropName.trim();

    const city =
      filters.city.trim();

    if (cropName.length < 2) {
      setFilterError(
        'Please enter a valid crop name.'
      );

      return;
    }

    if (city && city.length < 2) {
      setFilterError(
        'City must contain at least 2 characters.'
      );

      return;
    }

    if (
      filters.fromDate &&
      filters.toDate &&
      filters.fromDate > filters.toDate
    ) {
      setFilterError(
        'Start date cannot be after the end date.'
      );

      return;
    }

    setFilterError('');

    setPage(1);

    setAppliedFilters({
      ...filters,

      cropName,

      city,

      unit:
        filters.unit.trim().toUpperCase(),

      qualityGrade:
        filters.qualityGrade.trim().toUpperCase(),
    });
  }

  // ========================================
  // RESET ALL FILTERS
  // ========================================

  function resetFilters() {
    setFilters(INITIAL_FILTERS);

    setAppliedFilters(null);

    setGroups([]);

    setSelectedGroup('');

    setFilterError('');

    setError('');

    setLoading(false);

    setLastUpdated('');

    setPage(1);
  }

  // ========================================
  // SELECT CURRENT PRICE GROUP
  // ========================================

  const currentGroup = groups.find(
    (group) => group.key === selectedGroup
  );

  const records =
    currentGroup?.records || [];

  // Detect ambiguous dates when separate
  // categories share the same crop name.

  const hasDuplicateDates =
    new Set(
      records.map((item) => item.date)
    ).size !== records.length;

  const hasData =
    records.length > 0;

  const canAnalyze =
    hasData && !hasDuplicateDates;

  // ========================================
  // CALCULATE PRICE STATISTICS
  // ========================================

  const minimumPrice = canAnalyze
    ? records.reduce(
        (lowest, item) =>
          Math.min(lowest, item.minimumPrice),
        Infinity
      )
    : 0;

  const maximumPrice = canAnalyze
    ? records.reduce(
        (highest, item) =>
          Math.max(highest, item.maximumPrice),
        -Infinity
      )
    : 0;

  const totalObservations = records.reduce(
    (total, item) =>
      total + item.totalRecords,
    0
  );

  const averagePrice =
    canAnalyze && totalObservations > 0
      ? records.reduce(
          (total, item) =>
            total +
            item.averagePrice *
              item.totalRecords,
          0
        ) / totalObservations
      : 0;

  const firstPrice = canAnalyze
    ? records[0].averagePrice
    : 0;

  const latestPrice = canAnalyze
    ? records[records.length - 1].averagePrice
    : 0;

  const priceDifference =
    latestPrice - firstPrice;

  const hasTrend =
    canAnalyze &&
    records.length >= 2 &&
    firstPrice > 0;

  const priceChange = hasTrend
    ? (
        priceDifference / firstPrice
      ) * 100
    : 0;

  // ========================================
  // TREND APPEARANCE
  // ========================================

  const trendIcon =
    priceChange > 0
      ? TrendingUp
      : priceChange < 0
        ? TrendingDown
        : Minus;

  const TrendIcon = trendIcon;

  const trendColor =
    priceChange > 0
      ? '#15803d'
      : priceChange < 0
        ? '#dc2626'
        : '#64748b';

  const trendBackground =
    priceChange > 0
      ? '#edf9f0'
      : priceChange < 0
        ? '#fef2f2'
        : '#f1f5f9';

  const trendText = !hasTrend
    ? 'Insufficient historical data'
    : priceChange > 0
      ? 'Price increased'
      : priceChange < 0
        ? 'Price decreased'
        : 'Price remained stable';

  // ========================================
  // HISTORY TABLE PAGINATION
  // ========================================

  const historyRecords =
    [...records].reverse();

  const lastPage = Math.max(
    1,
    Math.ceil(
      historyRecords.length / PAGE_SIZE
    )
  );

  const currentPage = Math.min(
    page,
    lastPage
  );

  const start =
    (currentPage - 1) * PAGE_SIZE;

  const visibleRecords = historyRecords.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* ================================== */}
      {/* PAGE SPECIFIC STYLING              */}
      {/* ================================== */}

      <style>{`
        .ac-trend-banner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          background:
            linear-gradient(
              125deg,
              #0b3c28,
              #17683d
            );
          padding: clamp(22px, 4vw, 36px);
          color: #ffffff;
          border-radius: 18px;
        }

        .ac-trend-filters {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .ac-trend-chart {
          width: 100%;
          min-width: 0;
          height: 360px;
          margin-top: 24px;
        }

        .ac-trend-tooltip {
          background: #ffffff;
          border: 1px solid #e1e9e3;
          border-radius: 14px;
          padding: 16px;
          min-width: 190px;
          font-size: 13px;
          box-shadow:
            0 10px 30px rgba(0,0,0,0.10);
        }

        .ac-trend-switch {
          display: flex;
          gap: 6px;
          padding: 5px;
          background: #f1f5f2;
          border-radius: 12px;
        }

        .ac-trend-switch button {
          border: none;
          background: transparent;
          color: #64756a;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 13px;
          font-weight: 600;
          padding: 9px 15px;
          border-radius: 9px;
        }

        .ac-trend-switch button.active {
          background: #17683d;
          color: #ffffff;
        }

        .ac-trend-summary {
          border-radius: 15px;
          padding: 22px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 18px;
        }

        .ac-trend-percentage {
          font-size: 28px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ac-trend-information {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 18px;
          border-radius: 14px;
          background: #f1f8f3;
          color: #315c40;
          border: 1px solid #deebe1;
          font-size: 13px;
          line-height: 1.7;
        }

        @media (max-width: 1000px) {
          .ac-trend-filters {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .ac-trend-filters {
            grid-template-columns: 1fr;
          }

          .ac-trend-chart {
            height: 300px;
          }

          .ac-trend-percentage {
            font-size: 23px;
          }
        }
      `}</style>

      {/* ================================== */}
      {/* PAGE HEADER                        */}
      {/* ================================== */}

      <PageHeader
        title="Price Trends"
        description="Explore historical crop prices and understand market movements."
        icon={ChartNoAxesCombined}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={
              loading || !appliedFilters
            }
          >

            <RefreshCw
              size={16}
              className={
                loading ? 'ac-spin' : ''
              }
            />

            Refresh

          </button>
        }
      />

      {/* ================================== */}
      {/* PRICE TRENDS BANNER                */}
      {/* ================================== */}

      <section className="ac-trend-banner ac-page-section">

        <div>

          <div
            className="d-flex align-items-center gap-2 mb-2"
            style={{
              color: '#d5f58d',
            }}
          >

            <Activity size={19} />

            Market analytics

          </div>

          <h2 className="fw-bold mb-2">

            Understand crop price movements.

          </h2>

          <p
            className="mb-0"
            style={{
              color: '#d5ebdc',
            }}
          >

            Review historical prices and
            identify changes in agricultural
            markets over time.

          </p>

        </div>

        <ChartNoAxesCombined
          size={80}
          color="#d5f58d"
          strokeWidth={1.5}
          className="d-none d-md-block flex-shrink-0"
        />

      </section>

      {/* ================================== */}
      {/* SEARCH AND FILTERS                 */}
      {/* ================================== */}

      <section className="ac-card ac-page-section">

        <div className="ac-card-header">

          <div className="d-flex align-items-center gap-2">

            <SlidersHorizontal
              size={20}
              className="text-success"
            />

            <h3 className="mb-0">

              Analyze crop prices

            </h3>

          </div>

        </div>

        <div className="ac-card-body">

          <form onSubmit={handleSearch}>

            <div className="ac-trend-filters">

              {/* CROP NAME */}

              <div>

                <label
                  htmlFor="cropName"
                  className="form-label fw-semibold"
                >

                  Crop name

                  <span className="text-danger">
                    {' '}*
                  </span>

                </label>

                <div className="input-group">

                  <span className="input-group-text bg-white">

                    <Wheat size={18} />

                  </span>

                  <input
                    id="cropName"
                    name="cropName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Wheat"
                    value={filters.cropName}
                    onChange={handleChange}
                    minLength={2}
                    maxLength={150}
                    required
                  />

                </div>

              </div>

              {/* CITY */}

              <div>

                <label
                  htmlFor="city"
                  className="form-label fw-semibold"
                >

                  City

                </label>

                <div className="input-group">

                  <span className="input-group-text bg-white">

                    <MapPin size={18} />

                  </span>

                  <input
                    id="city"
                    name="city"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Islamabad"
                    value={filters.city}
                    onChange={handleChange}
                    maxLength={100}
                  />

                </div>

              </div>

              {/* MEASUREMENT UNIT */}

              <div>

                <label
                  htmlFor="unit"
                  className="form-label fw-semibold"
                >

                  Measurement unit

                </label>

                <input
                  id="unit"
                  name="unit"
                  type="text"
                  className="form-control"
                  placeholder="All units"
                  list="trend-units"
                  value={filters.unit}
                  onChange={handleChange}
                  maxLength={20}
                />

                <datalist id="trend-units">

                  {UNITS.map((unit) => (

                    <option
                      key={unit}
                      value={unit}
                    />

                  ))}

                </datalist>

              </div>

              {/* QUALITY GRADE */}

              <div>

                <label
                  htmlFor="qualityGrade"
                  className="form-label fw-semibold"
                >

                  Quality grade

                </label>

                <input
                  id="qualityGrade"
                  name="qualityGrade"
                  type="text"
                  className="form-control"
                  placeholder="All grades"
                  list="trend-grades"
                  value={filters.qualityGrade}
                  onChange={handleChange}
                  maxLength={10}
                />

                <datalist id="trend-grades">

                  {GRADES.map((grade) => (

                    <option
                      key={grade}
                      value={grade}
                    />

                  ))}

                </datalist>

              </div>

              {/* START DATE */}

              <div>

                <label
                  htmlFor="fromDate"
                  className="form-label fw-semibold"
                >

                  From date

                </label>

                <input
                  id="fromDate"
                  name="fromDate"
                  type="date"
                  className="form-control"
                  value={filters.fromDate}
                  onChange={handleChange}
                  max={
                    filters.toDate || undefined
                  }
                />

              </div>

              {/* END DATE */}

              <div>

                <label
                  htmlFor="toDate"
                  className="form-label fw-semibold"
                >

                  To date

                </label>

                <input
                  id="toDate"
                  name="toDate"
                  type="date"
                  className="form-control"
                  value={filters.toDate}
                  onChange={handleChange}
                  min={
                    filters.fromDate || undefined
                  }
                />

              </div>

            </div>

            {/* VALIDATION ERROR */}

            {filterError && (

              <div
                className="alert alert-danger mt-3"
                role="alert"
              >

                {filterError}

              </div>

            )}

            {/* ACTION BUTTONS */}

            <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={resetFilters}
              >

                Reset

              </button>

              <button
                type="submit"
                className="ac-btn ac-btn-primary"
                disabled={loading}
              >

                <Search size={17} />

                {loading
                  ? 'Analyzing...'
                  : 'Analyze prices'}

              </button>

            </div>

          </form>

        </div>

      </section>

      {/* ================================== */}
      {/* INITIAL PAGE STATE                 */}
      {/* ================================== */}

      {!appliedFilters ? (

        <section className="ac-card ac-card-body">

          <EmptyState
            icon={ChartNoAxesCombined}
            title="Explore historical prices"
            description="Enter a crop name above and select Analyze prices to generate a historical price chart."
          />

        </section>

      ) : loading ? (

        <section className="ac-card ac-card-body">

          <LoadingSpinner
            message="Analyzing historical prices..."
          />

        </section>

      ) : error ? (

        <section className="ac-card ac-card-body">

          <ErrorMessage
            message={error}
            onRetry={refresh}
          />

        </section>

      ) : !hasData ? (

        <section className="ac-card ac-card-body">

          <EmptyState
            icon={History}
            title="No historical prices found"
            description="Try a different crop name, city or date range. Historical records must first be added by an administrator."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />

        </section>

      ) : (

        <>

          {/* ============================== */}
          {/* MARKET GROUP SELECTION         */}
          {/* ============================== */}

          <section className="ac-card ac-card-body ac-page-section">

            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">

              <div>

                <h5 className="fw-bold mb-1">

                  {formatName(
                    appliedFilters.cropName
                  )}

                  {' '}price analysis

                </h5>

                <div className="ac-text-muted ac-text-small">

                  {lastUpdated && (
                    <>
                      Last checked at {lastUpdated}
                      {' '}PKT
                    </>
                  )}

                </div>

              </div>

              <div
                style={{
                  maxWidth: '100%',
                }}
              >

                <label
                  htmlFor="marketGroup"
                  className="form-label fw-semibold"
                >

                  Select market group

                </label>

                <select
                  id="marketGroup"
                  className="form-select"
                  value={selectedGroup}
                  onChange={(event) => {
                    setSelectedGroup(
                      event.target.value
                    );

                    setPage(1);
                  }}
                >

                  {groups.map((group) => (

                    <option
                      key={group.key}
                      value={group.key}
                    >

                      {group.label}

                    </option>

                  ))}

                </select>

              </div>

            </div>

          </section>

          {/* AMBIGUOUS PRICE GROUP WARNING */}

          {hasDuplicateDates && (

            <div
              className="alert alert-warning"
              role="alert"
            >

              Multiple price groups were
              returned for the same date.
              The chart is hidden to avoid
              combining unrelated records.
              Review the history table below.

            </div>

          )}

          {canAnalyze && (

            <>

              {/* ========================== */}
              {/* PRICE STATISTICS           */}
              {/* ========================== */}

              <div className="ac-grid ac-grid-4 ac-page-section">

                <StatCard
                  title="Latest average"
                  value={formatCurrency(
                    latestPrice
                  )}
                  description={formatDate(
                    records[records.length - 1]
                      .date
                  )}
                  icon={CircleDollarSign}
                  color="green"
                />

                <StatCard
                  title="Minimum price"
                  value={formatCurrency(
                    minimumPrice
                  )}
                  description="Lowest recorded price"
                  icon={TrendingDown}
                  color="blue"
                />

                <StatCard
                  title="Maximum price"
                  value={formatCurrency(
                    maximumPrice
                  )}
                  description="Highest recorded price"
                  icon={TrendingUp}
                  color="orange"
                />

                <StatCard
                  title="Period average"
                  value={formatCurrency(
                    averagePrice
                  )}
                  description={
                    `${totalObservations} price records`
                  }
                  icon={Activity}
                  color="purple"
                />

              </div>

              {/* ========================== */}
              {/* PRICE MOVEMENT SUMMARY     */}
              {/* ========================== */}

              <section
                className="ac-trend-summary ac-page-section"
                style={{
                  background: trendBackground,
                  color: trendColor,
                }}
              >

                <div>

                  <h5 className="fw-bold mb-2">

                    {trendText}

                  </h5>

                  {hasTrend ? (

                    <div>

                      From {formatCurrency(
                        firstPrice
                      )}

                      {' '}to{' '}

                      {formatCurrency(
                        latestPrice
                      )}

                      <div
                        className="mt-1"
                        style={{
                          fontSize: '13px',
                        }}
                      >

                        {formatDate(
                          records[0].date
                        )}

                        {' — '}

                        {formatDate(
                          records[
                            records.length - 1
                          ].date
                        )}

                      </div>

                    </div>

                  ) : (

                    <div>

                      At least two different
                      price dates are required
                      to calculate a trend.

                    </div>

                  )}

                </div>

                <div className="ac-trend-percentage">

                  <TrendIcon size={30} />

                  {hasTrend
                    ? `${priceChange > 0 ? '+' : ''}${priceChange.toFixed(2)}%`
                    : '—'}

                </div>

              </section>

              {/* ========================== */}
              {/* INTERACTIVE PRICE CHART    */}
              {/* ========================== */}

              <section className="ac-card ac-page-section">

                <div className="ac-card-header">

                  <div>

                    <h3 className="mb-1">

                      Historical price chart

                    </h3>

                    <div className="ac-text-muted ac-text-small">

                      Prices in PKR per{' '}
                      {records[0].unit}

                    </div>

                  </div>

                  <div className="ac-trend-switch">

                    <button
                      type="button"
                      className={
                        chartType === 'line'
                          ? 'active'
                          : ''
                      }
                      aria-pressed={
                        chartType === 'line'
                      }
                      onClick={() =>
                        setChartType('line')
                      }
                    >

                      <ChartNoAxesCombined
                        size={17}
                      />

                      Line

                    </button>

                    <button
                      type="button"
                      className={
                        chartType === 'bar'
                          ? 'active'
                          : ''
                      }
                      aria-pressed={
                        chartType === 'bar'
                      }
                      onClick={() =>
                        setChartType('bar')
                      }
                    >

                      <ChartColumn size={17} />

                      Bar

                    </button>

                  </div>

                </div>

                <div className="ac-card-body">

                  <div className="ac-trend-chart">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      {chartType === 'line' ? (

                        <LineChart
                          data={records}
                          margin={{
                            top: 15,
                            right: 20,
                            left: 5,
                            bottom: 10,
                          }}
                        >

                          <CartesianGrid
                            strokeDasharray="4 4"
                            stroke="#e4ebe5"
                            vertical={false}
                          />

                          <XAxis
                            dataKey="date"
                            tickFormatter={shortDate}
                            tick={{
                              fontSize: 11,
                              fill: '#64748b',
                            }}
                            tickLine={false}
                            axisLine={false}
                            minTickGap={32}
                          />

                          <YAxis
                            width={70}
                            tick={{
                              fontSize: 11,
                              fill: '#64748b',
                            }}
                            tickLine={false}
                            axisLine={false}
                            domain={['auto', 'auto']}
                          />

                          <Tooltip
                            content={<PriceTooltip />}
                          />

                          <Legend
                            wrapperStyle={{
                              fontSize: '12px',
                              paddingTop: '15px',
                            }}
                          />

                          <Line
                            type="linear"
                            dataKey="minimumPrice"
                            name="Minimum price"
                            stroke="#16a34a"
                            strokeWidth={2}
                            dot={{
                              r: 3,
                            }}
                            activeDot={{
                              r: 5,
                            }}
                          />

                          <Line
                            type="linear"
                            dataKey="averagePrice"
                            name="Average price"
                            stroke="#2563eb"
                            strokeWidth={3}
                            dot={{
                              r: 4,
                            }}
                            activeDot={{
                              r: 6,
                            }}
                          />

                          <Line
                            type="linear"
                            dataKey="maximumPrice"
                            name="Maximum price"
                            stroke="#ea580c"
                            strokeWidth={2}
                            dot={{
                              r: 3,
                            }}
                            activeDot={{
                              r: 5,
                            }}
                          />

                        </LineChart>

                      ) : (

                        <BarChart
                          data={records}
                          margin={{
                            top: 15,
                            right: 20,
                            left: 5,
                            bottom: 10,
                          }}
                        >

                          <CartesianGrid
                            strokeDasharray="4 4"
                            stroke="#e4ebe5"
                            vertical={false}
                          />

                          <XAxis
                            dataKey="date"
                            tickFormatter={shortDate}
                            tick={{
                              fontSize: 11,
                              fill: '#64748b',
                            }}
                            tickLine={false}
                            axisLine={false}
                            minTickGap={32}
                          />

                          <YAxis
                            width={70}
                            tick={{
                              fontSize: 11,
                              fill: '#64748b',
                            }}
                            tickLine={false}
                            axisLine={false}
                          />

                          <Tooltip
                            content={<PriceTooltip />}
                          />

                          <Legend
                            wrapperStyle={{
                              fontSize: '12px',
                              paddingTop: '15px',
                            }}
                          />

                          <Bar
                            dataKey="minimumPrice"
                            name="Minimum price"
                            fill="#16a34a"
                            radius={[5, 5, 0, 0]}
                            maxBarSize={40}
                          />

                          <Bar
                            dataKey="averagePrice"
                            name="Average price"
                            fill="#2563eb"
                            radius={[5, 5, 0, 0]}
                            maxBarSize={40}
                          />

                          <Bar
                            dataKey="maximumPrice"
                            name="Maximum price"
                            fill="#ea580c"
                            radius={[5, 5, 0, 0]}
                            maxBarSize={40}
                          />

                        </BarChart>

                      )}

                    </ResponsiveContainer>

                  </div>

                  <div className="ac-text-muted ac-text-small text-center mt-3">

                    Hover over the chart to
                    view historical prices.
                    Only recorded dates are shown.

                  </div>

                </div>

              </section>

            </>

          )}

          {/* ============================== */}
          {/* HISTORICAL PRICE TABLE         */}
          {/* ============================== */}

          <section className="ac-card ac-page-section">

            <div className="ac-card-header">

              <div className="d-flex align-items-center gap-2">

                <History
                  size={20}
                  className="text-success"
                />

                <h3 className="mb-0">

                  Price history

                </h3>

              </div>

              <span className="ac-text-muted ac-text-small">

                {records.length} daily records

              </span>

            </div>

            <div className="ac-card-body">

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>

                      <th scope="col">
                        Date
                      </th>

                      <th scope="col">
                        Crop
                      </th>

                      <th scope="col">
                        City
                      </th>

                      <th scope="col">
                        Unit
                      </th>

                      <th scope="col">
                        Grade
                      </th>

                      <th scope="col">
                        Minimum
                      </th>

                      <th scope="col">
                        Average
                      </th>

                      <th scope="col">
                        Maximum
                      </th>

                      <th scope="col">
                        Records
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {visibleRecords.map(
                      (item, index) => (

                        <tr
                          key={
                            `${item.date}-` +
                            `${start + index}`
                          }
                        >

                          <td>

                            <div className="d-flex align-items-center gap-2">

                              <CalendarDays
                                size={16}
                                className="text-secondary"
                              />

                              {formatDate(
                                item.date
                              )}

                            </div>

                          </td>

                          <td>

                            <strong>

                              {formatName(
                                item.cropName
                              )}

                            </strong>

                          </td>

                          <td>

                            {formatName(
                              item.city
                            )}

                          </td>

                          <td>
                            {item.unit}
                          </td>

                          <td>

                            <span
                              style={{
                                background: '#edf8f0',
                                color: '#17683d',
                                padding: '5px 10px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                              }}
                            >

                              Grade {item.qualityGrade}

                            </span>

                          </td>

                          <td>

                            <span className="text-success fw-semibold">

                              {formatCurrency(
                                item.minimumPrice
                              )}

                            </span>

                          </td>

                          <td>

                            <span className="text-primary fw-semibold">

                              {formatCurrency(
                                item.averagePrice
                              )}

                            </span>

                          </td>

                          <td>

                            <span
                              className="fw-semibold"
                              style={{
                                color: '#ea580c',
                              }}
                            >

                              {formatCurrency(
                                item.maximumPrice
                              )}

                            </span>

                          </td>

                          <td>

                            {item.totalRecords}

                          </td>

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

              {/* PAGINATION */}

              <Pagination
                currentPage={currentPage}
                totalItems={historyRecords.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />

            </div>

          </section>

        </>

      )}

      {/* ================================== */}
      {/* INFORMATION SECTION                */}
      {/* ================================== */}

      <section className="ac-trend-information">

        <Info
          size={20}
          className="flex-shrink-0 mt-1"
        />

        <div>

          <strong>
            Understanding price trends
          </strong>

          <p className="mb-1 mt-1">

            The percentage change compares
            the first and latest daily average
            prices in your selected period.

          </p>

          <p className="mb-0">

            Historical prices help you understand
            previous market movements. Future
            prices may vary according to demand,
            supply and market conditions.

          </p>

        </div>

      </section>

    </div>
  );
}