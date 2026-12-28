import {
  useEffect,
  useState,
} from 'react';

import {
  Store,
  Search,
  RefreshCw,
  MapPin,
  Wheat,
  ShoppingCart,
  Package,
  CalendarDays,
  SlidersHorizontal,
  X,
  Eye,
  Tractor,
  BadgeCheck,
  CircleDollarSign,
  Leaf,
  Info,
  ArrowRight,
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
  LoadingSpinner,
  ErrorMessage,
  EmptyState,
  Pagination,
  ConfirmDialog,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 12;

const INITIAL_FILTERS = {
  search: '',
  categoryId: '',
  location: '',
  qualityGrade: '',
  unit: '',
  minPrice: '',
  maxPrice: '',
  minQuantity: '',
};

const INITIAL_ORDER = {
  quantity: '',
  requestedDeliveryDate: '',
  deliveryAddress: '',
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
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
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

  return (
    `${values.year}-` +
    `${values.month}-` +
    `${values.day}`
  );
}

// ==========================================
// FORMAT QUANTITY
// ==========================================

function formatQuantity(value) {
  return Number(value || 0)
    .toLocaleString('en-PK');
}

// ==========================================
// QUALITY BADGE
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
        padding: '5px 10px',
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
// INDIVIDUAL CROP CARD
// ==========================================

function CropCard({
  crop,
  isBuyer,
  onView,
  onOrder,
  disabled,
}) {
  return (
    <article className="ac-market-card">

      {/* CROP BANNER */}

      <div className="ac-market-banner">

        <div className="ac-market-icon">
          <Wheat size={35} />
        </div>

        <QualityBadge
          grade={crop.qualityGrade}
        />

      </div>

      {/* CROP INFORMATION */}

      <div className="ac-market-content">

        <div className="ac-market-category">

          <Leaf size={14} />

          {crop.category?.name ||
            'Agricultural crop'}

        </div>

        <h3 className="ac-market-title">

          {crop.title}

        </h3>

        <div className="ac-market-meta">

          <Tractor size={16} />

          <span>
            {crop.farmer?.farmName ||
              'Verified farm'}
          </span>

        </div>

        <div className="ac-market-meta">

          <MapPin size={16} />

          <span>
            {crop.location}
          </span>

        </div>

        {/* PRICE */}

        <div className="ac-market-price">

          {formatCurrency(crop.pricePerUnit)}

          <span>
            {' '}/ {crop.unit}
          </span>

        </div>

        {/* AVAILABLE STOCK */}

        <div className="ac-market-stock">

          <Package size={17} />

          <span>

            {formatQuantity(
              crop.quantityAvailable
            )}

            {' '}

            {crop.unit} available

          </span>

        </div>

        {/* AVAILABLE UNTIL */}

        <div className="ac-market-meta">

          <CalendarDays size={16} />

          <span>

            Until {formatDate(
              crop.availableUntil
            )}

          </span>

        </div>

        {/* CARD ACTIONS */}

        <div className="ac-market-actions">

          <button
            type="button"
            className="ac-btn ac-btn-secondary flex-fill"
            onClick={() => onView(crop)}
            disabled={disabled}
          >

            <Eye size={16} />

            Details

          </button>

          {isBuyer && (

            <button
              type="button"
              className="ac-btn ac-btn-primary flex-fill"
              onClick={() => onOrder(crop)}
              disabled={
                disabled ||
                Number(crop.quantityAvailable) < 1
              }
            >

              <ShoppingCart size={16} />

              Order

            </button>

          )}

        </div>

      </div>

    </article>
  );
}

// ==========================================
// MAIN MARKETPLACE COMPONENT
// ==========================================

export default function Marketplace() {

  const { user } = useAuth();

  const isBuyer =
    user?.role === ROLES.BUYER;

  // ========================================
  // MARKETPLACE DATA
  // ========================================

  const [crops, setCrops] =
    useState([]);

  const [categories, setCategories] =
    useState([]);

  const [total, setTotal] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const [revision, setRevision] =
    useState(0);

  // ========================================
  // FILTER STATES
  // ========================================

  const [filters, setFilters] =
    useState(INITIAL_FILTERS);

  const [appliedFilters, setAppliedFilters] =
    useState(INITIAL_FILTERS);

  const [showFilters, setShowFilters] =
    useState(false);

  const [filterError, setFilterError] =
    useState('');

  const [page, setPage] =
    useState(1);

  // ========================================
  // CROP DETAILS AND ORDER STATES
  // ========================================

  const [selectedCrop, setSelectedCrop] =
    useState(null);

  const [orderMode, setOrderMode] =
    useState(false);

  const [orderForm, setOrderForm] =
    useState(INITIAL_ORDER);

  const [orderError, setOrderError] =
    useState('');

  const [confirmation, setConfirmation] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  // ========================================
  // FETCH CATEGORIES
  // ========================================

  const [categoryError, setCategoryError] =
    useState('');

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadCategories() {
      setCategoryError('');

      try {
        const { data } = await api.get(
          '/crop-categories',
          { signal }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            'Unexpected category response.'
          );
        }

        if (!signal.aborted) {
          setCategories(data);
        }
      } catch (err) {
        if (!signal.aborted) {
          setCategoryError(
            getErrorMessage(err)
          );
        }
      }
    }

    loadCategories();

    return () => {
      controller.abort();
    };
  }, [revision]);

  // ========================================
  // FETCH MARKETPLACE LISTINGS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadCrops() {
      setLoading(true);

      setError('');

      try {
        const params = {
          page,
          limit: PAGE_SIZE,
        };

        Object.entries(appliedFilters).forEach(
          ([key, value]) => {
            const cleaned = String(value).trim();

            if (cleaned !== '') {
              params[key] = cleaned;
            }
          }
        );

        const { data } = await api.get(
          '/crop-listings',
          {
            params,
            signal,
          }
        );

        if (!Array.isArray(data?.data)) {
          throw new Error(
            'Unexpected marketplace response.'
          );
        }

        if (!signal.aborted) {
          const lastPage = Math.max(
            1,
            Number(data.totalPages) || 1
          );

          if (page > lastPage) {
            setPage(lastPage);

            return;
          }

          setCrops(data.data);

          setTotal(Number(data.total) || 0);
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

    loadCrops();

    return () => {
      controller.abort();
    };
  }, [page, appliedFilters, revision]);

  // ========================================
  // REFRESH MARKETPLACE
  // ========================================

  function refresh() {
    if (submitting) {
      return;
    }

    closeDetails();

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // HANDLE FILTER INPUT
  // ========================================

  function handleFilterChange(event) {
    const { name, value } = event.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFilterError('');
  }

  // ========================================
  // APPLY SEARCH AND FILTERS
  // ========================================

  function applyFilters(event) {
    event.preventDefault();

    if (
      filters.minPrice !== '' &&
      filters.maxPrice !== '' &&
      Number(filters.minPrice) >
        Number(filters.maxPrice)
    ) {
      setFilterError(
        'Minimum price cannot exceed maximum price.'
      );

      return;
    }

    if (
      filters.minQuantity !== '' &&
      (
        !Number.isInteger(
          Number(filters.minQuantity)
        ) ||
        Number(filters.minQuantity) < 1
      )
    ) {
      setFilterError(
        'Minimum quantity must be a positive whole number.'
      );

      return;
    }

    setFilterError('');

    closeDetails();

    setPage(1);

    setAppliedFilters({
      ...filters,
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

    closeDetails();
  }

  // ========================================
  // OPEN CROP DETAILS
  // ========================================

  function openDetails(crop, ordering = false) {
    if (submitting) {
      return;
    }

    setSelectedCrop(crop);

    setOrderMode(ordering && isBuyer);

    setOrderForm(INITIAL_ORDER);

    setOrderError('');

    setSuccess('');

    requestAnimationFrame(() => {
      document
        .getElementById('crop-details')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
  }

  // ========================================
  // CLOSE CROP DETAILS
  // ========================================

  function closeDetails() {
    setSelectedCrop(null);

    setOrderMode(false);

    setOrderForm(INITIAL_ORDER);

    setOrderError('');

    setConfirmation(null);
  }

  // ========================================
  // HANDLE ORDER INPUT
  // ========================================

  function handleOrderChange(event) {
    const { name, value } = event.target;

    setOrderForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setOrderError('');
  }

  // ========================================
  // CALCULATE ESTIMATED ORDER TOTAL
  // ========================================

  const estimatedTotal = selectedCrop
    ? Number(selectedCrop.pricePerUnit) *
      Number(orderForm.quantity || 0)
    : 0;

  const maximumQuantity = Math.min(
    Number(
      selectedCrop?.quantityAvailable || 0
    ),
    1000000000
  );

  // ========================================
  // VALIDATE ORDER
  // ========================================

  function reviewOrder(event) {
    event.preventDefault();

    if (
      !selectedCrop ||
      !isBuyer ||
      submitting
    ) {
      return;
    }

    const quantity = Number(
      orderForm.quantity
    );

    const deliveryAddress =
      orderForm.deliveryAddress.trim();

    const deliveryDate =
      orderForm.requestedDeliveryDate;

    if (
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      setOrderError(
        'Enter a positive whole quantity.'
      );

      return;
    }

    if (quantity > maximumQuantity) {
      setOrderError(
        'Requested quantity exceeds available stock or the order limit.'
      );

      return;
    }

    if (
      !deliveryDate ||
      deliveryDate < getToday() ||
      deliveryDate > selectedCrop.availableUntil
    ) {
      setOrderError(
        'Select a delivery date within the crop availability period.'
      );

      return;
    }

    if (
      deliveryAddress.length < 5 ||
      deliveryAddress.length > 300
    ) {
      setOrderError(
        'Delivery address must contain between 5 and 300 characters.'
      );

      return;
    }

    setOrderError('');

    setConfirmation({
      cropListingId: selectedCrop.id,

      quantity,

      requestedDeliveryDate: deliveryDate,

      deliveryAddress,
    });
  }

  // ========================================
  // PLACE ORDER
  // ========================================

  async function placeOrder() {
    if (
      !confirmation ||
      !selectedCrop ||
      !isBuyer ||
      submitting
    ) {
      return;
    }

    setSubmitting(true);

    try {
      // Recheck current stock and price.

      const { data: latestCrop } =
        await api.get(
          `/crop-listings/${confirmation.cropListingId}`
        );

      if (
        !latestCrop?.id ||
        latestCrop.id !==
          confirmation.cropListingId
      ) {
        throw new Error(
          'Unable to verify the selected listing.'
        );
      }

      if (
        Number(latestCrop.pricePerUnit) !==
        Number(selectedCrop.pricePerUnit)
      ) {
        setSelectedCrop(latestCrop);

        setConfirmation(null);

        setOrderError(
          'The crop price has changed. Review the updated price before placing your order.'
        );

        return;
      }

      if (
        Number(latestCrop.quantityAvailable) <
        confirmation.quantity
      ) {
        setSelectedCrop(latestCrop);

        setConfirmation(null);

        setOrderError(
          'Available stock has changed. Please choose a smaller quantity.'
        );

        return;
      }

      if (
        confirmation.requestedDeliveryDate <
          getToday() ||
        confirmation.requestedDeliveryDate >
          latestCrop.availableUntil
      ) {
        setSelectedCrop(latestCrop);

        setConfirmation(null);

        setOrderError(
          'The delivery date is no longer available.'
        );

        return;
      }

      // Submit the order to the backend.

      const { data } = await api.post(
        '/orders',
        confirmation
      );

      if (!data?.id || !data?.orderNumber) {
        throw new Error(
          'Order response could not be verified. Check your orders before submitting again.'
        );
      }

      closeDetails();

      setSuccess(
        `Order ${data.orderNumber} placed successfully. ` +
        `Total ${formatCurrency(data.totalAmount)}. ` +
        `Waiting for farmer approval.`
      );

      setRevision(
        (previous) => previous + 1
      );
    } catch (err) {
      if (
        err.response?.status === 404 ||
        err.response?.status === 409
      ) {
        setConfirmation(null);

        setOrderError(
          getErrorMessage(err)
        );

        setRevision(
          (previous) => previous + 1
        );

        return;
      }

      if (
        !err.response &&
        err.isAxiosError
      ) {
        setConfirmation(null);

        setOrderError(
          'The server response was interrupted. Check your orders before trying again.'
        );

        return;
      }

      throw new Error(
        getErrorMessage(err)
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* ================================== */}
      {/* MARKETPLACE STYLING                */}
      {/* ================================== */}

      <style>{`
        .ac-market-grid {
          display: grid;
          grid-template-columns:
            repeat(3, minmax(0, 1fr));
          gap: 20px;
        }

        .ac-market-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          background: #ffffff;
          border: 1px solid #e1e9e3;
          border-radius: 18px;
          overflow: hidden;
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease;
        }

        .ac-market-card:hover {
          transform: translateY(-4px);
          box-shadow:
            0 12px 28px rgba(18, 65, 40, 0.09);
        }

        .ac-market-banner {
          min-height: 110px;
          padding: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background:
            linear-gradient(
              125deg,
              #edf8ed,
              #f7fbed
            );
        }

        .ac-market-icon {
          width: 65px;
          height: 65px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffffff;
          color: #17683d;
          border-radius: 17px;
          box-shadow:
            0 4px 15px rgba(0,0,0,0.04);
        }

        .ac-market-content {
          display: flex;
          flex-direction: column;
          flex: 1;
          padding: 20px;
          min-width: 0;
        }

        .ac-market-category {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #21824c;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 8px;
          overflow-wrap: anywhere;
        }

        .ac-market-title {
          font-size: 18px;
          font-weight: 700;
          color: #173d29;
          margin-bottom: 14px;
          overflow-wrap: anywhere;
        }

        .ac-market-meta {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          font-size: 13px;
          color: #64756a;
          margin-bottom: 9px;
          overflow-wrap: anywhere;
        }

        .ac-market-meta svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .ac-market-price {
          color: #17683d;
          font-size: 21px;
          font-weight: 700;
          margin: 10px 0 14px;
          overflow-wrap: anywhere;
        }

        .ac-market-price span {
          font-size: 12px;
          font-weight: 500;
          color: #687b70;
        }

        .ac-market-stock {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 600;
          color: #17683d;
          margin-bottom: 10px;
        }

        .ac-market-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: auto;
          padding-top: 18px;
        }

        .ac-market-filter-grid {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 16px;
        }

        .ac-market-details {
          background: #f4f9f5;
          border: 1px solid #deebe1;
          border-radius: 14px;
          padding: 20px;
        }

        .ac-market-total {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          padding: 18px;
          background: #edf8f0;
          border-radius: 12px;
          color: #17683d;
        }

        @media (min-width: 1600px) {
          .ac-market-grid {
            grid-template-columns:
              repeat(4, minmax(0, 1fr));
          }
        }

        @media (max-width: 1250px) {
          .ac-market-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .ac-market-filter-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 650px) {
          .ac-market-grid,
          .ac-market-filter-grid {
            grid-template-columns: 1fr;
          }

          .ac-market-content {
            padding: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-market-card {
            transition: none;
          }

          .ac-market-card:hover {
            transform: none;
          }
        }
      `}</style>

      {/* ================================== */}
      {/* PAGE HEADER                        */}
      {/* ================================== */}

      <PageHeader
        title="Marketplace"
        description={
          isBuyer
            ? 'Discover fresh crops and purchase directly from verified farmers.'
            : 'Explore available crops and compare marketplace prices.'
        }
        icon={Store}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={loading || submitting}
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
      {/* MARKETPLACE BANNER                 */}
      {/* ================================== */}

      <section
        className="ac-page-section d-flex align-items-center justify-content-between gap-3"
        style={{
          background:
            'linear-gradient(125deg, #0b3c28, #17683d)',
          color: 'white',
          padding: 'clamp(22px, 4vw, 36px)',
          borderRadius: '18px',
        }}
      >

        <div>

          <div
            className="d-flex align-items-center gap-2 mb-2"
            style={{
              color: '#d5f58d',
            }}
          >

            <BadgeCheck size={20} />

            Verified farmers

          </div>

          <h2 className="fw-bold mb-2">

            Fresh crops, directly from farms.

          </h2>

          <p
            className="mb-0"
            style={{
              color: '#d5ebdc',
            }}
          >

            Explore agricultural products,
            compare prices and check available
            quantities.

          </p>

        </div>

        <Store
          size={75}
          strokeWidth={1.5}
          color="#d5f58d"
          className="d-none d-md-block flex-shrink-0"
        />

      </section>

      {/* ================================== */}
      {/* SEARCH AND FILTERS                 */}
      {/* ================================== */}

      <section className="ac-card ac-card-body ac-page-section">

        <form onSubmit={applyFilters}>

          <div className="d-flex flex-wrap gap-2">

            <div
              className="input-group"
              style={{
                flex: '1 1 240px',
                minWidth: 0,
              }}
            >

              <span className="input-group-text bg-white">

                <Search size={18} />

              </span>

              <input
                type="search"
                name="search"
                className="form-control"
                placeholder="Search wheat, rice, tomatoes..."
                aria-label="Search crops"
                value={filters.search}
                onChange={handleFilterChange}
                maxLength={150}
              />

            </div>

            <button
              type="button"
              className="ac-btn ac-btn-secondary"
              onClick={() =>
                setShowFilters(
                  (previous) => !previous
                )
              }
              aria-expanded={showFilters}
            >

              <SlidersHorizontal size={17} />

              Filters

            </button>

            <button
              type="submit"
              className="ac-btn ac-btn-primary"
              disabled={loading || submitting}
            >

              <Search size={17} />

              Search

            </button>

            <button
              type="button"
              className="ac-btn ac-btn-light"
              onClick={resetFilters}
              disabled={submitting}
            >
              Reset
            </button>

          </div>

          {/* ADVANCED FILTERS */}

          {showFilters && (

            <div className="ac-market-filter-grid mt-4">

              {/* CATEGORY */}

              <div>

                <label
                  htmlFor="categoryId"
                  className="form-label fw-semibold"
                >
                  Category
                </label>

                <select
                  id="categoryId"
                  name="categoryId"
                  className="form-select"
                  value={filters.categoryId}
                  onChange={handleFilterChange}
                >

                  <option value="">
                    All categories
                  </option>

                  {categories.map((category) => (

                    <option
                      key={category.id}
                      value={category.id}
                    >

                      {category.name}

                    </option>

                  ))}

                </select>

              </div>

              {/* LOCATION */}

              <div>

                <label
                  htmlFor="location"
                  className="form-label fw-semibold"
                >
                  Location
                </label>

                <input
                  id="location"
                  type="text"
                  name="location"
                  className="form-control"
                  placeholder="e.g. Islamabad"
                  value={filters.location}
                  onChange={handleFilterChange}
                  maxLength={200}
                />

              </div>

              {/* QUALITY GRADE */}

              <div>

                <label
                  htmlFor="qualityGrade"
                  className="form-label fw-semibold"
                >
                  Quality grade
                </label>

                <select
                  id="qualityGrade"
                  name="qualityGrade"
                  className="form-select"
                  value={filters.qualityGrade}
                  onChange={handleFilterChange}
                >

                  <option value="">
                    All grades
                  </option>

                  {GRADES.map((grade) => (

                    <option
                      key={grade}
                      value={grade}
                    >
                      Grade {grade}
                    </option>

                  ))}

                </select>

              </div>

              {/* UNIT */}

              <div>

                <label
                  htmlFor="unit"
                  className="form-label fw-semibold"
                >
                  Unit
                </label>

                <select
                  id="unit"
                  name="unit"
                  className="form-select"
                  value={filters.unit}
                  onChange={handleFilterChange}
                >

                  <option value="">
                    All units
                  </option>

                  {UNITS.map((unit) => (

                    <option
                      key={unit}
                      value={unit}
                    >
                      {unit}
                    </option>

                  ))}

                </select>

              </div>

              {/* MINIMUM PRICE */}

              <div>

                <label
                  htmlFor="minPrice"
                  className="form-label fw-semibold"
                >
                  Minimum price (PKR)
                </label>

                <input
                  id="minPrice"
                  name="minPrice"
                  type="number"
                  className="form-control"
                  placeholder="0"
                  min={0}
                  step="0.01"
                  value={filters.minPrice}
                  onChange={handleFilterChange}
                />

              </div>

              {/* MAXIMUM PRICE */}

              <div>

                <label
                  htmlFor="maxPrice"
                  className="form-label fw-semibold"
                >
                  Maximum price (PKR)
                </label>

                <input
                  id="maxPrice"
                  name="maxPrice"
                  type="number"
                  className="form-control"
                  placeholder="10000"
                  min={0}
                  step="0.01"
                  value={filters.maxPrice}
                  onChange={handleFilterChange}
                />

              </div>

              {/* MINIMUM QUANTITY */}

              <div>

                <label
                  htmlFor="minQuantity"
                  className="form-label fw-semibold"
                >
                  Minimum quantity
                </label>

                <input
                  id="minQuantity"
                  name="minQuantity"
                  type="number"
                  className="form-control"
                  placeholder="100"
                  min={1}
                  step={1}
                  value={filters.minQuantity}
                  onChange={handleFilterChange}
                />

              </div>

            </div>

          )}

          {filterError && (

            <div
              className="alert alert-danger mt-3 mb-0"
              role="alert"
            >

              {filterError}

            </div>

          )}

          {categoryError && (

            <div
              className="alert alert-warning mt-3 mb-0"
              role="alert"
            >

              Could not load categories.
              {' '}
              {categoryError}

            </div>

          )}

        </form>

      </section>

      {/* ================================== */}
      {/* SELECTED CROP DETAILS              */}
      {/* ================================== */}

      {selectedCrop && (

        <section
          id="crop-details"
          className="ac-card ac-page-section"
          style={{
            scrollMarginTop: '100px',
          }}
        >

          <div className="ac-card-header">

            <div className="d-flex align-items-center gap-2">

              <Wheat
                size={22}
                className="text-success"
              />

              <h3 className="mb-0">

                {orderMode
                  ? 'Place an order'
                  : 'Crop details'}

              </h3>

            </div>

            <button
              type="button"
              className="ac-btn ac-btn-light ac-btn-sm"
              onClick={closeDetails}
              disabled={submitting}
              aria-label="Close crop details"
            >

              <X size={18} />

            </button>

          </div>

          <div className="ac-card-body">

            <div className="ac-market-details">

              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">

                <h4 className="fw-bold mb-0 ac-wrap-text">

                  {selectedCrop.title}

                </h4>

                <QualityBadge
                  grade={selectedCrop.qualityGrade}
                />

              </div>

              <p className="ac-text-muted ac-wrap-text">

                {selectedCrop.description ||
                  'No description provided.'}

              </p>

              <div className="ac-grid ac-grid-3">

                {[
                  [
                    'Farm name',
                    selectedCrop.farmer?.farmName,
                  ],

                  [
                    'Category',
                    selectedCrop.category?.name,
                  ],

                  [
                    'Location',
                    selectedCrop.location,
                  ],

                  [
                    'Price per unit',
                    formatCurrency(
                      selectedCrop.pricePerUnit
                    ) + ' / ' + selectedCrop.unit,
                  ],

                  [
                    'Available stock',
                    formatQuantity(
                      selectedCrop.quantityAvailable
                    ) + ' ' + selectedCrop.unit,
                  ],

                  [
                    'Harvest date',
                    formatDate(
                      selectedCrop.harvestDate
                    ),
                  ],

                  [
                    'Available from',
                    formatDate(
                      selectedCrop.availableFrom
                    ),
                  ],

                  [
                    'Available until',
                    formatDate(
                      selectedCrop.availableUntil
                    ),
                  ],
                ].map(([label, value]) => (

                  <div key={label}>

                    <div className="ac-text-muted ac-text-small mb-1">

                      {label}

                    </div>

                    <strong className="ac-wrap-text">

                      {value || '—'}

                    </strong>

                  </div>

                ))}

              </div>

            </div>

            {/* OPEN ORDER FORM */}

            {isBuyer && !orderMode && (

              <div className="d-flex justify-content-end mt-3">

                <button
                  type="button"
                  className="ac-btn ac-btn-primary"
                  onClick={() =>
                    setOrderMode(true)
                  }
                >

                  <ShoppingCart size={17} />

                  Order this crop

                  <ArrowRight size={16} />

                </button>

              </div>

            )}

            {/* ================================== */}
            {/* BUYER ORDER FORM                   */}
            {/* ================================== */}

            {isBuyer && orderMode && (

              <form
                className="mt-4"
                onSubmit={reviewOrder}
              >

                <h5 className="fw-bold mb-3">

                  Delivery information

                </h5>

                <div className="ac-alert ac-alert-info d-flex align-items-start gap-2 mb-3">

                  <Info
                    size={18}
                    className="flex-shrink-0 mt-1"
                  />

                  <span>

                    Your buyer profile must be
                    created before placing an order.

                  </span>

                </div>

                {orderError && (

                  <div
                    className="alert alert-danger"
                    role="alert"
                  >

                    {orderError}

                  </div>

                )}

                <div className="ac-grid ac-grid-2">

                  {/* QUANTITY */}

                  <div className="mb-3">

                    <label
                      htmlFor="orderQuantity"
                      className="form-label fw-semibold"
                    >

                      Order quantity

                      <span className="text-danger">
                        {' '}*
                      </span>

                    </label>

                    <div className="input-group">

                      <input
                        id="orderQuantity"
                        type="number"
                        name="quantity"
                        className="form-control"
                        placeholder="Enter quantity"
                        min={1}
                        max={maximumQuantity}
                        step={1}
                        value={orderForm.quantity}
                        onChange={handleOrderChange}
                        disabled={submitting}
                        required
                      />

                      <span className="input-group-text">

                        {selectedCrop.unit}

                      </span>

                    </div>

                    <div className="form-text">

                      Available stock{' '}

                      {formatQuantity(
                        selectedCrop.quantityAvailable
                      )}

                      {' '}

                      {selectedCrop.unit}

                    </div>

                  </div>

                  {/* DELIVERY DATE */}

                  <div className="mb-3">

                    <label
                      htmlFor="requestedDeliveryDate"
                      className="form-label fw-semibold"
                    >

                      Requested delivery date

                      <span className="text-danger">
                        {' '}*
                      </span>

                    </label>

                    <input
                      id="requestedDeliveryDate"
                      type="date"
                      name="requestedDeliveryDate"
                      className="form-control"
                      min={getToday()}
                      max={selectedCrop.availableUntil}
                      value={
                        orderForm.requestedDeliveryDate
                      }
                      onChange={handleOrderChange}
                      disabled={submitting}
                      required
                    />

                    <div className="form-text">

                      Latest delivery date{' '}

                      {formatDate(
                        selectedCrop.availableUntil
                      )}

                    </div>

                  </div>

                </div>

                {/* DELIVERY ADDRESS */}

                <div className="mb-3">

                  <label
                    htmlFor="deliveryAddress"
                    className="form-label fw-semibold"
                  >

                    Delivery address

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <textarea
                    id="deliveryAddress"
                    name="deliveryAddress"
                    className="form-control"
                    rows={3}
                    placeholder="Shop 12, G-9 Markaz, Islamabad"
                    value={orderForm.deliveryAddress}
                    onChange={handleOrderChange}
                    minLength={5}
                    maxLength={300}
                    disabled={submitting}
                    required
                  />

                  <div className="form-text text-end">

                    {orderForm.deliveryAddress.length}
                    /300

                  </div>

                </div>

                {/* AUTOMATIC TOTAL */}

                <div className="ac-market-total">

                  <div>

                    <div className="d-flex align-items-center gap-2">

                      <CircleDollarSign size={20} />

                      <strong>
                        Estimated order amount
                      </strong>

                    </div>

                    <div className="ac-text-small mt-1">

                      {orderForm.quantity || 0}

                      {' × '}

                      {formatCurrency(
                        selectedCrop.pricePerUnit
                      )}

                    </div>

                  </div>

                  <strong
                    aria-live="polite"
                    style={{
                      fontSize: '23px',
                    }}
                  >

                    {formatCurrency(
                      estimatedTotal
                    )}

                  </strong>

                </div>

                {/* ORDER BUTTONS */}

                <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">

                  <button
                    type="button"
                    className="ac-btn ac-btn-light"
                    onClick={closeDetails}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="ac-btn ac-btn-primary"
                    disabled={
                      submitting ||
                      maximumQuantity < 1
                    }
                  >

                    <ShoppingCart size={17} />

                    {submitting
                      ? 'Placing order...'
                      : 'Place order'}

                  </button>

                </div>

              </form>

            )}

          </div>

        </section>

      )}

      {/* ================================== */}
      {/* AVAILABLE CROPS                    */}
      {/* ================================== */}

      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">

        <h5 className="fw-bold mb-0">

          Available crops

        </h5>

        {!loading && !error && (

          <span className="ac-text-muted ac-text-small">

            {total} listing{total === 1 ? '' : 's'}
            {' '}found

          </span>

        )}

      </div>

      {/* LOADING STATE */}

      {loading ? (

        <section className="ac-card ac-card-body">

          <LoadingSpinner
            message="Loading marketplace..."
          />

        </section>

      ) : error ? (

        <section className="ac-card ac-card-body">

          <ErrorMessage
            message={error}
            onRetry={refresh}
          />

        </section>

      ) : !crops.length ? (

        <section className="ac-card ac-card-body">

          <EmptyState
            icon={Store}
            title="No crops found"
            description="Try clearing your filters or check again when farmers publish available crops."
            actionLabel="Clear filters"
            onAction={resetFilters}
          />

        </section>

      ) : (

        <>

          {/* CROP CARDS */}

          <div className="ac-market-grid">

            {crops.map((crop) => (

              <CropCard
                key={crop.id}
                crop={crop}
                isBuyer={isBuyer}
                disabled={submitting}
                onView={(item) =>
                  openDetails(item, false)
                }
                onOrder={(item) =>
                  openDetails(item, true)
                }
              />

            ))}

          </div>

          {/* PAGINATION */}

          <div className="mt-4">

            <Pagination
              currentPage={page}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={(number) => {
                closeDetails();

                setPage(number);

                window.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
              }}
            />

          </div>

        </>

      )}

      {/* ================================== */}
      {/* ORDER CONFIRMATION DIALOG          */}
      {/* ================================== */}

      {confirmation && selectedCrop && (

        <ConfirmDialog
          open
          title="Confirm your order?"
          message={
            `Order ${confirmation.quantity} ` +
            `${selectedCrop.unit} of ` +
            `${selectedCrop.title} for approximately ` +
            `${formatCurrency(estimatedTotal)}? ` +
            `Requested delivery date is ` +
            `${formatDate(
              confirmation.requestedDeliveryDate
            )}. ` +
            `Delivery address is ` +
            `${confirmation.deliveryAddress}.`
          }
          confirmText="Confirm order"
          cancelText="Cancel"
          variant="success"
          loading={submitting}
          onConfirm={placeOrder}
          onCancel={() => {
            if (!submitting) {
              setConfirmation(null);
            }
          }}
        />

      )}

      {/* ================================== */}
      {/* SUCCESS NOTIFICATION               */}
      {/* ================================== */}

      <SuccessToast
        message={success}
        onClose={() => setSuccess('')}
      />

    </div>
  );
}