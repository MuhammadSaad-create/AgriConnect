import {
  useEffect,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  Wheat,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  CalendarDays,
  Package,
  Leaf,
  Eye,
  Send,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  Tractor,
  Wallet,
  Info,
  ClipboardList,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  ConfirmDialog,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// MEASUREMENT UNITS
// ==========================================

const UNITS = [
  {
    value: 'KG',
    label: 'Kilogram (KG)',
  },
  {
    value: 'GRAM',
    label: 'Gram',
  },
  {
    value: 'TON',
    label: 'Ton',
  },
  {
    value: 'MAUND',
    label: 'Maund',
  },
];

// ==========================================
// QUALITY GRADES
// ==========================================

const GRADES = [
  {
    value: 'A',
    label: 'Grade A',
  },
  {
    value: 'B',
    label: 'Grade B',
  },
  {
    value: 'C',
    label: 'Grade C',
  },
];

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
// FORMAT DATE
// ==========================================

function formatDate(value) {
  if (!value) return 'Not selected';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not selected';
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// FORMAT PRICE
// ==========================================

function formatPrice(value) {
  if (value === '' || value === null) {
    return 'PKR 0.00';
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return 'PKR 0.00';
  }

  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ==========================================
// CALCULATE TOTAL LISTING VALUE
// ==========================================

function calculateTotal(quantity, price) {

  if (
    !/^\d{1,10}$/.test(quantity) ||
    !/^\d{1,10}(\.\d{1,2})?$/.test(price)
  ) {
    return 'PKR 0.00';
  }

  const [whole, decimal = ''] =
    price.split('.');

  const paisa =
    BigInt(whole) * 100n +
    BigInt(decimal.padEnd(2, '0'));

  const total = BigInt(quantity) * paisa;

  return (
    'PKR ' +
    (total / 100n).toLocaleString('en-PK') +
    '.' +
    (total % 100n)
      .toString()
      .padStart(2, '0')
  );
}

// ==========================================
// EMPTY FORM
// ==========================================

function createEmptyForm(location = '') {
  return {
    categoryId: '',
    title: '',
    description: '',
    quantityListed: '',
    unit: 'KG',
    pricePerUnit: '',
    qualityGrade: 'A',
    location,
    harvestDate: '',
    availableFrom: getToday(),
    availableUntil: '',
  };
}

// ==========================================
// REUSABLE FORM ERROR
// ==========================================

function FieldError({ message }) {
  if (!message) return null;

  return (
    <div className="invalid-feedback d-block">
      {message}
    </div>
  );
}

// ==========================================
// LIVE CROP PREVIEW COMPONENT
// ==========================================

function CropPreview({
  form,
  category,
  profile,
}) {

  const totalValue = calculateTotal(
    form.quantityListed,
    form.pricePerUnit
  );

  return (
    <section className="ac-card ac-add-preview">

      <div className="ac-card-header">

        <h3>

          <Eye
            size={19}
            className="me-2"
          />

          Live preview

        </h3>

      </div>

      <div className="ac-card-body">

        {/* PREVIEW BANNER */}

        <div className="ac-add-preview-banner">

          <Wheat
            size={65}
            strokeWidth={1.5}
          />

          <span className="ac-add-preview-grade">

            Grade {form.qualityGrade}

          </span>

        </div>

        {/* CROP INFORMATION */}

        <div className="ac-add-preview-category">

          {category?.name || 'Crop category'}

        </div>

        <h4 className="ac-add-preview-title">

          {form.title.trim() || 'Your crop title'}

        </h4>

        <div className="ac-add-preview-price">

          {formatPrice(form.pricePerUnit)}

          <span>
            {' '}/ {form.unit}
          </span>

        </div>

        <p className="ac-add-preview-description">

          {form.description.trim() ||
            'Your crop description will appear here.'}

        </p>

        {/* FARM INFORMATION */}

        <div className="ac-add-preview-row">

          <Tractor size={17} />

          <span>

            {profile?.farmName || 'Your farm'}

          </span>

        </div>

        <div className="ac-add-preview-row">

          <MapPin size={17} />

          <span>

            {form.location.trim() ||
              'Farm location'}

          </span>

        </div>

        <div className="ac-add-preview-row">

          <Package size={17} />

          <span>

            {Number(
              form.quantityListed || 0
            ).toLocaleString('en-PK')}

            {' '}

            {form.unit} available

          </span>

        </div>

        <div className="ac-add-preview-row">

          <CalendarDays size={17} />

          <span>

            Available from
            {' '}
            {formatDate(form.availableFrom)}

          </span>

        </div>

        <div className="ac-add-preview-row">

          <CalendarDays size={17} />

          <span>

            Available until
            {' '}
            {formatDate(form.availableUntil)}

          </span>

        </div>

        {/* TOTAL VALUE */}

        <div className="ac-add-total">

          <div className="d-flex align-items-center gap-2">

            <Wallet size={18} />

            <span>
              Total listing value
            </span>

          </div>

          <strong>

            {totalValue}

          </strong>

          <small>

            Estimated value if all listed stock
            is sold at the selected price.

          </small>

        </div>

      </div>

    </section>
  );
}

// ==========================================
// MAIN ADD CROP COMPONENT
// ==========================================

export default function AddCrop() {

  // ========================================
  // DATA STATES
  // ========================================

  const [profile, setProfile] =
    useState(null);

  const [categories, setCategories] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const [revision, setRevision] =
    useState(0);

  // ========================================
  // FORM STATES
  // ========================================

  const [form, setForm] =
    useState(() => createEmptyForm());

  const [fieldErrors, setFieldErrors] =
    useState({});

  const [saving, setSaving] =
    useState(false);

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  const [publishedCrop, setPublishedCrop] =
    useState(null);

  // ========================================
  // FETCH PROFILE AND CATEGORIES
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    async function loadData() {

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
          profileResponse,
          categoryResponse,
        ] = await Promise.all([

          profileRequest,

          api.get('/crop-categories', {
            signal,
          }),

        ]);

        if (signal.aborted) return;

        if (!Array.isArray(categoryResponse.data)) {
          throw new Error(
            'Unexpected crop categories response.'
          );
        }

        const farmerProfile =
          profileResponse.data;

        const activeCategories =
          categoryResponse.data.filter(
            (category) => category.active
          );

        setProfile(farmerProfile);

        setCategories(activeCategories);

        // Automatically use farm location.

        setForm((previous) => ({
          ...previous,

          location:
            previous.location ||
            farmerProfile?.location ||
            '',

          categoryId:
            activeCategories.some(
              (category) =>
                category.id === previous.categoryId
            )
              ? previous.categoryId
              : '',
        }));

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

  }, [revision]);

  // ========================================
  // REFRESH DATA
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // SELECTED CATEGORY
  // ========================================

  const selectedCategory = categories.find(
    (category) =>
      category.id === form.categoryId
  );

  // ========================================
  // HANDLE FORM INPUT
  // ========================================

  function handleInput(event) {

    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFieldErrors((previous) => ({
      ...previous,
      [name]: '',
    }));

  }

  // ========================================
  // VALIDATE CROP FORM
  // ========================================

  function validateForm() {

    const errors = {};

    const title = form.title.trim();

    const description = form.description.trim();

    const location = form.location.trim();

    const quantity = Number(form.quantityListed);

    const price = Number(form.pricePerUnit);

    // CATEGORY VALIDATION

    if (!selectedCategory) {
      errors.categoryId =
        'Select an active crop category.';
    }

    // TITLE VALIDATION

    if (!title) {

      errors.title =
        'Crop title is required.';

    } else if (
      title.length < 3 ||
      title.length > 150
    ) {

      errors.title =
        'Crop title must contain 3 to 150 characters.';

    }

    // DESCRIPTION VALIDATION

    if (!description) {

      errors.description =
        'Crop description is required.';

    } else if (
      description.length < 10 ||
      description.length > 2000
    ) {

      errors.description =
        'Description must contain 10 to 2000 characters.';

    }

    // QUANTITY VALIDATION

    if (
      !/^\d{1,10}$/.test(form.quantityListed) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 1000000000
    ) {

      errors.quantityListed =
        'Enter a whole-number quantity between 1 and 1,000,000,000.';

    }

    // UNIT VALIDATION

    if (
      !UNITS.some(
        (unit) => unit.value === form.unit
      )
    ) {

      errors.unit =
        'Select a valid measurement unit.';

    }

    // PRICE VALIDATION

    if (
      !/^\d{1,10}(\.\d{1,2})?$/.test(
        form.pricePerUnit
      ) ||
      !Number.isFinite(price) ||
      price < 0 ||
      price > 9999999999.99
    ) {

      errors.pricePerUnit =
        'Enter a valid non-negative price with up to two decimal places.';

    }

    // QUALITY GRADE

    if (
      !GRADES.some(
        (grade) =>
          grade.value === form.qualityGrade
      )
    ) {

      errors.qualityGrade =
        'Select a valid quality grade.';

    }

    // LOCATION VALIDATION

    if (!location) {

      errors.location =
        'Crop location is required.';

    } else if (
      location.length < 3 ||
      location.length > 200
    ) {

      errors.location =
        'Location must contain 3 to 200 characters.';

    }

    // AVAILABILITY START DATE

    if (!form.availableFrom) {

      errors.availableFrom =
        'Select the availability start date.';

    }

    // AVAILABILITY END DATE

    if (!form.availableUntil) {

      errors.availableUntil =
        'Select the availability end date.';

    } else if (
      form.availableUntil < getToday()
    ) {

      errors.availableUntil =
        'Cannot publish an expired crop listing.';

    } else if (
      form.availableFrom &&
      form.availableUntil < form.availableFrom
    ) {

      errors.availableUntil =
        'End date cannot be before the start date.';

    }

    // HARVEST DATE VALIDATION

    if (
      form.harvestDate &&
      form.availableFrom &&
      form.harvestDate > form.availableFrom
    ) {

      errors.harvestDate =
        'Harvest date cannot be after availability begins.';

    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;

  }

  // ========================================
  // HANDLE FORM SUBMISSION
  // ========================================

  function handleSubmit(event) {

    event.preventDefault();

    if (
      saving ||
      profile?.verificationStatus !== 'APPROVED'
    ) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    setConfirmOpen(true);

  }

  // ========================================
  // PUBLISH CROP
  // ========================================

  async function publishCrop() {

    if (saving) return;

    setSaving(true);
    setSuccess('');

    try {

      const payload = {

        categoryId: form.categoryId,

        title: form.title.trim(),

        description: form.description.trim(),

        quantityListed:
          Number(form.quantityListed),

        unit: form.unit,

        pricePerUnit:
          Number(form.pricePerUnit),

        qualityGrade: form.qualityGrade,

        location: form.location.trim(),

        availableFrom: form.availableFrom,

        availableUntil: form.availableUntil,

      };

      // Harvest date is optional.

      if (form.harvestDate) {
        payload.harvestDate = form.harvestDate;
      }

      const { data } = await api.post(
        '/crop-listings',
        payload
      );

      if (
        !data?.id ||
        data.status !== 'ACTIVE'
      ) {
        throw new Error(
          'Crop creation could not be confirmed. Check My Crops before submitting again.'
        );
      }

      setPublishedCrop(data);

      setConfirmOpen(false);

      setSuccess(
        'Crop listing created successfully.'
      );

      setFieldErrors({});

      setForm(
        createEmptyForm(profile?.location || '')
      );

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });

    } catch (err) {

      throw new Error(
        getErrorMessage(err)
      );

    } finally {

      setSaving(false);

    }

  }

  // ========================================
  // RESET FORM
  // ========================================

  function resetForm() {

    setForm(
      createEmptyForm(profile?.location || '')
    );

    setFieldErrors({});

    setSuccess('');

  }

  // ========================================
  // CREATE ANOTHER LISTING
  // ========================================

  function addAnother() {

    setPublishedCrop(null);

    resetForm();

    refresh();

  }

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading) {
    return (
      <LoadingSpinner
        message="Preparing crop registration form..."
      />
    );
  }

  // ========================================
  // ERROR STATE
  // ========================================

  if (error) {
    return (
      <div className="ac-page">

        <ErrorMessage
          message={error}
          onRetry={refresh}
        />

      </div>
    );
  }

  // ========================================
  // FARM VERIFICATION REQUIRED
  // ========================================

  if (
    !profile ||
    profile.verificationStatus !== 'APPROVED'
  ) {
    return (
      <div className="ac-page">

        <PageHeader
          title="Add crop"
          description="Publish agricultural products on the marketplace."
          icon={PlusCircle}
        />

        <section className="ac-card">

          <div className="ac-card-body text-center py-5">

            <AlertTriangle
              size={55}
              color="#d97706"
              className="mb-3"
            />

            <h3 className="fw-bold mb-3">

              Farmer verification required

            </h3>

            <p className="ac-text-muted mb-4">

              {!profile
                ? 'Create your farm profile before publishing crops.'
                : profile.verificationStatus === 'PENDING'
                  ? 'Your farmer profile is awaiting administrator approval.'
                  : 'Your farm is not approved. Contact the administrator for assistance.'}

            </p>

            <div className="d-flex justify-content-center gap-2 flex-wrap">

              <Link
                to="/farmer/farm-profile"
                className="ac-btn ac-btn-primary"
              >

                <Tractor size={17} />

                Farmer profile

              </Link>

              <button
                type="button"
                className="ac-btn ac-btn-secondary"
                onClick={refresh}
              >

                <RefreshCw size={16} />

                Refresh status

              </button>

            </div>

          </div>

        </section>

      </div>
    );
  }

  // ========================================
  // SUCCESSFUL PUBLICATION SCREEN
  // ========================================

  if (publishedCrop) {
    return (
      <div className="ac-page">

        <section className="ac-card">

          <div className="ac-card-body text-center py-5">

            <div
              style={{
                width: '90px',
                height: '90px',
                borderRadius: '50%',
                background: '#e6f6eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 24px',
              }}
            >

              <CheckCircle2
                size={48}
                color="#17683d"
              />

            </div>

            <h2 className="fw-bold mb-3">

              Crop published successfully!

            </h2>

            <p className="ac-text-muted mb-4">

              Your agricultural product has been
              registered successfully.

            </p>

            <div
              className="mx-auto text-start p-4 mb-4"
              style={{
                maxWidth: '520px',
                background: '#f3f8f4',
                border: '1px solid #dcebe0',
                borderRadius: '16px',
              }}
            >

              <h5 className="fw-semibold mb-3">

                {publishedCrop.title}

              </h5>

              <p>

                <strong>Quantity</strong>

                {' — '}

                {publishedCrop.quantityAvailable}
                {' '}
                {publishedCrop.unit}

              </p>

              <p>

                <strong>Price</strong>

                {' — '}

                {formatPrice(
                  publishedCrop.pricePerUnit
                )}

                {' / '}

                {publishedCrop.unit}

              </p>

              <p>

                <strong>Location</strong>

                {' — '}

                {publishedCrop.location}

              </p>

              <p>

                <strong>Available from</strong>

                {' — '}

                {formatDate(
                  publishedCrop.availableFrom
                )}

              </p>

              <p className="mb-0">

                <strong>Available until</strong>

                {' — '}

                {formatDate(
                  publishedCrop.availableUntil
                )}

              </p>

            </div>

            {publishedCrop.availableFrom > getToday() && (

              <div className="alert alert-info mx-auto mb-4"
                style={{ maxWidth: '520px' }}
              >

                This listing is scheduled to become
                visible to buyers when its availability
                period begins.

              </div>

            )}

            <div className="d-flex justify-content-center gap-2 flex-wrap">

              <Link
                to="/farmer/crops"
                className="ac-btn ac-btn-primary"
              >

                <Wheat size={17} />

                View my crops

                <ArrowRight size={16} />

              </Link>

              <button
                type="button"
                className="ac-btn ac-btn-secondary"
                onClick={addAnother}
              >

                <PlusCircle size={17} />

                Add another crop

              </button>

            </div>

          </div>

        </section>

        <SuccessToast
          message={success}
          onClose={() => setSuccess('')}
        />

      </div>
    );
  }

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-add-layout {
          display: grid;
          grid-template-columns:
            minmax(0, 1.7fr)
            minmax(280px, 1fr);
          gap: 24px;
          align-items: start;
        }

        .ac-add-form {
          min-width: 0;
        }

        .ac-add-form .form-label {
          font-size: 14px;
          font-weight: 600;
          color: #244733;
        }

        .ac-add-form .form-control,
        .ac-add-form .form-select {
          border-radius: 10px;
          padding: 12px 14px;
          border-color: #d9e4dc;
          font-size: 14px;
        }

        .ac-add-form .form-control:focus,
        .ac-add-form .form-select:focus {
          border-color: #17683d;
          box-shadow: 0 0 0 3px
            rgba(23,104,61,0.10);
        }

        .ac-add-form .is-invalid {
          border-color: #dc3545;
        }

        .ac-add-section-title {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 16px;
          font-weight: 600;
          color: #173d29;
          margin-bottom: 20px;
        }

        .ac-add-verified {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #edf7ef;
          border: 1px solid #d4e9d9;
          border-radius: 14px;
          padding: 16px 20px;
          font-size: 14px;
          color: #17683d;
          overflow-wrap: anywhere;
        }

        .ac-add-preview {
          position: sticky;
          top: 100px;
          min-width: 0;
        }

        .ac-add-preview-banner {
          height: 155px;
          background: linear-gradient(
            125deg,
            #0b3c28,
            #17683d
          );
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #d5f58d;
          position: relative;
          margin-bottom: 20px;
        }

        .ac-add-preview-grade {
          position: absolute;
          top: 14px;
          right: 14px;
          background: #d5f58d;
          color: #173d29;
          border-radius: 20px;
          padding: 6px 12px;
          font-weight: 600;
          font-size: 12px;
        }

        .ac-add-preview-category {
          color: #17683d;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 7px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          overflow-wrap: anywhere;
        }

        .ac-add-preview-title {
          font-size: 20px;
          font-weight: 700;
          color: #173d29;
          margin-bottom: 13px;
          overflow-wrap: anywhere;
        }

        .ac-add-preview-price {
          font-size: 23px;
          font-weight: 700;
          color: #17683d;
          margin-bottom: 13px;
          overflow-wrap: anywhere;
        }

        .ac-add-preview-price span {
          font-size: 13px;
          color: #738379;
          font-weight: 500;
        }

        .ac-add-preview-description {
          font-size: 14px;
          line-height: 1.7;
          color: #67796d;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
          max-height: 180px;
          overflow-y: auto;
          margin-bottom: 20px;
        }

        .ac-add-preview-row {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 13px;
          color: #52675a;
          margin-bottom: 13px;
          overflow-wrap: anywhere;
        }

        .ac-add-preview-row svg {
          color: #17683d;
          flex-shrink: 0;
        }

        .ac-add-total {
          border-radius: 14px;
          padding: 18px;
          margin-top: 20px;
          background: #edf7ef;
          border: 1px solid #dbece0;
          color: #17683d;
        }

        .ac-add-total strong {
          display: block;
          font-size: 23px;
          font-weight: 700;
          margin: 9px 0;
          overflow-wrap: anywhere;
        }

        .ac-add-total small {
          display: block;
          font-size: 12px;
          line-height: 1.6;
          color: #617668;
        }

        .ac-add-notice {
          display: flex;
          gap: 12px;
          align-items: flex-start;
          padding: 16px;
          border-radius: 12px;
          background: #edf6ff;
          border: 1px solid #d8e9fb;
          color: #285984;
          font-size: 13px;
          line-height: 1.7;
        }

        @media (max-width: 1100px) {
          .ac-add-layout {
            grid-template-columns: 1fr;
          }

          .ac-add-preview {
            position: static;
          }
        }

        @media (max-width: 768px) {
          .ac-add-preview-banner {
            height: 130px;
          }

          .ac-add-preview-title {
            font-size: 18px;
          }

          .ac-add-total strong {
            font-size: 20px;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Add crop"
        description="Create a new agricultural product listing for the marketplace."
        icon={PlusCircle}
        actions={
          <Link
            to="/farmer/crops"
            className="ac-btn ac-btn-secondary"
          >

            <Wheat size={16} />

            My crops

          </Link>
        }
      />

      {/* VERIFIED FARMER INFORMATION */}

      <div className="ac-add-verified">

        <ShieldCheck
          size={23}
          className="flex-shrink-0"
        />

        <div>

          <strong>Verified farmer</strong>

          {' — '}

          {profile.farmName}

        </div>

      </div>

      {/* CATEGORY WARNING */}

      {!categories.length && (

        <div className="alert alert-warning">

          <strong>No active categories available.</strong>

          <p className="mb-2 mt-1">

            Ask the administrator to create or activate
            a crop category before publishing a crop.

          </p>

          <button
            type="button"
            className="ac-btn ac-btn-light ac-btn-sm"
            onClick={refresh}
          >

            <RefreshCw size={15} />

            Refresh categories

          </button>

        </div>

      )}

      {/* FORM AND LIVE PREVIEW */}

      <div className="ac-add-layout">

        <section className="ac-card">

          <div className="ac-card-header">

            <h3>

              <ClipboardList
                size={19}
                className="me-2"
              />

              Crop information

            </h3>

          </div>

          <form
            className="ac-card-body ac-add-form"
            onSubmit={handleSubmit}
            noValidate
          >

            <fieldset disabled={saving}>

              {/* BASIC INFORMATION */}

              <h5 className="ac-add-section-title">

                <Leaf size={19} />

                Basic information

              </h5>

              {/* CATEGORY */}

              <div className="mb-3">

                <label
                  htmlFor="categoryId"
                  className="form-label"
                >

                  Crop category
                  <span className="text-danger"> *</span>

                </label>

                <select
                  id="categoryId"
                  name="categoryId"
                  value={form.categoryId}
                  onChange={handleInput}
                  required
                  className={
                    'form-select ' +
                    (fieldErrors.categoryId
                      ? 'is-invalid'
                      : '')
                  }
                >

                  <option value="">
                    Select category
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

                <FieldError
                  message={fieldErrors.categoryId}
                />

              </div>

              {/* CROP TITLE */}

              <div className="mb-3">

                <label
                  htmlFor="title"
                  className="form-label"
                >

                  Crop title
                  <span className="text-danger"> *</span>

                </label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleInput}
                  placeholder="Example: Premium Wheat"
                  minLength={3}
                  maxLength={150}
                  required
                  className={
                    'form-control ' +
                    (fieldErrors.title
                      ? 'is-invalid'
                      : '')
                  }
                />

                <FieldError
                  message={fieldErrors.title}
                />

              </div>

              {/* DESCRIPTION */}

              <div className="mb-3">

                <label
                  htmlFor="description"
                  className="form-label"
                >

                  Description
                  <span className="text-danger"> *</span>

                </label>

                <textarea
                  id="description"
                  name="description"
                  rows={5}
                  value={form.description}
                  onChange={handleInput}
                  placeholder="Describe the crop quality, variety and other important details..."
                  minLength={10}
                  maxLength={2000}
                  required
                  className={
                    'form-control ' +
                    (fieldErrors.description
                      ? 'is-invalid'
                      : '')
                  }
                />

                <div className="form-text text-end">

                  {form.description.length}/2000

                </div>

                <FieldError
                  message={fieldErrors.description}
                />

              </div>

              <hr className="my-4" />

              {/* STOCK AND PRICING */}

              <h5 className="ac-add-section-title">

                <Package size={19} />

                Stock and pricing

              </h5>

              <div className="row g-3">

                {/* QUANTITY */}

                <div className="col-md-6">

                  <label
                    htmlFor="quantityListed"
                    className="form-label"
                  >

                    Quantity
                    <span className="text-danger"> *</span>

                  </label>

                  <input
                    id="quantityListed"
                    type="number"
                    name="quantityListed"
                    value={form.quantityListed}
                    onChange={handleInput}
                    placeholder="1000"
                    min="1"
                    max="1000000000"
                    step="1"
                    required
                    className={
                      'form-control ' +
                      (fieldErrors.quantityListed
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  <FieldError
                    message={fieldErrors.quantityListed}
                  />

                </div>

                {/* MEASUREMENT UNIT */}

                <div className="col-md-6">

                  <label
                    htmlFor="unit"
                    className="form-label"
                  >

                    Measurement unit
                    <span className="text-danger"> *</span>

                  </label>

                  <select
                    id="unit"
                    name="unit"
                    value={form.unit}
                    onChange={handleInput}
                    className="form-select"
                    required
                  >

                    {UNITS.map((unit) => (

                      <option
                        key={unit.value}
                        value={unit.value}
                      >

                        {unit.label}

                      </option>

                    ))}

                  </select>

                  <FieldError
                    message={fieldErrors.unit}
                  />

                </div>

                {/* PRICE */}

                <div className="col-md-6">

                  <label
                    htmlFor="pricePerUnit"
                    className="form-label"
                  >

                    Price per {form.unit} (PKR)
                    <span className="text-danger"> *</span>

                  </label>

                  <input
                    id="pricePerUnit"
                    type="number"
                    name="pricePerUnit"
                    value={form.pricePerUnit}
                    onChange={handleInput}
                    placeholder="95.50"
                    min="0"
                    max="9999999999.99"
                    step="0.01"
                    required
                    className={
                      'form-control ' +
                      (fieldErrors.pricePerUnit
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  <FieldError
                    message={fieldErrors.pricePerUnit}
                  />

                </div>

                {/* QUALITY GRADE */}

                <div className="col-md-6">

                  <label
                    htmlFor="qualityGrade"
                    className="form-label"
                  >

                    Quality grade
                    <span className="text-danger"> *</span>

                  </label>

                  <select
                    id="qualityGrade"
                    name="qualityGrade"
                    value={form.qualityGrade}
                    onChange={handleInput}
                    className="form-select"
                    required
                  >

                    {GRADES.map((grade) => (

                      <option
                        key={grade.value}
                        value={grade.value}
                      >

                        {grade.label}

                      </option>

                    ))}

                  </select>

                  <FieldError
                    message={fieldErrors.qualityGrade}
                  />

                </div>

              </div>

              <hr className="my-4" />

              {/* LOCATION */}

              <h5 className="ac-add-section-title">

                <MapPin size={19} />

                Crop location

              </h5>

              <div className="mb-3">

                <label
                  htmlFor="location"
                  className="form-label"
                >

                  Pickup location
                  <span className="text-danger"> *</span>

                </label>

                <input
                  id="location"
                  name="location"
                  value={form.location}
                  onChange={handleInput}
                  placeholder="Chak Shahzad, Islamabad"
                  minLength={3}
                  maxLength={200}
                  required
                  className={
                    'form-control ' +
                    (fieldErrors.location
                      ? 'is-invalid'
                      : '')
                  }
                />

                <div className="form-text">

                  Your registered farm location is
                  automatically filled. You can change it
                  for this listing.

                </div>

                <FieldError
                  message={fieldErrors.location}
                />

              </div>

              <hr className="my-4" />

              {/* AVAILABILITY INFORMATION */}

              <h5 className="ac-add-section-title">

                <CalendarDays size={19} />

                Harvest and availability

              </h5>

              <div className="row g-3">

                {/* HARVEST DATE */}

                <div className="col-12">

                  <label
                    htmlFor="harvestDate"
                    className="form-label"
                  >

                    Harvest date (optional)

                  </label>

                  <input
                    id="harvestDate"
                    type="date"
                    name="harvestDate"
                    value={form.harvestDate}
                    onChange={handleInput}
                    max={form.availableFrom || undefined}
                    className={
                      'form-control ' +
                      (fieldErrors.harvestDate
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  <FieldError
                    message={fieldErrors.harvestDate}
                  />

                </div>

                {/* AVAILABLE FROM */}

                <div className="col-md-6">

                  <label
                    htmlFor="availableFrom"
                    className="form-label"
                  >

                    Available from
                    <span className="text-danger"> *</span>

                  </label>

                  <input
                    id="availableFrom"
                    type="date"
                    name="availableFrom"
                    value={form.availableFrom}
                    onChange={handleInput}
                    min={form.harvestDate || undefined}
                    required
                    className={
                      'form-control ' +
                      (fieldErrors.availableFrom
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  <FieldError
                    message={fieldErrors.availableFrom}
                  />

                </div>

                {/* AVAILABLE UNTIL */}

                <div className="col-md-6">

                  <label
                    htmlFor="availableUntil"
                    className="form-label"
                  >

                    Available until
                    <span className="text-danger"> *</span>

                  </label>

                  <input
                    id="availableUntil"
                    type="date"
                    name="availableUntil"
                    value={form.availableUntil}
                    onChange={handleInput}
                    min={
                      form.availableFrom > getToday()
                        ? form.availableFrom
                        : getToday()
                    }
                    required
                    className={
                      'form-control ' +
                      (fieldErrors.availableUntil
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  <FieldError
                    message={fieldErrors.availableUntil}
                  />

                </div>

              </div>

              {/* INFORMATION NOTICE */}

              <div className="ac-add-notice mt-4">

                <Info
                  size={20}
                  className="flex-shrink-0"
                />

                <div>

                  <strong>Publishing information</strong>

                  <div>

                    Your crop will be eligible to appear
                    in the marketplace during its selected
                    availability period. You will receive
                    an urgency alert when unsold stock is
                    within three days of the deadline.

                  </div>

                </div>

              </div>

              {/* FORM ACTIONS */}

              <div className="d-flex gap-2 flex-wrap mt-4">

                <button
                  type="submit"
                  className="ac-btn ac-btn-primary"
                  disabled={
                    saving || !categories.length
                  }
                >

                  {saving ? (

                    <RefreshCw
                      size={16}
                      className="ac-spin"
                    />

                  ) : (

                    <Send size={16} />

                  )}

                  {saving
                    ? 'Publishing...'
                    : 'Publish crop'}

                </button>

                <button
                  type="button"
                  className="ac-btn ac-btn-light"
                  onClick={resetForm}
                  disabled={saving}
                >

                  <RotateCcw size={16} />

                  Reset

                </button>

              </div>

            </fieldset>

          </form>

        </section>

        {/* LIVE PREVIEW */}

        <CropPreview
          form={form}
          category={selectedCategory}
          profile={profile}
        />

      </div>

      {/* PUBLISH CONFIRMATION */}

      {confirmOpen && (

        <ConfirmDialog
          open
          title="Publish crop listing?"
          message={
            `Publish "${form.title.trim()}" with ${
              form.quantityListed
            } ${form.unit} at ${
              formatPrice(form.pricePerUnit)
            } per ${form.unit}? Total listing value is ${
              calculateTotal(
                form.quantityListed,
                form.pricePerUnit
              )
            }.`
          }
          confirmText="Publish crop"
          variant="success"
          onCancel={() => {
            if (!saving) {
              setConfirmOpen(false);
            }
          }}
          onConfirm={publishCrop}
        />

      )}

    </div>
  );
}