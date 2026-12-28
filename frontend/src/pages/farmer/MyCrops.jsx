import {
  useEffect,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  Wheat,
  RefreshCw,
  PlusCircle,
  Pencil,
  Eye,
  Power,
  Save,
  X,
  Search,
  Leaf,
  Package,
  CircleCheck,
  CircleX,
  AlertTriangle,
  MapPin,
  CalendarDays,
  ShoppingCart,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  AVAILABLE_ROUTES,
} from '../../components/layout/Sidebar';

import {
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  Pagination,
  StatCard,
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 6;

const ENDPOINT = '/crop-listings/mine';

// ==========================================
// FORMAT PRICE
// ==========================================

function formatPrice(value) {
  if (value === null || value === undefined) {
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
  if (!value) return 'Not provided';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not provided';
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// GET CURRENT DATE IN PAKISTAN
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
// CALCULATE REMAINING AVAILABILITY DAYS
// ==========================================

function getRemainingDays(date) {
  if (!date) return null;

  const today = new Date(
    `${getToday()}T00:00:00Z`
  );

  const deadline = new Date(
    `${date}T00:00:00Z`
  );

  if (Number.isNaN(deadline.getTime())) {
    return null;
  }

  return Math.round(
    (deadline.getTime() - today.getTime()) /
      86400000
  );
}

// ==========================================
// CROP INFORMATION COMPONENT
// ==========================================

function CropField({
  label,
  value,
}) {
  return (
    <div>

      <div className="ac-text-muted ac-text-small mb-1">

        {label}

      </div>

      <div className="fw-semibold ac-wrap-text">

        {value ?? '—'}

      </div>

    </div>
  );
}

// ==========================================
// EDIT CROP COMPONENT
// ==========================================

function EditCropForm({
  crop,
  onCancel,
  onSaved,
}) {

  const [form, setForm] = useState({
    title: crop.title || '',
    description: crop.description || '',
    location: crop.location || '',
    quantityListed: String(crop.quantityListed),
    pricePerUnit: String(crop.pricePerUnit),
    qualityGrade: crop.qualityGrade,
    harvestDate: crop.harvestDate || '',
    availableFrom: crop.availableFrom,
    availableUntil: crop.availableUntil,
  });

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  // ========================================
  // COMMITTED STOCK
  // ========================================

  const committed =
    Number(crop.quantityListed) -
    Number(crop.quantityAvailable);

  // ========================================
  // HANDLE INPUT
  // ========================================

  function handleInput(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
  }

  // ========================================
  // SAVE CROP CHANGES
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const title = form.title.trim();

    const description = form.description.trim();

    const location = form.location.trim();

    const quantity = Number(form.quantityListed);

    const price = Number(form.pricePerUnit);

    // TITLE VALIDATION

    if (title.length < 3 || title.length > 150) {
      setError(
        'Crop title must contain 3 to 150 characters.'
      );
      return;
    }

    // DESCRIPTION VALIDATION

    if (
      description.length < 10 ||
      description.length > 2000
    ) {
      setError(
        'Description must contain 10 to 2000 characters.'
      );
      return;
    }

    // LOCATION VALIDATION

    if (
      location.length < 3 ||
      location.length > 200
    ) {
      setError(
        'Location must contain 3 to 200 characters.'
      );
      return;
    }

    // QUANTITY VALIDATION

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 1000000000
    ) {
      setError(
        'Enter a valid whole-number quantity.'
      );
      return;
    }

    // PROTECT RESERVED STOCK

    if (quantity < committed) {
      setError(
        `Quantity cannot be below ${committed} ${crop.unit} already committed to orders.`
      );
      return;
    }

    // PRICE VALIDATION

    if (
      !/^\d+(\.\d{1,2})?$/.test(
        form.pricePerUnit
      ) ||
      !Number.isFinite(price) ||
      price < 0 ||
      price > 9999999999.99
    ) {
      setError(
        'Enter a valid price with up to two decimal places.'
      );
      return;
    }

    // DATE VALIDATION

    if (
      form.availableFrom > form.availableUntil
    ) {
      setError(
        'Availability end date cannot be before the start date.'
      );
      return;
    }

    if (
      form.harvestDate &&
      form.harvestDate > form.availableFrom
    ) {
      setError(
        'Harvest date cannot be after availability begins.'
      );
      return;
    }

    if (crop.harvestDate && !form.harvestDate) {
      setError(
        'Please provide a replacement harvest date.'
      );
      return;
    }

    // ======================================
    // PREPARE UPDATED VALUES
    // ======================================

    const values = {
      title,
      description,
      location,
      quantityListed: quantity,
      pricePerUnit: price,
      qualityGrade: form.qualityGrade,
      availableFrom: form.availableFrom,
      availableUntil: form.availableUntil,
    };

    if (form.harvestDate) {
      values.harvestDate = form.harvestDate;
    }

    const changes = {};

    for (const [key, value] of Object.entries(values)) {

      const previous =
        key === 'quantityListed' ||
        key === 'pricePerUnit'
          ? Number(crop[key])
          : crop[key];

      if (value !== previous) {
        changes[key] = value;
      }

    }

    if (!Object.keys(changes).length) {
      setError(
        'Make at least one change before saving.'
      );
      return;
    }

    setSaving(true);
    setError('');

    try {

      const { data } = await api.patch(
        `/crop-listings/${crop.id}`,
        changes
      );

      if (
        !data?.success ||
        data.data?.id !== crop.id
      ) {
        throw new Error(
          'Crop update could not be confirmed.'
        );
      }

      onSaved('Crop listing updated successfully.');

    } catch (err) {

      setError(getErrorMessage(err));
      setSaving(false);

    }
  }

  // ========================================
  // EDIT FORM INTERFACE
  // ========================================

  return (
    <section className="ac-card">

      <div className="ac-card-header">

        <h3>

          <Pencil size={19} className="me-2" />

          Edit crop listing

        </h3>

        <button
          type="button"
          className="ac-btn ac-btn-light ac-btn-sm"
          onClick={onCancel}
          disabled={saving}
          aria-label="Close edit form"
        >
          <X size={18} />
        </button>

      </div>

      <form
        className="ac-card-body ac-crop-form"
        onSubmit={handleSubmit}
      >

        <fieldset disabled={saving}>

          {error && (

            <div
              className="alert alert-danger"
              role="alert"
            >
              {error}
            </div>

          )}

          <div className="row g-3">

            {/* CROP TITLE */}

            <div className="col-md-6">

              <label
                htmlFor="cropTitle"
                className="form-label"
              >
                Crop title
              </label>

              <input
                id="cropTitle"
                name="title"
                className="form-control"
                value={form.title}
                onChange={handleInput}
                minLength={3}
                maxLength={150}
                required
              />

            </div>

            {/* LOCATION */}

            <div className="col-md-6">

              <label
                htmlFor="cropLocation"
                className="form-label"
              >
                Location
              </label>

              <input
                id="cropLocation"
                name="location"
                className="form-control"
                value={form.location}
                onChange={handleInput}
                minLength={3}
                maxLength={200}
                required
              />

            </div>

            {/* DESCRIPTION */}

            <div className="col-12">

              <label
                htmlFor="cropDescription"
                className="form-label"
              >
                Description
              </label>

              <textarea
                id="cropDescription"
                name="description"
                className="form-control"
                value={form.description}
                onChange={handleInput}
                rows={4}
                minLength={10}
                maxLength={2000}
                required
              />

              <div className="form-text text-end">

                {form.description.length}/2000

              </div>

            </div>

            {/* TOTAL QUANTITY */}

            <div className="col-md-4">

              <label
                htmlFor="cropQuantity"
                className="form-label"
              >
                Total quantity ({crop.unit})
              </label>

              <input
                id="cropQuantity"
                type="number"
                name="quantityListed"
                className="form-control"
                min={Math.max(1, committed)}
                max="1000000000"
                step="1"
                value={form.quantityListed}
                onChange={handleInput}
                required
              />

              <div className="form-text">

                {committed} {crop.unit} already committed

              </div>

            </div>

            {/* PRICE */}

            <div className="col-md-4">

              <label
                htmlFor="cropPrice"
                className="form-label"
              >
                Price per {crop.unit} (PKR)
              </label>

              <input
                id="cropPrice"
                type="number"
                name="pricePerUnit"
                className="form-control"
                min="0"
                max="9999999999.99"
                step="0.01"
                value={form.pricePerUnit}
                onChange={handleInput}
                required
              />

            </div>

            {/* QUALITY GRADE */}

            <div className="col-md-4">

              <label
                htmlFor="cropGrade"
                className="form-label"
              >
                Quality grade
              </label>

              <select
                id="cropGrade"
                name="qualityGrade"
                className="form-select"
                value={form.qualityGrade}
                onChange={handleInput}
                required
              >
                <option value="A">Grade A</option>
                <option value="B">Grade B</option>
                <option value="C">Grade C</option>
              </select>

            </div>

            {/* HARVEST DATE */}

            <div className="col-md-4">

              <label
                htmlFor="harvestDate"
                className="form-label"
              >
                Harvest date
              </label>

              <input
                id="harvestDate"
                type="date"
                name="harvestDate"
                className="form-control"
                value={form.harvestDate}
                onChange={handleInput}
                max={form.availableFrom || undefined}
                required={Boolean(crop.harvestDate)}
              />

            </div>

            {/* AVAILABLE FROM */}

            <div className="col-md-4">

              <label
                htmlFor="availableFrom"
                className="form-label"
              >
                Available from
              </label>

              <input
                id="availableFrom"
                type="date"
                name="availableFrom"
                className="form-control"
                value={form.availableFrom}
                onChange={handleInput}
                min={form.harvestDate || undefined}
                required
              />

            </div>

            {/* AVAILABLE UNTIL */}

            <div className="col-md-4">

              <label
                htmlFor="availableUntil"
                className="form-label"
              >
                Available until
              </label>

              <input
                id="availableUntil"
                type="date"
                name="availableUntil"
                className="form-control"
                value={form.availableUntil}
                onChange={handleInput}
                min={form.availableFrom}
                required
              />

            </div>

          </div>

          {/* SAVE BUTTONS */}

          <div className="d-flex gap-2 flex-wrap mt-4">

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
                : 'Save changes'}

            </button>

            <button
              type="button"
              className="ac-btn ac-btn-light"
              onClick={onCancel}
            >

              Cancel

            </button>

          </div>

        </fieldset>

      </form>

    </section>
  );
}

