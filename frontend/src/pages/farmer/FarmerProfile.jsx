import {
  useEffect,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  Tractor,
  RefreshCw,
  MapPin,
  Phone,
  UserRound,
  Mail,
  ShieldCheck,
  Clock3,
  AlertTriangle,
  CheckCircle2,
  Send,
  CalendarDays,
  Building2,
  ArrowRight,
  Leaf,
  Info,
  Wheat,
  ClipboardCheck,
  Hash,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  useAuth,
} from '../../context/AuthContext';

import {
  AVAILABLE_ROUTES,
} from '../../components/layout/Sidebar';

import {
  ConfirmDialog,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PROFILE_ENDPOINT =
  '/crop-listings/farmer-profile';

const EMPTY_FORM = {
  farmName: '',
  location: '',
  contact: '',
};

// ==========================================
// VERIFICATION STATUS CONFIGURATION
// ==========================================

const VERIFICATION_CONFIG = {

  PENDING: {
    title: 'Verification pending',

    description:
      'Your farm information has been submitted successfully and is awaiting administrator approval.',

    icon: Clock3,

    className: 'pending',
  },

  APPROVED: {
    title: 'Verified farmer',

    description:
      'Your farm has been approved. You can now publish crops and receive buyer orders.',

    icon: ShieldCheck,

    className: 'approved',
  },

  REJECTED: {
    title: 'Verification rejected',

    description:
      'Your farm verification was rejected. Contact the administrator for further assistance.',

    icon: AlertTriangle,

    className: 'rejected',
  },

};

// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// REUSABLE INFORMATION FIELD
// ==========================================

function FarmField({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="ac-farm-field">

      <div className="ac-farm-field-icon">

        <Icon size={20} />

      </div>

      <div className="ac-farm-field-content">

        <div className="ac-farm-field-label">

          {label}

        </div>

        <div className="ac-farm-field-value">

          {value || 'Not provided'}

        </div>

      </div>

    </div>
  );
}

// ==========================================
// VERIFICATION PROGRESS COMPONENT
// ==========================================

function VerificationProgress({ profile }) {

  const submitted = Boolean(profile);

  const approved =
    profile?.verificationStatus === 'APPROVED';

  const rejected =
    profile?.verificationStatus === 'REJECTED';

  const steps = [

    {
      title: 'Account activated',
      description: 'Your AgriConnect account is active.',
      completed: true,
      icon: UserRound,
    },

    {
      title: 'Farm registration',
      description: submitted
        ? 'Farm information submitted.'
        : 'Submit your farm information.',
      completed: submitted,
      icon: Tractor,
    },

    {
      title: 'Administrator verification',
      description: approved
        ? 'Your farm has been verified.'
        : rejected
          ? 'Verification was rejected.'
          : submitted
            ? 'Waiting for administrator review.'
            : 'Available after farm registration.',
      completed: approved,
      rejected,
      icon: ShieldCheck,
    },

    {
      title: 'Publish crops',
      description: approved
        ? 'You are eligible to publish crops.'
        : 'Farm verification is required.',
      completed: approved,
      icon: Wheat,
    },

  ];

  return (
    <section className="ac-card">

      <div className="ac-card-header">

        <h3>

          <ClipboardCheck
            size={19}
            className="me-2"
          />

          Registration progress

        </h3>

      </div>

      <div className="ac-card-body">

        <div className="ac-farm-steps">

          {steps.map((step, index) => {

            const Icon = step.completed
              ? CheckCircle2
              : step.rejected
                ? AlertTriangle
                : step.icon;

            return (

              <div
                key={step.title}
                className="ac-farm-step"
              >

                <div
                  className={
                    'ac-farm-step-icon ' +
                    (step.completed
                      ? 'completed'
                      : step.rejected
                        ? 'rejected'
                        : 'waiting')
                  }
                >

                  <Icon size={22} />

                </div>

                <div>

                  <div className="ac-farm-step-number">

                    Step {index + 1}

                  </div>

                  <h6>

                    {step.title}

                  </h6>

                  <p>

                    {step.description}

                  </p>

                </div>

              </div>

            );

          })}

        </div>

      </div>

    </section>
  );
}

// ==========================================
// MAIN FARMER PROFILE COMPONENT
// ==========================================

export default function FarmerProfile() {

  const { user } = useAuth();

  // ========================================
  // PROFILE STATES
  // ========================================

  const [profile, setProfile] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [success, setSuccess] =
    useState('');

  const [revision, setRevision] =
    useState(0);

  // ========================================
  // FARM REGISTRATION FORM STATES
  // ========================================

  const [form, setForm] =
    useState(EMPTY_FORM);

  const [fieldErrors, setFieldErrors] =
    useState({});

  const [saving, setSaving] =
    useState(false);

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  // ========================================
  // FETCH EXISTING FARMER PROFILE
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    async function loadProfile() {

      setLoading(true);
      setError('');

      try {

        const { data } = await api.get(
          `${PROFILE_ENDPOINT}/me`,
          { signal }
        );

        if (
          !data?.id ||
          data.userId !== user?.id
        ) {
          throw new Error(
            'Unexpected farmer profile response.'
          );
        }

        if (!signal.aborted) {
          setProfile(data);
        }

      } catch (err) {

        if (signal.aborted) return;

        // A new farmer will receive a 404
        // until a farm profile is created.

        if (err.response?.status === 404) {

          setProfile(null);

        } else {

          setError(getErrorMessage(err));

        }

      } finally {

        if (!signal.aborted) {
          setLoading(false);
        }

      }
    }

    if (user?.id) {
      loadProfile();
    }

    return () => controller.abort();

  }, [revision, user?.id]);

  // ========================================
  // REFRESH FARMER PROFILE
  // ========================================

  function refresh() {

    setRevision(
      (previous) => previous + 1
    );

  }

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
  // VALIDATE REGISTRATION FORM
  // ========================================

  function validateForm() {

    const errors = {};

    const farmName = form.farmName.trim();

    const location = form.location.trim();

    const contact = form.contact.trim();

    // FARM NAME VALIDATION

    if (!farmName) {

      errors.farmName =
        'Farm name is required.';

    } else if (
      farmName.length < 3 ||
      farmName.length > 150
    ) {

      errors.farmName =
        'Farm name must contain 3 to 150 characters.';

    }

    // LOCATION VALIDATION

    if (!location) {

      errors.location =
        'Farm location is required.';

    } else if (
      location.length < 3 ||
      location.length > 200
    ) {

      errors.location =
        'Location must contain 3 to 200 characters.';

    }

    // CONTACT NUMBER VALIDATION

    if (!contact) {

      errors.contact =
        'Contact number is required.';

    } else if (
      !/^\+?[0-9]{10,15}$/.test(contact)
    ) {

      errors.contact =
        'Enter 10 to 15 digits, optionally starting with +.';

    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;

  }

  // ========================================
  // OPEN CONFIRMATION DIALOG
  // ========================================

  function handleSubmit(event) {

    event.preventDefault();

    if (saving || profile) return;

    if (!validateForm()) return;

    setConfirmOpen(true);

  }

  // ========================================
  // CREATE FARMER PROFILE
  // ========================================

  async function createProfile() {

    if (saving || profile) return;

    setSaving(true);
    setSuccess('');

    try {

      const payload = {
        farmName: form.farmName.trim(),
        location: form.location.trim(),
        contact: form.contact.trim(),
      };

      const { data } = await api.post(
        PROFILE_ENDPOINT,
        payload
      );

      if (
        !data?.id ||
        data.userId !== user?.id ||
        !data.verificationStatus
      ) {
        throw new Error(
          'Farm registration could not be confirmed. Refresh the page.'
        );
      }

      // SAVE SUBMITTED PROFILE

      setProfile(data);

      setConfirmOpen(false);

      setFieldErrors({});

      setForm(EMPTY_FORM);

      setSuccess(
        'Farm profile submitted successfully for verification.'
      );

    } catch (err) {

      // Profile may already exist if it was
      // submitted from another browser tab.

      if (err.response?.status === 409) {

        setConfirmOpen(false);

        refresh();

        return;
      }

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

    setForm(EMPTY_FORM);

    setFieldErrors({});

  }

  // ========================================
  // VERIFICATION INFORMATION
  // ========================================

  const verification =
    VERIFICATION_CONFIG[
      profile?.verificationStatus
    ];

  const VerificationIcon =
    verification?.icon || Clock3;

  const approved =
    profile?.verificationStatus === 'APPROVED';

  const addCropAvailable =
    AVAILABLE_ROUTES.includes(
      '/farmer/add-crop'
    );

  const myCropsAvailable =
    AVAILABLE_ROUTES.includes(
      '/farmer/crops'
    );

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading) {
    return (
      <LoadingSpinner
        message="Loading farmer profile..."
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
  // MAIN USER INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-farm-banner {
          background: linear-gradient(
            125deg,
            #0b3c28,
            #17683d
          );
          border-radius: 20px;
          padding: 32px;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          overflow: hidden;
        }

        .ac-farm-banner h2 {
          font-size: 26px;
          font-weight: 700;
          margin-bottom: 10px;
          color: #ffffff;
          overflow-wrap: anywhere;
        }

        .ac-farm-banner p {
          color: #dbeddf;
          font-size: 14px;
          line-height: 1.7;
          margin-bottom: 16px;
          max-width: 650px;
        }

        .ac-farm-banner-icon {
          color: #d5f58d;
          flex-shrink: 0;
          opacity: 0.9;
        }

        .ac-farm-owner {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.13);
          border: 1px solid rgba(255,255,255,0.15);
          border-radius: 30px;
          padding: 8px 14px;
          font-size: 13px;
          color: #ffffff;
        }

        .ac-farm-steps {
          display: grid;
          grid-template-columns: repeat(4, minmax(0,1fr));
          gap: 20px;
        }

        .ac-farm-step {
          padding: 18px;
          border: 1px solid #e3ebe5;
          border-radius: 15px;
          background: #ffffff;
          min-width: 0;
        }

        .ac-farm-step-icon {
          width: 46px;
          height: 46px;
          border-radius: 13px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 15px;
        }

        .ac-farm-step-icon.completed {
          color: #17683d;
          background: #e6f6eb;
        }

        .ac-farm-step-icon.waiting {
          color: #a15c07;
          background: #fff3df;
        }

        .ac-farm-step-icon.rejected {
          color: #b4232c;
          background: #fdebec;
        }

        .ac-farm-step-number {
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          color: #7b8c80;
          letter-spacing: 0.8px;
          margin-bottom: 6px;
        }

        .ac-farm-step h6 {
          color: #183b29;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 7px;
        }

        .ac-farm-step p {
          color: #6a7b70;
          font-size: 13px;
          line-height: 1.6;
          margin: 0;
        }

        .ac-farm-status {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          border-radius: 15px;
          padding: 20px;
        }

        .ac-farm-status.approved {
          background: #edf7ef;
          border: 1px solid #cce7d3;
          color: #17683d;
        }

        .ac-farm-status.pending {
          background: #fff8e8;
          border: 1px solid #f0dfb3;
          color: #956009;
        }

        .ac-farm-status.rejected {
          background: #fff0f0;
          border: 1px solid #efc7c7;
          color: #b4232c;
        }

        .ac-farm-status h5 {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 6px;
        }

        .ac-farm-status p {
          margin: 0;
          font-size: 14px;
          line-height: 1.7;
        }

        .ac-farm-field {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 10px 0;
          min-width: 0;
        }

        .ac-farm-field-icon {
          width: 44px;
          height: 44px;
          min-width: 44px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 13px;
          background: #edf6ef;
          color: #17683d;
        }

        .ac-farm-field-content {
          flex: 1;
          min-width: 0;
        }

        .ac-farm-field-label {
          font-size: 12px;
          color: #718077;
          margin-bottom: 5px;
        }

        .ac-farm-field-value {
          font-size: 14px;
          color: #183b29;
          font-weight: 600;
          overflow-wrap: anywhere;
          line-height: 1.7;
        }

        .ac-farm-form label {
          font-weight: 600;
          font-size: 14px;
          color: #244733;
        }

        .ac-farm-form .form-control {
          border-radius: 10px;
          border-color: #d9e4dc;
          padding: 13px 15px;
          font-size: 14px;
        }

        .ac-farm-form .form-control:focus {
          border-color: #17683d;
          box-shadow: 0 0 0 3px
            rgba(23,104,61,0.10);
        }

        .ac-farm-form .form-control.is-invalid {
          border-color: #dc3545;
        }

        .ac-farm-notice {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 17px 20px;
          background: #edf6ff;
          border: 1px solid #d6e7fa;
          color: #285984;
          border-radius: 14px;
          font-size: 14px;
          line-height: 1.7;
        }

        .ac-farm-ready {
          padding: 22px;
          border: 1px solid #d7e8da;
          border-radius: 15px;
          background: #f4faf5;
        }

        @media (max-width: 1100px) {
          .ac-farm-steps {
            grid-template-columns: repeat(2, minmax(0,1fr));
          }
        }

        @media (max-width: 768px) {
          .ac-farm-banner {
            padding: 22px;
          }

          .ac-farm-banner h2 {
            font-size: 22px;
          }

          .ac-farm-banner-icon {
            display: none;
          }

          .ac-farm-status {
            padding: 16px;
          }

          .ac-farm-notice {
            padding: 15px;
            font-size: 13px;
          }
        }

        @media (max-width: 500px) {
          .ac-farm-steps {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Farmer profile"
        description="Register your farm and manage your verification information."
        icon={Tractor}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={saving || confirmOpen}
          >

            <RefreshCw size={16} />

            Refresh status

          </button>
        }
      />

      {/* FARM BANNER */}

      <section className="ac-farm-banner">

        <div style={{ minWidth: 0 }}>

          <h2>

            {profile?.farmName ||
              'Register your agricultural farm'}

          </h2>

          <p>

            {profile
              ? 'Manage your farm registration information and monitor your verification status.'
              : 'Create your farm profile to start selling agricultural products through AgriConnect.'}

          </p>

          <div className="ac-farm-owner">

            <UserRound size={16} />

            {user?.fullName}

          </div>

        </div>

        <Tractor
          size={95}
          strokeWidth={1.4}
          className="ac-farm-banner-icon"
        />

      </section>

      {/* REGISTRATION PROGRESS */}

      <VerificationProgress profile={profile} />

      {/* VERIFICATION STATUS */}

      {profile && verification && (

        <section
          className={
            'ac-farm-status ' +
            verification.className
          }
        >

          <VerificationIcon
            size={26}
            className="flex-shrink-0"
          />

          <div>

            <h5>

              {verification.title}

            </h5>

            <p>

              {verification.description}

            </p>

          </div>

        </section>

      )}

      {/* ACCOUNT OWNER INFORMATION */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>

            <UserRound
              size={19}
              className="me-2"
            />

            Farm owner information

          </h3>

        </div>

        <div className="ac-card-body">

          <div className="ac-grid ac-grid-2">

            <FarmField
              icon={UserRound}
              label="Owner name"
              value={user?.fullName}
            />

            <FarmField
              icon={Mail}
              label="Email address"
              value={user?.email}
            />

          </div>

        </div>

      </section>

      {/* NEW FARM REGISTRATION */}

      {!profile ? (

        <>

          <section className="ac-card">

            <div className="ac-card-header">

              <h3>

                <Building2
                  size={19}
                  className="me-2"
                />

                Farm registration

              </h3>

            </div>

            <form
              className="ac-card-body ac-farm-form"
              onSubmit={handleSubmit}
              noValidate
            >

              <fieldset disabled={saving}>

                {/* FARM NAME */}

                <div className="mb-4">

                  <label
                    htmlFor="farmName"
                    className="form-label"
                  >

                    Farm name

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <input
                    id="farmName"
                    type="text"
                    name="farmName"
                    value={form.farmName}
                    onChange={handleInput}
                    placeholder="Example: Ali Agricultural Farm"
                    minLength={3}
                    maxLength={150}
                    required
                    className={
                      'form-control ' +
                      (fieldErrors.farmName
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  {fieldErrors.farmName ? (

                    <div className="invalid-feedback">

                      {fieldErrors.farmName}

                    </div>

                  ) : (

                    <div className="form-text">

                      Enter the registered or commonly
                      used name of your farm.

                    </div>

                  )}

                </div>

                {/* FARM LOCATION */}

                <div className="mb-4">

                  <label
                    htmlFor="location"
                    className="form-label"
                  >

                    Farm location

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <input
                    id="location"
                    type="text"
                    name="location"
                    value={form.location}
                    onChange={handleInput}
                    placeholder="Example: Chak Shahzad, Islamabad"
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

                  {fieldErrors.location ? (

                    <div className="invalid-feedback">

                      {fieldErrors.location}

                    </div>

                  ) : (

                    <div className="form-text">

                      Enter your farm's area, village,
                      district or city.

                    </div>

                  )}

                </div>

                {/* CONTACT NUMBER */}

                <div className="mb-4">

                  <label
                    htmlFor="contact"
                    className="form-label"
                  >

                    Farm contact number

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <input
                    id="contact"
                    type="tel"
                    name="contact"
                    value={form.contact}
                    onChange={handleInput}
                    placeholder="03001234567"
                    autoComplete="tel"
                    maxLength={16}
                    required
                    className={
                      'form-control ' +
                      (fieldErrors.contact
                        ? 'is-invalid'
                        : '')
                    }
                  />

                  {fieldErrors.contact ? (

                    <div className="invalid-feedback">

                      {fieldErrors.contact}

                    </div>

                  ) : (

                    <div className="form-text">

                      Example 03001234567 or +923001234567

                    </div>

                  )}

                </div>

                {/* INFORMATION NOTICE */}

                <div className="ac-farm-notice mb-4">

                  <Info
                    size={22}
                    className="flex-shrink-0"
                  />

                  <div>

                    <strong>
                      Before submitting
                    </strong>

                    <div>

                      Review your farm information carefully.
                      Each farmer account can register one
                      farm profile. Your current backend does
                      not support editing submitted farm details.

                    </div>

                  </div>

                </div>

                {/* FORM BUTTONS */}

                <div className="d-flex flex-wrap gap-2">

                  <button
                    type="submit"
                    className="ac-btn ac-btn-primary"
                    disabled={saving}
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
                      ? 'Submitting...'
                      : 'Submit for verification'}

                  </button>

                  <button
                    type="button"
                    className="ac-btn ac-btn-light"
                    onClick={resetForm}
                    disabled={saving}
                  >

                    Reset

                  </button>

                </div>

              </fieldset>

            </form>

          </section>

        </>

      ) : (

        <>

          {/* EXISTING FARM INFORMATION */}

          <section className="ac-card">

            <div className="ac-card-header">

              <h3>

                <Leaf
                  size={19}
                  className="me-2"
                />

                Registered farm information

              </h3>

              <StatusBadge
                status={profile.verificationStatus}
              />

            </div>

            <div className="ac-card-body">

              <div className="ac-grid ac-grid-2">

                <FarmField
                  icon={Building2}
                  label="Farm name"
                  value={profile.farmName}
                />

                <FarmField
                  icon={Phone}
                  label="Contact number"
                  value={profile.contact}
                />

                <FarmField
                  icon={MapPin}
                  label="Farm location"
                  value={profile.location}
                />

                <FarmField
                  icon={CalendarDays}
                  label="Registration date"
                  value={formatDate(profile.createdAt)}
                />

                <FarmField
                  icon={ShieldCheck}
                  label="Verification status"
                  value={profile.verificationStatus}
                />

                <FarmField
                  icon={CalendarDays}
                  label="Last updated"
                  value={formatDate(profile.updatedAt)}
                />

              </div>

              <hr />

              <FarmField
                icon={Hash}
                label="Farm profile ID"
                value={profile.id}
              />

            </div>

          </section>

          {/* APPROVED FARMER ACTIONS */}

          {approved && (

            <section className="ac-farm-ready">

              <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">

                <div>

                  <h5 className="fw-semibold mb-2">

                    <CheckCircle2
                      size={20}
                      className="me-2 text-success"
                    />

                    Ready to sell your crops

                  </h5>

                  <p className="ac-text-muted mb-0">

                    Start managing your agricultural
                    products and receiving customer orders.

                  </p>

                </div>

                <div className="d-flex flex-wrap gap-2">

                  {myCropsAvailable && (

                    <Link
                      to="/farmer/crops"
                      className="ac-btn ac-btn-secondary"
                    >

                      <Wheat size={16} />

                      My crops

                    </Link>

                  )}

                  {addCropAvailable && (

                    <Link
                      to="/farmer/add-crop"
                      className="ac-btn ac-btn-primary"
                    >

                      Add crop

                      <ArrowRight size={16} />

                    </Link>

                  )}

                </div>

              </div>

            </section>

          )}

        </>

      )}

      {/* CONFIRMATION DIALOG */}

      {confirmOpen && (

        <ConfirmDialog
          open
          title="Submit farm profile?"
          message={
            `Please confirm your farm details. Farm name: ${
              form.farmName.trim()
            }. Location: ${
              form.location.trim()
            }. Contact: ${
              form.contact.trim()
            }. Your information will be submitted for administrator verification.`
          }
          confirmText="Submit profile"
          variant="success"
          onCancel={() => {

            if (!saving) {
              setConfirmOpen(false);
            }

          }}
          onConfirm={createProfile}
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