import {
  useEffect,
  useState,
} from 'react';

import {
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Search,
  MapPin,
  Wheat,
  Store,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  CircleDollarSign,
  SlidersHorizontal,
  Info,
  Scale,
  Database,
  Leaf,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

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
// FORMAT CROP NAME
// ==========================================

function formatName(value) {
  return String(value || '')
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// QUALITY GRADE BADGE
// ==========================================

function QualityBadge({ grade }) {
  const colors = {
    A: {
      background: '#dcfce7',
      color: '#166534',
    },

    B: {
      background: '#dbeafe',
      color: '#1d4ed8',
    },

    C: {
      background: '#fef3c7',
      color: '#92400e',
    },
  };

  const selected = colors[grade] || {
    background: '#f1f5f9',
    color: '#475569',
  };

  return (
    <span
      style={{
        ...selected,
        display: 'inline-flex',
        alignItems: 'center',
        padding: '5px 11px',
        borderRadius: '20px',
        fontSize: '12px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      Grade {grade || '—'}
    </span>
  );
}

// ==========================================
// MAIN MARKET PRICES COMPONENT
// ==========================================

export default function MarketPrices() {

  const { user } = useAuth();

  const isFarmer =
    user?.role === ROLES.FARMER;

  // ========================================
  // DATA STATES
  // ========================================

  const [prices, setPrices] =
    useState([]);

  const [statistics, setStatistics] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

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
    useState(INITIAL_FILTERS);

  const [filterError, setFilterError] =
    useState('');

  const [showFilters, setShowFilters] =
    useState(false);

  // ========================================
  // INTERFACE STATES
  // ========================================

  const [activeTab, setActiveTab] =
    useState('records');

  const [page, setPage] =
    useState(1);

  // ========================================
  // FETCH MARKET PRICES AND STATISTICS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadMarketPrices() {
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

        const [
          pricesResponse,
          statisticsResponse,
        ] = await Promise.all([

          api.get('/market-prices', {
            params,
            signal,
          }),

          api.get('/market-prices/statistics', {
            params,
            signal,
          }),

        ]);

        if (
          !Array.isArray(pricesResponse.data) ||
          !Array.isArray(statisticsResponse.data)
        ) {
          throw new Error(
            'Unexpected market price response.'
          );
        }

        if (!signal.aborted) {
          setPrices(pricesResponse.data);

          setStatistics(statisticsResponse.data);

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

    loadMarketPrices();

    return () => {
      controller.abort();
    };
  }, [appliedFilters, revision]);

  // ========================================
  // REFRESH DATA
  // ========================================

  function refresh() {
    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // HANDLE FILTER INPUT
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
  // APPLY FILTERS
  // ========================================

  function applyFilters(event) {
    event.preventDefault();

    const cropName = filters.cropName.trim();

    const city = filters.city.trim();

    if (
      cropName &&
      cropName.length < 2
    ) {
      setFilterError(
        'Crop name must contain at least 2 characters.'
      );

      return;
    }

    if (
      city &&
      city.length < 2
    ) {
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
      unit: filters.unit.trim().toUpperCase(),
      qualityGrade:
        filters.qualityGrade.trim().toUpperCase(),
    });
  }

  // ========================================
  // RESET FILTERS
  // ========================================

  function resetFilters() {
    setFilters(INITIAL_FILTERS);

    setAppliedFilters(INITIAL_FILTERS);

    setFilterError('');

    setPage(1);
  }

  // ========================================
  // CHANGE TAB
  // ========================================

  function changeTab(tab) {
    setActiveTab(tab);

    setPage(1);
  }

  // ========================================
  // MARKET OVERVIEW
  // ========================================

  const totalRecords = statistics.reduce(
    (total, item) =>
      total + Number(item.totalRecords || 0),
    0
  );

  const uniqueCrops = new Set(
    statistics.map((item) =>
      String(item.cropName || '')
        .trim()
        .toLowerCase()
    )
  ).size;

  const uniqueCities = new Set(
    prices.map((item) =>
      String(item.city || '')
        .trim()
        .toLowerCase()
    )
  ).size;

  const uniqueMarkets = new Set(
    prices.map((item) =>
      `${item.city}|${item.marketName}`
        .toLowerCase()
    )
  ).size;

  // ========================================
  // CHECK ACTIVE FILTERS
  // ========================================

  const hasFilters = Object.values(
    appliedFilters
  ).some((value) =>
    String(value).trim() !== ''
  );

  // ========================================
  // PAGINATION
  // ========================================

  const records =
    activeTab === 'records'
      ? prices
      : statistics;

  const lastPage = Math.max(
    1,
    Math.ceil(records.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    lastPage
  );

  const start =
    (currentPage - 1) * PAGE_SIZE;

  const visibleRecords = records.slice(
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
        .ac-price-banner {
          background:
            linear-gradient(
              125deg,
              #0b3c28,
              #17683d
            );
          color: #ffffff;
          padding: clamp(22px, 4vw, 34px);
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
        }

        .ac-price-filter-grid {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 16px;
        }

        .ac-price-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          padding: 6px;
          background: #f1f5f2;
          border-radius: 12px;
        }

        .ac-price-tab {
          background: transparent;
          color: #607268;
          border: none;
          padding: 11px 18px;
          border-radius: 9px;
          font-weight: 600;
          font-size: 13px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition:
            background 0.2s ease,
            color 0.2s ease;
        }

        .ac-price-tab:hover {
          background: #e2eee5;
          color: #17683d;
        }

        .ac-price-tab.active {
          background: #17683d;
          color: #ffffff;
        }

        .ac-price-value {
          font-size: 15px;
          font-weight: 700;
          color: #17683d;
          white-space: nowrap;
        }

        .ac-price-source {
          min-width: 140px;
          max-width: 230px;
          white-space: normal;
          overflow-wrap: anywhere;
          font-size: 12px;
          color: #65766c;
        }

        .ac-price-crop-icon {
          width: 40px;
          height: 40px;
          min-width: 40px;
          background: #edf7ef;
          color: #17683d;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
        }

        .ac-price-stat-value {
          display: flex;
          align-items: center;
          gap: 7px;
          white-space: nowrap;
          font-weight: 600;
        }

        .ac-price-information {
          background: #f1f8f3;
          border: 1px solid #deebe1;
          border-radius: 14px;
          padding: 17px;
          color: #315c40;
          font-size: 13px;
          line-height: 1.7;
        }

        @media (max-width: 1100px) {
          .ac-price-filter-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .ac-price-filter-grid {
            grid-template-columns: 1fr;
          }

          .ac-price-tab {
            flex: 1;
            justify-content: center;
            padding: 10px;
          }
        }
      `}</style>

      {/* ================================== */}
      {/* PAGE HEADER                        */}
      {/* ================================== */}

      <PageHeader
        title="Market Prices"
        description={
          isFarmer
            ? 'Review agricultural market prices before setting your crop prices.'
            : 'Explore agricultural prices and make informed purchasing decisions.'
        }
        icon={TrendingUp}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={loading}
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
      {/* MARKET PRICE BANNER                */}
      {/* ================================== */}

      <section className="ac-price-banner ac-page-section">

        <div>

          <div
            className="d-flex align-items-center gap-2 mb-2"
            style={{
              color: '#d5f58d',
            }}
          >

            <Leaf size={19} />

            Agricultural market information

          </div>

          <h2 className="fw-bold mb-2">
            Know the market before you trade.
          </h2>

          <p
            className="mb-0"
            style={{
              color: '#d5ebdc',
            }}
          >

            Explore recorded crop prices,
            market locations and agricultural
            price statistics across Pakistan.

          </p>

          {lastUpdated && !error && (

            <div
              className="mt-3"
              style={{
                fontSize: '12px',
                color: '#c4e5ce',
              }}
            >

              Last checked at {lastUpdated} PKT

            </div>

          )}

        </div>

        <ChartColumn
          size={78}
          color="#d5f58d"
          strokeWidth={1.5}
          className="d-none d-md-block flex-shrink-0"
        />

      </section>

      {/* ================================== */}
      {/* MARKET OVERVIEW CARDS              */}
      {/* ================================== */}

      {!error && (

        <div className="ac-grid ac-grid-4 ac-page-section">

          <StatCard
            title="Price records"
            value={totalRecords}
            description="All matching records"
            icon={Database}
            color="green"
            loading={loading}
          />

          <StatCard
            title="Different crops"
            value={uniqueCrops}
            description="Matching crop names"
            icon={Wheat}
            color="orange"
            loading={loading}
          />

          <StatCard
            title="Cities"
            value={uniqueCities}
            description="In recent price records"
            icon={MapPin}
            color="blue"
            loading={loading}
          />

          <StatCard
            title="Markets"
            value={uniqueMarkets}
            description="In recent price records"
            icon={Store}
            color="purple"
            loading={loading}
          />

        </div>

      )}

      {/* ================================== */}
      {/* SEARCH AND FILTER SECTION          */}
      {/* ================================== */}

      <section className="ac-card ac-page-section">

        <div className="ac-card-header">

          <div className="d-flex align-items-center gap-2">

            <SlidersHorizontal
              size={19}
              className="text-success"
            />

            <h3 className="mb-0">
              Search market prices
            </h3>

          </div>

          <button
            type="button"
            className="ac-btn ac-btn-light ac-btn-sm"
            onClick={() =>
              setShowFilters(
                (previous) => !previous
              )
            }
            aria-expanded={showFilters}
          >

            {showFilters
              ? 'Hide filters'
              : 'More filters'}

          </button>

        </div>

        <div className="ac-card-body">

          <form onSubmit={applyFilters}>

            <div className="ac-grid ac-grid-2">

              {/* CROP NAME */}

              <div>

                <label
                  htmlFor="cropName"
                  className="form-label fw-semibold"
                >

                  Crop name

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
                    maxLength={150}
                    list="market-crop-options"
                  />

                  <datalist id="market-crop-options">

                    {[...new Set(
                      statistics.map(
                        (item) => item.cropName
                      )
                    )].map((name) => (

                      <option
                        key={name}
                        value={formatName(name)}
                      />

                    ))}

                  </datalist>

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
                    list="market-city-options"
                  />

                  <datalist id="market-city-options">

                    {[...new Set(
                      prices.map(
                        (item) => item.city
                      )
                    )].map((city) => (

                      <option
                        key={city}
                        value={city}
                      />

                    ))}

                  </datalist>

                </div>

              </div>

            </div>

            <div className="form-text mt-2">

              Enter the complete crop name or
              city name. Capitalization does not
              affect the search.

            </div>

            {/* ADVANCED FILTERS */}

            {showFilters && (

              <div className="ac-price-filter-grid mt-4">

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
                    value={filters.unit}
                    onChange={handleChange}
                    list="market-unit-options"
                    maxLength={20}
                  />

                  <datalist id="market-unit-options">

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
                    value={filters.qualityGrade}
                    onChange={handleChange}
                    list="market-grade-options"
                    maxLength={10}
                  />

                  <datalist id="market-grade-options">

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
                    max={filters.toDate || undefined}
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
                    min={filters.fromDate || undefined}
                  />

                </div>

              </div>

            )}

            {/* FILTER VALIDATION ERROR */}

            {filterError && (

              <div
                className="alert alert-danger mt-3"
                role="alert"
              >

                {filterError}

              </div>

            )}

            {/* FILTER BUTTONS */}

            <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={resetFilters}
              >

                Reset filters

              </button>

              <button
                type="submit"
                className="ac-btn ac-btn-primary"
                disabled={loading}
              >

                <Search size={17} />

                Search prices

              </button>

            </div>

          </form>

        </div>

      </section>

      {/* ================================== */}
      {/* PRICE RECORDS AND STATISTICS       */}
      {/* ================================== */}

      <section className="ac-card ac-page-section">

        <div className="ac-card-header">

          <div className="ac-price-tabs">

            <button
              type="button"
              className={
                'ac-price-tab ' +
                (
                  activeTab === 'records'
                    ? 'active'
                    : ''
                )
              }
              aria-pressed={
                activeTab === 'records'
              }
              onClick={() =>
                changeTab('records')
              }
            >

              <ClipboardList size={17} />

              Price records

            </button>

            <button
              type="button"
              className={
                'ac-price-tab ' +
                (
                  activeTab === 'statistics'
                    ? 'active'
                    : ''
                )
              }
              aria-pressed={
                activeTab === 'statistics'
              }
              onClick={() =>
                changeTab('statistics')
              }
            >

              <ChartColumn size={17} />

              Price statistics

            </button>

          </div>

          {!loading && !error && (

            <span className="ac-text-muted ac-text-small">

              {activeTab === 'records'
                ? `Showing latest ${prices.length} records`
                : `${statistics.length} price groups`}

            </span>

          )}

        </div>

        <div className="ac-card-body">

          {/* LOADING STATE */}

          {loading ? (

            <LoadingSpinner
              message="Loading market prices..."
            />

          ) : error ? (

            // ERROR STATE

            <ErrorMessage
              message={error}
              onRetry={refresh}
            />

          ) : !records.length ? (

            // EMPTY STATE

            <EmptyState
              icon={TrendingUp}
              title={
                hasFilters
                  ? 'No matching prices'
                  : 'No market prices available'
              }
              description={
                hasFilters
                  ? 'Try another crop, city or date range.'
                  : 'Market prices will appear when the administrator adds price records.'
              }
              actionLabel={
                hasFilters
                  ? 'Clear filters'
                  : 'Refresh'
              }
              onAction={
                hasFilters
                  ? resetFilters
                  : refresh
              }
            />

          ) : (

            <>

              {/* ========================== */}
              {/* MARKET PRICE RECORDS       */}
              {/* ========================== */}

              {activeTab === 'records' ? (

                <div className="ac-table-wrapper">

                  <table className="ac-table">

                    <thead>

                      <tr>

                        <th scope="col">
                          Crop
                        </th>

                        <th scope="col">
                          Market
                        </th>

                        <th scope="col">
                          Grade
                        </th>

                        <th scope="col">
                          Price
                        </th>

                        <th scope="col">
                          Date
                        </th>

                        <th scope="col">
                          Source
                        </th>

                      </tr>

                    </thead>

                    <tbody>

                      {visibleRecords.map(
                        (item) => (

                          <tr key={item.id}>

                            {/* CROP NAME */}

                            <td>

                              <div className="d-flex align-items-center gap-2">

                                <div className="ac-price-crop-icon">

                                  <Wheat size={20} />

                                </div>

                                <div>

                                  <div className="ac-table-primary-text">

                                    {item.cropName}

                                  </div>

                                  <div className="ac-table-secondary-text">

                                    Per {item.unit}

                                  </div>

                                </div>

                              </div>

                            </td>

                            {/* MARKET AND CITY */}

                            <td>

                              <div className="ac-table-primary-text">

                                {item.marketName}

                              </div>

                              <div className="ac-table-secondary-text d-flex align-items-center gap-1">

                                <MapPin size={13} />

                                {item.city}

                              </div>

                            </td>

                            {/* QUALITY */}

                            <td>

                              <QualityBadge
                                grade={item.qualityGrade}
                              />

                            </td>

                            {/* PRICE */}

                            <td>

                              <div className="ac-price-value">

                                {formatCurrency(
                                  item.price
                                )}

                              </div>

                              <div className="ac-table-secondary-text">

                                / {item.unit}

                              </div>

                            </td>

                            {/* RECORD DATE */}

                            <td>

                              <div className="d-flex align-items-center gap-2">

                                <CalendarDays
                                  size={16}
                                  className="text-secondary"
                                />

                                {formatDate(
                                  item.priceDate
                                )}

                              </div>

                            </td>

                            {/* INFORMATION SOURCE */}

                            <td>

                              <div className="ac-price-source">

                                {item.source || '—'}

                              </div>

                            </td>

                          </tr>

                        )
                      )}

                    </tbody>

                  </table>

                </div>

              ) : (

                <>

                  {/* ======================== */}
                  {/* PRICE STATISTICS         */}
                  {/* ======================== */}

                  <div className="ac-price-information d-flex align-items-start gap-2 mb-4">

                    <Info
                      size={19}
                      className="flex-shrink-0 mt-1"
                    />

                    <div>

                      Statistics are calculated
                      separately for each crop,
                      category, measurement unit
                      and quality grade across all
                      matching price records.

                    </div>

                  </div>

                  <div className="ac-table-wrapper">

                    <table className="ac-table">

                      <thead>

                        <tr>

                          <th scope="col">
                            Crop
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
                                `${item.cropName}-` +
                                `${item.unit}-` +
                                `${item.qualityGrade}-` +
                                `${start + index}`
                              }
                            >

                              {/* CROP NAME */}

                              <td>

                                <div className="d-flex align-items-center gap-2">

                                  <div className="ac-price-crop-icon">

                                    <Wheat size={19} />

                                  </div>

                                  <strong>

                                    {formatName(
                                      item.cropName
                                    )}

                                  </strong>

                                </div>

                              </td>

                              {/* MEASUREMENT UNIT */}

                              <td>

                                <div className="d-flex align-items-center gap-1">

                                  <Scale
                                    size={15}
                                    className="text-secondary"
                                  />

                                  {item.unit}

                                </div>

                              </td>

                              {/* GRADE */}

                              <td>

                                <QualityBadge
                                  grade={
                                    item.qualityGrade
                                  }
                                />

                              </td>

                              {/* MINIMUM PRICE */}

                              <td>

                                <div className="ac-price-stat-value text-success">

                                  <TrendingDown
                                    size={16}
                                  />

                                  {formatCurrency(
                                    item.minimumPrice
                                  )}

                                </div>

                              </td>

                              {/* AVERAGE PRICE */}

                              <td>

                                <div className="ac-price-stat-value text-primary">

                                  <CircleDollarSign
                                    size={16}
                                  />

                                  {formatCurrency(
                                    item.averagePrice
                                  )}

                                </div>

                              </td>

                              {/* MAXIMUM PRICE */}

                              <td>

                                <div className="ac-price-stat-value text-danger">

                                  <TrendingUp
                                    size={16}
                                  />

                                  {formatCurrency(
                                    item.maximumPrice
                                  )}

                                </div>

                              </td>

                              {/* TOTAL RECORDS */}

                              <td>

                                <strong>

                                  {item.totalRecords}

                                </strong>

                              </td>

                            </tr>

                          )
                        )}

                      </tbody>

                    </table>

                  </div>

                </>

              )}

              {/* ========================== */}
              {/* PAGINATION                 */}
              {/* ========================== */}

              <Pagination
                currentPage={currentPage}
                totalItems={records.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />

            </>

          )}

        </div>

      </section>

      {/* ================================== */}
      {/* INFORMATION SECTION                */}
      {/* ================================== */}

      <section className="ac-price-information">

        <div className="d-flex align-items-start gap-2">

          <Info
            size={20}
            className="flex-shrink-0 mt-1"
          />

          <div>

            <strong>
              Understanding market prices
            </strong>

            <p className="mb-1 mt-1">

              Market prices are reference values
              recorded by administrators using
              the listed information sources.
              Individual farmers may offer
              different selling prices.

            </p>

            <p className="mb-0">

              Compare crops using the same
              measurement unit and quality
              grade for a meaningful comparison.

            </p>

          </div>

        </div>

      </section>

    </div>
  );
}