// ==========================================
// INDIVIDUAL CROP CARD COMPONENT
// ==========================================

function CropCard({
  crop,
  onEdit,
  onDeactivate,
  disabled,
  verified,
}) {

  const [expanded, setExpanded] = useState(false);

  const available =
    Number(crop.quantityAvailable);

  const total =
    Number(crop.quantityListed);

  const committed = total - available;

  const stockPercentage = total > 0
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round((available / total) * 100)
        )
      )
    : 0;

  const remainingDays = getRemainingDays(
    crop.availableUntil
  );

  const urgent =
    crop.status === 'ACTIVE' &&
    available > 0 &&
    remainingDays !== null &&
    remainingDays >= 0 &&
    remainingDays <= 3;

  const expired =
    crop.status === 'ACTIVE' &&
    remainingDays !== null &&
    remainingDays < 0;

  const inactive =
    crop.status === 'INACTIVE';

  // ========================================
  // CROP CARD INTERFACE
  // ========================================

  return (
    <article className="ac-my-crop-card">

      {/* CROP HEADER */}

      <div className="ac-my-crop-header">

        <div className="ac-my-crop-icon">

          <Wheat size={27} />

        </div>

        <StatusBadge status={crop.status} />

      </div>

      {/* CROP NAME */}

      <h4 className="ac-my-crop-title">

        {crop.title}

      </h4>

      <div className="ac-my-crop-category">

        {crop.category?.name || 'Crop'}

        {' · '}

        Grade {crop.qualityGrade}

      </div>

      {/* PRICE */}

      <div className="ac-my-crop-price">

        {formatPrice(crop.pricePerUnit)}

        <span>
          {' '}/ {crop.unit}
        </span>

      </div>

      {/* LOCATION */}

      <div className="ac-my-crop-location">

        <MapPin size={15} />

        <span>{crop.location}</span>

      </div>

      {/* STOCK INFORMATION */}

      <div className="ac-my-crop-stock">

        <div className="d-flex justify-content-between gap-2 mb-2">

          <span className="ac-text-muted ac-text-small">

            Available stock

          </span>

          <strong>

            {available.toLocaleString('en-PK')}
            {' '}
            {crop.unit}

          </strong>

        </div>

        {/* STOCK PROGRESS BAR */}

        <div
          className="ac-my-crop-progress"
          role="progressbar"
          aria-valuenow={stockPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Available stock percentage"
        >

          <div
            className="ac-my-crop-progress-fill"
            style={{
              width: `${stockPercentage}%`,

              background:
                stockPercentage <= 20
                  ? '#dc3545'
                  : stockPercentage <= 50
                    ? '#e59b21'
                    : '#17683d',
            }}
          />

        </div>

        <div className="d-flex justify-content-between mt-2">

          <small className="text-muted">

            {stockPercentage}% remaining

          </small>

          <small className="text-muted">

            Total {total.toLocaleString('en-PK')}
            {' '}
            {crop.unit}

          </small>

        </div>

      </div>

      {/* AVAILABILITY DATE */}

      <div className="ac-my-crop-date">

        <CalendarDays size={16} />

        Available until
        {' '}
        {formatDate(crop.availableUntil)}

      </div>

      {/* URGENT CROP ALERT */}

      {urgent && (

        <div className="ac-my-crop-warning">

          <AlertTriangle
            size={16}
            className="flex-shrink-0"
          />

          <span>

            {remainingDays === 0
              ? 'Availability ends today.'
              : `${remainingDays} day(s) remaining to sell this crop.`}

          </span>

        </div>

      )}

      {/* EXPIRED LISTING */}

      {expired && (

        <div className="ac-my-crop-expired">

          <AlertTriangle
            size={16}
            className="flex-shrink-0"
          />

          Availability period has ended.

        </div>

      )}

      {/* EXPANDED INFORMATION */}

      {expanded && (

        <div className="ac-my-crop-details">

          <div className="mb-3">

            <div className="ac-text-muted ac-text-small mb-1">

              Description

            </div>

            <div
              className="ac-wrap-text"
              style={{
                whiteSpace: 'pre-wrap',
              }}
            >

              {crop.description}

            </div>

          </div>

          <div className="ac-grid ac-grid-2">

            <CropField
              label="Total listed"
              value={`${total} ${crop.unit}`}
            />

            <CropField
              label="Committed stock"
              value={`${committed} ${crop.unit}`}
            />

            <CropField
              label="Harvest date"
              value={formatDate(crop.harvestDate)}
            />

            <CropField
              label="Available from"
              value={formatDate(crop.availableFrom)}
            />

            <CropField
              label="Quality grade"
              value={crop.qualityGrade}
            />

            <CropField
              label="Created"
              value={formatDate(crop.createdAt)}
            />

          </div>

        </div>

      )}

      {/* ACTION BUTTONS */}

      <div className="ac-my-crop-actions">

        <button
          type="button"
          className="ac-btn ac-btn-light ac-btn-sm"
          aria-expanded={expanded}
          onClick={() =>
            setExpanded((previous) => !previous)
          }
        >

          <Eye size={15} />

          {expanded ? 'Hide' : 'Details'}

        </button>

        {!inactive && verified && (

          <button
            type="button"
            className="ac-btn ac-btn-primary ac-btn-sm"
            onClick={() => onEdit(crop)}
            disabled={disabled}
          >

            <Pencil size={15} />

            Edit

          </button>

        )}

        {!inactive && (

          <button
            type="button"
            className="ac-btn ac-btn-danger-outline ac-btn-sm"
            onClick={() => onDeactivate(crop)}
            disabled={disabled}
          >

            <Power size={15} />

            Deactivate

          </button>

        )}

      </div>

    </article>
  );
}

