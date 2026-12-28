import {
  useEffect,
  useState,
} from 'react';

import {
  TrendingUp,
  Plus,
  RefreshCw,
  Search,
  Save,
  X,
  ChartColumn,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  Pagination,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const UNITS = [
  'KG',
  'GRAM',
  'TON',
  'MAUND',
];

const GRADES = ['A', 'B', 'C'];

const currency = new Intl.NumberFormat(
  'en-PK',
  {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }
);

// ==========================================
// CURRENT DATE IN PAKISTAN
// ==========================================

function getToday() {
  const parts = new Intl.DateTimeFormat(
    'en-CA',
    {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }
  ).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// ==========================================
// EMPTY MARKET PRICE FORM
// ==========================================

function createEmptyForm() {
  return {
    categoryId: '',
    cropName: '',
    marketName: '',
    city: '',
    unit: 'KG',
    qualityGrade: 'A',
    price: '',
    priceDate: getToday(),
    source: '',
  };
}

// ==========================================
// FILTER CONFIGURATION
// ==========================================

const EMPTY_FILTERS = {
  cropName: '',
  city: '',
  unit: '',
  qualityGrade: '',
  fromDate: '',
  toDate: '',
};

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function MarketPrices() {

  // DATA STATES

  const [prices, setPrices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statistics, setStatistics] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);

  // FORM STATES

  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState(
    createEmptyForm
  );

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // FILTER STATES

  const [filters, setFilters] = useState(
    EMPTY_FILTERS
  );

  const [query, setQuery] = useState({});
  const [filterError, setFilterError] = useState('');
  const [page, setPage] = useState(1);

  // ========================================
  // FETCH MARKET DATA
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadData() {
      setLoading(true);
      setError('');

      try {
        const [
          priceResponse,
          categoryResponse,
          statisticsResponse,
        ] = await Promise.all([

          api.get('/market-prices', {
            params: query,
            signal,
          }),

          api.get('/crop-categories', {
            signal,
          }),

          api.get('/market-prices/statistics', {
            params: query,
            signal,
          }),

        ]);

        if (
          !Array.isArray(priceResponse.data) ||
          !Array.isArray(categoryResponse.data) ||
          !Array.isArray(statisticsResponse.data)
        ) {
          throw new Error(
            'Unexpected market price response.'
          );
        }

        if (!signal.aborted) {
          setPrices(priceResponse.data);

          setCategories(categoryResponse.data);

          setStatistics(statisticsResponse.data);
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

    loadData();

    return () => controller.abort();

  }, [query, revision]);

  // ========================================
  // REFRESH DATA
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // ACTIVE CATEGORIES
  // ========================================

  const activeCategories = categories.filter(
    (category) => category.active
  );

  const categoryMap = new Map(
    categories.map((category) => [
      category.id,
      category.name,
    ])
  );

  const totalRecords = statistics.reduce(
    (total, item) =>
      total + Number(item.totalRecords),
    0
  );

  // ========================================
  // FORM INPUT HANDLING
  // ========================================

  function handleInput(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError('');
  }

  function openForm() {
    setForm(createEmptyForm());
    setFormError('');
    setSuccess('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setFormError('');
    setForm(createEmptyForm());
  }

  // ========================================
  // SAVE MARKET PRICE
  // ========================================

  async function savePrice(event) {
    event.preventDefault();

    if (saving) return;

    const payload = {
      categoryId: form.categoryId,
      cropName: form.cropName.trim(),
      marketName: form.marketName.trim(),
      city: form.city.trim(),
      unit: form.unit,
      qualityGrade: form.qualityGrade,
      price: form.price.trim(),
      priceDate: form.priceDate,
      source: form.source.trim(),
    };

    if (
      payload.cropName.length < 2 ||
      payload.marketName.length < 2 ||
      payload.city.length < 2
    ) {
      setFormError(
        'Crop, market and city names require at least 2 characters.'
      );
      return;
    }

    if (payload.source.length < 3) {
      setFormError(
        'Enter a valid price source.'
      );
      return;
    }

    if (
      !/^(?!0+(?:\.0+)?$)\d{1,10}(?:\.\d{1,2})?$/.test(
        payload.price
      )
    ) {
      setFormError(
        'Enter a positive price with up to two decimal places.'
      );
      return;
    }

    if (payload.priceDate > getToday()) {
      setFormError(
        'Market price date cannot be in the future.'
      );
      return;
    }

    setSaving(true);
    setFormError('');
    setSuccess('');

    try {
      const { data } = await api.post(
        '/market-prices',
        payload
      );

      if (!data?.id) {
        throw new Error(
          'Price record could not be confirmed.'
        );
      }

      setSuccess(
        'Market price recorded successfully.'
      );

      closeForm();

      setFilters(EMPTY_FILTERS);
      setFilterError('');
      setPage(1);
      setQuery({});

    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // FILTER HANDLING
  // ========================================

  function handleFilter(event) {
    const { name, value } = event.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFilterError('');
  }

  function applyFilters(event) {
    event.preventDefault();

    if (
      filters.fromDate &&
      filters.toDate &&
      filters.fromDate > filters.toDate
    ) {
      setFilterError(
        'Start date cannot be after end date.'
      );
      return;
    }

    const params = {};

    for (const [key, value] of Object.entries(filters)) {
      if (value.trim()) {
        params[key] = value.trim();
      }
    }

    if (
      (params.cropName && params.cropName.length < 2) ||
      (params.city && params.city.length < 2)
    ) {
      setFilterError(
        'Crop and city names require at least 2 characters.'
      );
      return;
    }

    setFilterError('');
    setPage(1);
    setQuery(params);
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
    setFilterError('');
    setPage(1);
    setQuery({});
  }

  // ========================================
  // PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(prices.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, lastPage);

  const start = (currentPage - 1) * PAGE_SIZE;

  const visible = prices.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE HEADER */}

      <PageHeader
        title="Market prices"
        description="Record and monitor agricultural prices across different markets in Pakistan."
        icon={TrendingUp}
        actions={
          <div className="d-flex gap-2 flex-wrap">

            <button
              type="button"
              className="ac-btn ac-btn-secondary"
              onClick={refresh}
              disabled={loading || saving}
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
              onClick={openForm}
              disabled={
                loading ||
                saving ||
                showForm ||
                !!error ||
                !activeCategories.length
              }
            >
              <Plus size={17} />
              Add price
            </button>

          </div>
        }
      />

      {/* CATEGORY WARNING */}

      {!loading && !error && !activeCategories.length && (
        <div className="alert alert-warning">
          Create or activate a crop category before
          recording market prices.
        </div>
      )}

      {/* ADD MARKET PRICE FORM */}

      {showForm && (
        <section className="ac-card">

          <div className="ac-card-header">

            <h3>Record market price</h3>

            <button
              type="button"
              className="ac-btn ac-btn-light ac-btn-sm"
              onClick={closeForm}
              disabled={saving}
              aria-label="Close form"
            >
              <X size={18} />
            </button>

          </div>

          <form
            className="ac-card-body"
            onSubmit={savePrice}
          >

            {formError && (
              <div
                className="alert alert-danger"
                role="alert"
              >
                {formError}
              </div>
            )}

            <fieldset disabled={saving}>

              <div className="row g-3">

                {/* CATEGORY */}

                <div className="col-md-6">

                  <label
                    htmlFor="categoryId"
                    className="form-label fw-semibold"
                  >
                    Crop category
                  </label>

                  <select
                    id="categoryId"
                    className="form-select"
                    name="categoryId"
                    value={form.categoryId}
                    onChange={handleInput}
                    required
                  >
                    <option value="">
                      Select category
                    </option>

                    {activeCategories.map((category) => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>

                </div>

                {/* CROP NAME */}

                <div className="col-md-6">

                  <label
                    htmlFor="cropName"
                    className="form-label fw-semibold"
                  >
                    Crop name
                  </label>

                  <input
                    id="cropName"
                    className="form-control"
                    name="cropName"
                    value={form.cropName}
                    onChange={handleInput}
                    placeholder="Wheat"
                    minLength={2}
                    maxLength={150}
                    required
                  />

                </div>

                {/* MARKET NAME */}

                <div className="col-md-6">

                  <label
                    htmlFor="marketName"
                    className="form-label fw-semibold"
                  >
                    Market name
                  </label>

                  <input
                    id="marketName"
                    className="form-control"
                    name="marketName"
                    value={form.marketName}
                    onChange={handleInput}
                    placeholder="Sabzi Mandi"
                    minLength={2}
                    maxLength={150}
                    required
                  />

                </div>

                {/* CITY */}

                <div className="col-md-6">

                  <label
                    htmlFor="city"
                    className="form-label fw-semibold"
                  >
                    City
                  </label>

                  <input
                    id="city"
                    className="form-control"
                    name="city"
                    value={form.city}
                    onChange={handleInput}
                    placeholder="Islamabad"
                    minLength={2}
                    maxLength={100}
                    required
                  />

                </div>

                {/* MEASUREMENT UNIT */}

                <div className="col-md-4">

                  <label
                    htmlFor="unit"
                    className="form-label fw-semibold"
                  >
                    Measurement unit
                  </label>

                  <select
                    id="unit"
                    className="form-select"
                    name="unit"
                    value={form.unit}
                    onChange={handleInput}
                    required
                  >
                    {UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>

                </div>

                {/* QUALITY GRADE */}

                <div className="col-md-4">

                  <label
                    htmlFor="qualityGrade"
                    className="form-label fw-semibold"
                  >
                    Quality grade
                  </label>

                  <select
                    id="qualityGrade"
                    className="form-select"
                    name="qualityGrade"
                    value={form.qualityGrade}
                    onChange={handleInput}
                    required
                  >
                    {GRADES.map((grade) => (
                      <option key={grade} value={grade}>
                        Grade {grade}
                      </option>
                    ))}
                  </select>

                </div>

                {/* PRICE */}

                <div className="col-md-4">

                  <label
                    htmlFor="price"
                    className="form-label fw-semibold"
                  >
                    Price per unit (PKR)
                  </label>

                  <input
                    id="price"
                    type="number"
                    className="form-control"
                    name="price"
                    value={form.price}
                    onChange={handleInput}
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    placeholder="105.50"
                    required
                  />

                </div>

                {/* PRICE DATE */}

                <div className="col-md-6">

                  <label
                    htmlFor="priceDate"
                    className="form-label fw-semibold"
                  >
                    Price date
                  </label>

                  <input
                    id="priceDate"
                    type="date"
                    className="form-control"
                    name="priceDate"
                    value={form.priceDate}
                    onChange={handleInput}
                    max={getToday()}
                    required
                  />

                </div>

                {/* PRICE SOURCE */}

                <div className="col-md-6">

                  <label
                    htmlFor="source"
                    className="form-label fw-semibold"
                  >
                    Price source
                  </label>

                  <input
                    id="source"
                    className="form-control"
                    name="source"
                    value={form.source}
                    onChange={handleInput}
                    placeholder="Agricultural Market Price Bulletin"
                    minLength={3}
                    maxLength={255}
                    required
                  />

                </div>

              </div>

              {/* FORM BUTTONS */}

              <div className="d-flex gap-2 mt-4">

                <button
                  type="submit"
                  className="ac-btn ac-btn-primary"
                >

                  {saving ? (
                    <RefreshCw
                      size={16}
                      className="ac-spin"
                    />
                  ) : (
                    <Save size={16} />
                  )}

                  {saving
                    ? 'Saving...'
                    : 'Save price'}

                </button>

                <button
                  type="button"
                  className="ac-btn ac-btn-light"
                  onClick={closeForm}
                >
                  Cancel
                </button>

              </div>

            </fieldset>

          </form>

        </section>
      )}

      {/* SEARCH AND FILTERS */}

      <section className="ac-card">

        <div className="ac-card-header">
          <h3>Search market prices</h3>
        </div>

        <form
          className="ac-card-body"
          onSubmit={applyFilters}
        >

          <div className="row g-3">

            <div className="col-md-4">

              <label className="form-label" htmlFor="filterCrop">
                Crop name
              </label>

              <input
                id="filterCrop"
                name="cropName"
                className="form-control"
                placeholder="Wheat"
                value={filters.cropName}
                onChange={handleFilter}
                maxLength={150}
              />

            </div>

            <div className="col-md-4">

              <label className="form-label" htmlFor="filterCity">
                City
              </label>

              <input
                id="filterCity"
                name="city"
                className="form-control"
                placeholder="Islamabad"
                value={filters.city}
                onChange={handleFilter}
                maxLength={100}
              />

            </div>

            <div className="col-md-4">

              <label className="form-label" htmlFor="filterUnit">
                Unit
              </label>

              <select
                id="filterUnit"
                name="unit"
                className="form-select"
                value={filters.unit}
                onChange={handleFilter}
              >
                <option value="">All units</option>

                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>

            </div>

            <div className="col-md-4">

              <label className="form-label" htmlFor="filterGrade">
                Quality grade
              </label>

              <select
                id="filterGrade"
                name="qualityGrade"
                className="form-select"
                value={filters.qualityGrade}
                onChange={handleFilter}
              >
                <option value="">All grades</option>

                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    Grade {grade}
                  </option>
                ))}
              </select>

            </div>

            <div className="col-md-4">

              <label className="form-label" htmlFor="fromDate">
                From date
              </label>

              <input
                id="fromDate"
                name="fromDate"
                type="date"
                className="form-control"
                value={filters.fromDate}
                onChange={handleFilter}
                max={getToday()}
              />

            </div>

            <div className="col-md-4">

              <label className="form-label" htmlFor="toDate">
                To date
              </label>

              <input
                id="toDate"
                name="toDate"
                type="date"
                className="form-control"
                value={filters.toDate}
                onChange={handleFilter}
                max={getToday()}
              />

            </div>

          </div>

          {filterError && (
            <div className="alert alert-danger mt-3">
              {filterError}
            </div>
          )}

          <div className="d-flex gap-2 mt-3">

            <button
              type="submit"
              className="ac-btn ac-btn-primary"
              disabled={loading || saving}
            >
              <Search size={16} />
              Search
            </button>

            <button
              type="button"
              className="ac-btn ac-btn-light"
              onClick={resetFilters}
              disabled={loading || saving}
            >
              Reset
            </button>

          </div>

        </form>

      </section>

      {/* DATA DISPLAY */}

      {loading ? (

        <LoadingSpinner
          message="Loading market prices..."
        />

      ) : error ? (

        <ErrorMessage
          message={error}
          onRetry={refresh}
        />

      ) : (

        <>

          {/* MARKET PRICE STATISTICS */}

          {statistics.length > 0 && (

            <section className="ac-card">

              <div className="ac-card-header">

                <h3>
                  <ChartColumn
                    size={20}
                    className="me-2"
                  />
                  Price statistics
                </h3>

              </div>

              <div className="ac-card-body">

                <p className="ac-text-muted">
                  Calculated from {totalRecords} matching
                  price records.
                </p>

                <div className="ac-table-wrapper">

                  <table className="ac-table">

                    <thead>
                      <tr>
                        <th>Crop</th>
                        <th>Unit</th>
                        <th>Grade</th>
                        <th>Minimum</th>
                        <th>Average</th>
                        <th>Maximum</th>
                        <th>Records</th>
                      </tr>
                    </thead>

                    <tbody>

                      {statistics.map((item, index) => (
                        <tr key={index}>

                          <td className="text-capitalize">
                            {item.cropName}
                          </td>

                          <td>{item.unit}</td>

                          <td>{item.qualityGrade}</td>

                          <td className="text-success">
                            {currency.format(
                              Number(item.minimumPrice)
                            )}
                          </td>

                          <td className="fw-semibold">
                            {currency.format(
                              Number(item.averagePrice)
                            )}
                          </td>

                          <td className="text-danger">
                            {currency.format(
                              Number(item.maximumPrice)
                            )}
                          </td>

                          <td>{item.totalRecords}</td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

              </div>

            </section>
          )}

          {/* MARKET PRICE HISTORY */}

          <section className="ac-card">

            <div className="ac-card-header">
              <h3>Market price history</h3>
            </div>

            <div className="ac-card-body">

              {!prices.length ? (

                <EmptyState
                  icon={TrendingUp}
                  title="No market prices found"
                  description="Record a market price or change your search filters."
                />

              ) : (

                <>

                  <p className="ac-text-muted ac-text-small">
                    Showing the latest {prices.length} matching
                    records. The backend returns up to 100
                    records per search.
                  </p>

                  <div className="ac-table-wrapper">

                    <table className="ac-table">

                      <thead>
                        <tr>
                          <th>Crop</th>
                          <th>Market</th>
                          <th>Grade</th>
                          <th>Price</th>
                          <th>Date</th>
                          <th>Source</th>
                        </tr>
                      </thead>

                      <tbody>

                        {visible.map((record) => (

                          <tr key={record.id}>

                            <td>

                              <div className="ac-table-primary-text">
                                {record.cropName}
                              </div>

                              <div className="ac-table-secondary-text">
                                {categoryMap.get(
                                  record.categoryId
                                ) || '—'}
                              </div>

                            </td>

                            <td>

                              <div className="ac-table-primary-text">
                                {record.marketName}
                              </div>

                              <div className="ac-table-secondary-text">
                                {record.city}
                              </div>

                            </td>

                            <td>
                              Grade {record.qualityGrade}
                            </td>

                            <td>

                              <strong className="ac-text-success">
                                {currency.format(
                                  Number(record.price)
                                )}
                              </strong>

                              <div className="ac-table-secondary-text">
                                Per {record.unit}
                              </div>

                            </td>

                            <td>{record.priceDate}</td>

                            <td>
                              <div
                                className="ac-wrap-text"
                                style={{
                                  maxWidth: '220px',
                                  whiteSpace: 'normal',
                                }}
                              >
                                {record.source}
                              </div>
                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                  <Pagination
                    currentPage={currentPage}
                    totalItems={prices.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setPage}
                  />

                </>
              )}

            </div>

          </section>

        </>
      )}

      {/* SUCCESS NOTIFICATION */}

      <SuccessToast
        message={success}
        onClose={() => setSuccess('')}
      />

    </div>
  );
}