// ==========================================
// MAIN MY CROPS COMPONENT
// ==========================================

export default function MyCrops() {

  // ========================================
  // DATA STATES
  // ========================================

  const [crops, setCrops] = useState([]);

  const [profile, setProfile] = useState(null);

  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [revision, setRevision] = useState(0);

  // ========================================
  // STATISTICS STATES
  // ========================================

  const [statistics, setStatistics] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    soldOut: 0,
  });

  // ========================================
  // SEARCH AND FILTER STATES
  // ========================================

  const [search, setSearch] = useState('');

  const [status, setStatus] = useState('');

  const [query, setQuery] = useState({
    page: 1,
  });

  // ========================================
  // INTERACTION STATES
  // ========================================

  const [editing, setEditing] = useState(null);

  const [target, setTarget] = useState(null);

  // ========================================
  // FETCH FARMER CROPS
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    async function loadCrops() {

      setLoading(true);
      setError('');

      try {

        const profileRequest = api.get(
          '/crop-listings/farmer-profile/me',
          { signal }
        ).catch((err) => {

          if (err.response?.status === 404) {
            return { data: null };
          }

          throw err;
        });

        const [
          cropsResponse,
          totalResponse,
          activeResponse,
          inactiveResponse,
          soldOutResponse,
          profileResponse,
        ] = await Promise.all([

          // FILTERED CROPS

          api.get(ENDPOINT, {
            params: {
              ...query,
              limit: PAGE_SIZE,
            },
            signal,
          }),

          // TOTAL CROPS

          api.get(ENDPOINT, {
            params: {
              page: 1,
              limit: 1,
            },
            signal,
          }),

          // ACTIVE CROPS

          api.get(ENDPOINT, {
            params: {
              page: 1,
              limit: 1,
              status: 'ACTIVE',
            },
            signal,
          }),

          // INACTIVE CROPS

          api.get(ENDPOINT, {
            params: {
              page: 1,
              limit: 1,
              status: 'INACTIVE',
            },
            signal,
          }),

          // SOLD OUT CROPS

          api.get(ENDPOINT, {
            params: {
              page: 1,
              limit: 1,
              status: 'SOLD_OUT',
            },
            signal,
          }),

          // FARMER PROFILE

          profileRequest,

        ]);

        if (signal.aborted) return;

        const responses = [
          cropsResponse,
          totalResponse,
          activeResponse,
          inactiveResponse,
          soldOutResponse,
        ];

        if (
          responses.some(
            (response) =>
              !Array.isArray(response.data?.data) ||
              !Number.isInteger(response.data?.total)
          )
        ) {
          throw new Error(
            'Unexpected crop listings response.'
          );
        }

        const lastPage = Math.max(
          1,
          Math.ceil(
            cropsResponse.data.total / PAGE_SIZE
          )
        );

        if (query.page > lastPage) {

          setQuery({
            ...query,
            page: lastPage,
          });

          return;
        }

        setCrops(cropsResponse.data.data);

        setTotal(cropsResponse.data.total);

        setProfile(profileResponse.data);

        setStatistics({
          total: totalResponse.data.total,
          active: activeResponse.data.total,
          inactive: inactiveResponse.data.total,
          soldOut: soldOutResponse.data.total,
        });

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

    loadCrops();

    return () => controller.abort();

  }, [query, revision]);

  // ========================================
  // REFRESH CROPS
  // ========================================

  function refresh() {

    setRevision(
      (previous) => previous + 1
    );

  }

  // ========================================
  // SEARCH CROPS
  // ========================================

  function handleSearch(event) {

    event.preventDefault();

    const nextQuery = {
      page: 1,
    };

    if (search.trim()) {
      nextQuery.search = search.trim();
    }

    if (status) {
      nextQuery.status = status;
    }

    setQuery(nextQuery);

  }

  // ========================================
  // RESET FILTERS
  // ========================================

  function resetFilters() {

    setSearch('');

    setStatus('');

    setQuery({
      page: 1,
    });

  }

  // ========================================
  // OPEN EDIT FORM
  // ========================================

  function openEdit(crop) {

    setSuccess('');

    setEditing(crop);

    requestAnimationFrame(() => {

      document
        .getElementById('edit-crop-section')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });

    });

  }

  // ========================================
  // HANDLE SUCCESSFUL UPDATE
  // ========================================

  function handleSaved(message) {

    setEditing(null);

    setTarget(null);

    setSuccess(message);

    refresh();

  }

  // ========================================
  // DEACTIVATE CROP
  // ========================================

  async function deactivateCrop() {

    if (!target) return;

    try {

      const { data } = await api.delete(
        `/crop-listings/${target.id}`
      );

      if (
        !data?.success ||
        data.id !== target.id
      ) {
        throw new Error(
          'Crop deactivation could not be confirmed.'
        );
      }

      handleSaved(
        'Crop listing deactivated successfully.'
      );

    } catch (err) {

      throw new Error(
        getErrorMessage(err)
      );

    }

  }

  const verified =
    profile?.verificationStatus === 'APPROVED';

  const addCropAvailable =
    AVAILABLE_ROUTES.includes('/farmer/add-crop');

  const filtered =
    Boolean(query.search || query.status);

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-my-crops-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0,1fr));
          gap: 20px;
        }

        .ac-my-crop-card {
          display: flex;
          flex-direction: column;
          background: #ffffff;
          border: 1px solid #e0e9e2;
          border-radius: 18px;
          padding: 22px;
          min-width: 0;
          box-shadow: 0 3px 10px rgba(17,66,38,0.03);
          transition:
            transform 0.2s ease,
            box-shadow 0.2s ease;
        }

        .ac-my-crop-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(17,66,38,0.08);
        }

        .ac-my-crop-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .ac-my-crop-icon {
          width: 52px;
          height: 52px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 15px;
          background: #edf7ef;
          color: #17683d;
        }

        .ac-my-crop-title {
          color: #173d29;
          font-size: 18px;
          font-weight: 700;
          margin-bottom: 6px;
          overflow-wrap: anywhere;
        }

        .ac-my-crop-category {
          color: #6b7d71;
          font-size: 13px;
          margin-bottom: 14px;
        }

        .ac-my-crop-price {
          font-size: 21px;
          font-weight: 700;
          color: #17683d;
          margin-bottom: 12px;
          overflow-wrap: anywhere;
        }

        .ac-my-crop-price span {
          font-size: 13px;
          color: #718077;
          font-weight: 500;
        }

        .ac-my-crop-location,
        .ac-my-crop-date {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #64776a;
          font-size: 13px;
          margin-bottom: 15px;
          overflow-wrap: anywhere;
        }

        .ac-my-crop-location svg,
        .ac-my-crop-date svg {
          flex-shrink: 0;
        }

        .ac-my-crop-stock {
          background: #f6f9f6;
          border-radius: 12px;
          padding: 15px;
          margin-bottom: 16px;
          font-size: 13px;
        }

        .ac-my-crop-progress {
          height: 8px;
          background: #e1eae3;
          border-radius: 20px;
          overflow: hidden;
        }

        .ac-my-crop-progress-fill {
          height: 100%;
          border-radius: 20px;
          transition: width 0.4s ease;
        }

        .ac-my-crop-warning,
        .ac-my-crop-expired {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px;
          border-radius: 10px;
          font-size: 12px;
          margin-bottom: 15px;
          line-height: 1.5;
        }

        .ac-my-crop-warning {
          color: #92580b;
          background: #fff6e6;
          border: 1px solid #f1dfb8;
        }

        .ac-my-crop-expired {
          color: #b4232c;
          background: #fff0f0;
          border: 1px solid #f1cece;
        }

        .ac-my-crop-details {
          background: #f7faf8;
          padding: 15px;
          border-radius: 12px;
          margin-bottom: 15px;
          font-size: 13px;
          line-height: 1.7;
        }

        .ac-my-crop-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          border-top: 1px solid #edf1ee;
          padding-top: 16px;
          margin-top: auto;
        }

        .ac-crop-form .form-label {
          color: #244733;
          font-size: 14px;
          font-weight: 600;
        }

        .ac-crop-form .form-control,
        .ac-crop-form .form-select {
          border-radius: 10px;
          padding: 12px 14px;
          border-color: #d9e4dc;
          font-size: 14px;
        }

        .ac-crop-form .form-control:focus,
        .ac-crop-form .form-select:focus {
          border-color: #17683d;
          box-shadow: 0 0 0 3px
            rgba(23,104,61,0.10);
        }

        #edit-crop-section {
          scroll-margin-top: 100px;
        }

        @media (max-width: 1200px) {
          .ac-my-crops-grid {
            grid-template-columns: repeat(2, minmax(0,1fr));
          }
        }

        @media (max-width: 700px) {
          .ac-my-crops-grid {
            grid-template-columns: 1fr;
          }

          .ac-my-crop-card {
            padding: 18px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-my-crop-card {
            transition: none;
          }

          .ac-my-crop-card:hover {
            transform: none;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="My crops"
        description="Manage your crop listings, available stock, prices and selling periods."
        icon={Wheat}
        actions={
          <div className="d-flex gap-2 flex-wrap">

            <button
              type="button"
              className="ac-btn ac-btn-secondary"
              onClick={refresh}
              disabled={loading || !!editing}
            >

              <RefreshCw
                size={16}
                className={loading ? 'ac-spin' : ''}
              />

              Refresh

            </button>

            {verified && addCropAvailable && !editing && (

              <Link
                to="/farmer/add-crop"
                className="ac-btn ac-btn-primary"
              >

                <PlusCircle size={17} />

                Add crop

              </Link>

            )}

          </div>
        }
      />

      {/* VERIFICATION WARNING */}

      {!loading && !error && !verified && (

        <div className="alert alert-warning d-flex align-items-center justify-content-between flex-wrap gap-3">

          <div className="d-flex align-items-center gap-2">

            <ShieldCheck
              size={21}
              className="flex-shrink-0"
            />

            <span>

              Your farm must be verified before
              publishing or editing crop listings.

            </span>

          </div>

          <Link
            to="/farmer/farm-profile"
            className="ac-btn ac-btn-light ac-btn-sm"
          >

            Farmer profile

            <ArrowRight size={15} />

          </Link>

        </div>

      )}

      {/* CROP STATISTICS */}

      {!error && (

        <div className="ac-grid ac-grid-4">

          <StatCard
            title="Total crops"
            value={statistics.total}
            icon={Package}
            color="blue"
            description="All your listings"
            loading={loading}
          />

          <StatCard
            title="Active crops"
            value={statistics.active}
            icon={Leaf}
            color="green"
            description="Listings with active status"
            loading={loading}
          />

          <StatCard
            title="Sold out"
            value={statistics.soldOut}
            icon={ShoppingCart}
            color="purple"
            description="No available stock"
            loading={loading}
          />

          <StatCard
            title="Inactive crops"
            value={statistics.inactive}
            icon={CircleX}
            color="red"
            description="Deactivated listings"
            loading={loading}
          />

        </div>

      )}

      {/* EDIT CROP FORM */}

      {editing && (

        <div id="edit-crop-section">

          <EditCropForm
            key={editing.id}
            crop={editing}
            onCancel={() => setEditing(null)}
            onSaved={handleSaved}
          />

        </div>

      )}

      {/* SEARCH AND FILTER TOOLBAR */}

      <section className="ac-card ac-card-body">

        <form onSubmit={handleSearch}>

          <fieldset
            className="d-flex flex-wrap gap-2"
            disabled={loading || !!editing}
          >

            <input
              type="search"
              className="form-control flex-grow-1 w-auto"
              placeholder="Search your crops by name"
              aria-label="Search crops by name"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              maxLength={150}
            />

            <select
              className="ac-filter-select"
              aria-label="Filter by crop status"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value)
              }
            >

              <option value="">
                All statuses
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="SOLD_OUT">
                Sold out
              </option>

              <option value="INACTIVE">
                Inactive
              </option>

            </select>

            <button
              type="submit"
              className="ac-btn ac-btn-primary"
            >

              <Search size={16} />

              Search

            </button>

            <button
              type="button"
              className="ac-btn ac-btn-light"
              onClick={resetFilters}
            >

              Reset

            </button>

          </fieldset>

        </form>

      </section>

      {/* LOADING AND ERROR STATES */}

      {loading ? (

        <LoadingSpinner
          message="Loading your crops..."
        />

      ) : error ? (

        <ErrorMessage
          message={error}
          onRetry={refresh}
        />

      ) : !crops.length ? (

        <section className="ac-card ac-card-body">

          <EmptyState
            icon={Wheat}
            title={
              filtered
                ? 'No matching crops'
                : 'No crops listed yet'
            }
            description={
              filtered
                ? 'Try another crop name or clear the filters.'
                : verified
                  ? 'Your published agricultural products will appear here.'
                  : 'Complete your farmer verification before publishing crops.'
            }
            actionLabel={
              filtered
                ? 'Clear filters'
                : undefined
            }
            onAction={
              filtered
                ? resetFilters
                : undefined
            }
          />

          {!filtered &&
            verified &&
            addCropAvailable && (

            <div className="text-center mt-3">

              <Link
                to="/farmer/add-crop"
                className="ac-btn ac-btn-primary"
              >

                <PlusCircle size={17} />

                Add your first crop

              </Link>

            </div>

          )}

        </section>

      ) : (

        <>

          {/* RECORD COUNT */}

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">

            <h5 className="fw-semibold mb-0">

              <CircleCheck
                size={19}
                className="me-2 text-success"
              />

              Your crop listings

            </h5>

            <span className="ac-text-muted ac-text-small">

              {total}
              {' '}
              {total === 1 ? 'listing' : 'listings'}

            </span>

          </div>

          {/* CROP CARDS */}

          <div className="ac-my-crops-grid">

            {crops.map((crop) => (

              <CropCard
                key={crop.id}
                crop={crop}
                verified={verified}
                disabled={!!editing || !!target}
                onEdit={openEdit}
                onDeactivate={(selectedCrop) => {

                  setSuccess('');

                  setTarget(selectedCrop);

                }}
              />

            ))}

          </div>

          {/* PAGINATION */}

          {!editing && (

            <Pagination
              currentPage={query.page}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={(page) =>
                setQuery((previous) => ({
                  ...previous,
                  page,
                }))
              }
            />

          )}

        </>

      )}

      {/* DEACTIVATION CONFIRMATION */}

      {target && (

        <ConfirmDialog
          open
          title="Deactivate crop listing?"
          message={
            `"${target.title}" will be removed from the marketplace. Existing order records will be preserved. The current system cannot reactivate this listing.`
          }
          confirmText="Deactivate"
          variant="danger"
          onCancel={() => setTarget(null)}
          onConfirm={deactivateCrop}
        />

      )}

      {/* SUCCESS NOTIFICATION */}

      <SuccessToast
        message={success}
        onClose={() => setSuccess('')}
      />

    </div>
  );
}