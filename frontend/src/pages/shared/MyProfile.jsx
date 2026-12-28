import {
  useEffect,
  useState,
} from 'react';

import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  Clock3,
  ShieldCheck,
  Pencil,
  Save,
  X,
  RefreshCw,
  Tractor,
  ShoppingBasket,
  Truck,
  LockKeyhole,
  Contact,
  Building2,
  CircleCheck,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

import {
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// ROLE-BASED PROFILE CONFIGURATION
// ==========================================

const ROLE_CONFIG = {
  [ROLES.ADMIN]: {
    label: 'Administrator',
    icon: ShieldCheck,
    description:
      'Manage platform activities and monitor marketplace operations.',
  },

  [ROLES.FARMER]: {
    label: 'Farmer',
    icon: Tractor,
    description:
      'Manage agricultural products, customer orders and farm activities.',
  },

  [ROLES.BUYER]: {
    label: 'Buyer',
    icon: ShoppingBasket,
    description:
      'Discover agricultural products and manage your purchases.',
  },

  [ROLES.TRANSPORTER]: {
    label: 'Transporter',
    icon: Truck,
    description:
      'Manage transportation assignments and crop deliveries.',
  },
};

// ==========================================
// EMPTY PROFILE FORM
// ==========================================

const EMPTY_FORM = {
  fullName: '',
  phoneNumber: '',
  city: '',
  address: '',
};

// ==========================================
// GENERATE USER INITIALS
// ==========================================

function getInitials(name) {
  if (!name?.trim()) return '?';

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(value) {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

function formatDateTime(value) {
  if (!value) return 'No login recorded';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// PREPARE PROFILE FORM
// ==========================================

function prepareForm(profile) {
  return {
    fullName: profile?.fullName || '',
    phoneNumber: profile?.phoneNumber || '',
    city: profile?.city || '',
    address: profile?.address || '',
  };
}

// ==========================================
// REUSABLE INFORMATION FIELD
// ==========================================

function ProfileField({
  icon: Icon,
  label,
  value,
  locked = false,
}) {
  return (
    <div className="ac-profile-field">

      <div className="ac-profile-field-icon">

        <Icon size={19} />

      </div>

      <div className="ac-profile-field-content">

        <div className="ac-profile-field-label">

          {label}

          {locked && (
            <LockKeyhole
              size={12}
              className="ms-2"
              aria-label="Read only"
            />
          )}

        </div>

        <div className="ac-profile-field-value">

          {value || 'Not provided'}

        </div>

      </div>

    </div>
  );
}

// ==========================================
// MAIN PROFILE COMPONENT
// ==========================================

export default function MyProfile() {

  const {
    user,
    refreshUser,
  } = useAuth();

  // ========================================
  // PROFILE DATA STATES
  // ========================================

  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [revision, setRevision] = useState(0);

  // ========================================
  // EDIT FORM STATES
  // ========================================

  const [editing, setEditing] = useState(false);

  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);

  const [formError, setFormError] = useState('');

  const [fieldErrors, setFieldErrors] =
    useState({});

  // ========================================
  // FETCH CURRENT USER PROFILE
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadProfile() {
      setLoading(true);
      setError('');

      try {

        const { data } = await api.get(
          '/users/me',
          { signal }
        );

        if (
          !data?.id ||
          data.id !== user?.id
        ) {
          throw new Error(
            'Unexpected profile response.'
          );
        }

        if (!signal.aborted) {
          setProfile(data);
          setForm(prepareForm(data));

          // Restore success message after
          // authentication context refresh.

          try {
            const savedKey =
              `agriconnect-profile-saved-${data.id}`;

            const savedAt = Number(
              sessionStorage.getItem(savedKey)
            );

            if (
              savedAt &&
              Date.now() - savedAt < 15000
            ) {
              setSuccess(
                'Profile updated successfully.'
              );
            }

            sessionStorage.removeItem(savedKey);

          } catch {
            // Profile loading remains available
            // if browser storage is restricted.
          }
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

    if (user?.id) {
      loadProfile();
    }

    return () => controller.abort();

  }, [user?.id, revision]);

  // ========================================
  // REFRESH PROFILE
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // START EDITING
  // ========================================

  function startEditing() {
    setForm(prepareForm(profile));

    setFormError('');
    setFieldErrors({});
    setSuccess('');

    setEditing(true);
  }

  // ========================================
  // CANCEL EDITING
  // ========================================

  function cancelEditing() {
    setForm(prepareForm(profile));

    setFormError('');
    setFieldErrors({});

    setEditing(false);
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

    setFormError('');
  }

  // ========================================
  // VALIDATE PROFILE INFORMATION
  // ========================================

  function validateForm() {
    const errors = {};

    const fullName = form.fullName.trim();

    const phoneNumber = form.phoneNumber.trim();

    const city = form.city.trim();

    const address = form.address.trim();

    // FULL NAME VALIDATION

    if (!fullName) {
      errors.fullName =
        'Full name is required.';
    } else if (
      fullName.length < 2 ||
      fullName.length > 100
    ) {
      errors.fullName =
        'Full name must contain 2 to 100 characters.';
    }

    // PHONE NUMBER VALIDATION

    if (
      phoneNumber &&
      !/^\+?[0-9]{7,15}$/.test(phoneNumber)
    ) {
      errors.phoneNumber =
        'Enter 7 to 15 digits, optionally starting with +.';
    }

    // CITY VALIDATION

    if (city.length > 100) {
      errors.city =
        'City cannot exceed 100 characters.';
    }

    // ADDRESS VALIDATION

    if (address.length > 500) {
      errors.address =
        'Address cannot exceed 500 characters.';
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  // ========================================
  // SAVE PROFILE CHANGES
  // ========================================

  async function saveProfile(event) {
    event.preventDefault();

    if (saving || !profile) return;

    if (!validateForm()) {
      return;
    }

    // Only allow editable profile fields.

    const updatedValues = {
      fullName: form.fullName.trim(),

      phoneNumber:
        form.phoneNumber.trim() || null,

      city:
        form.city.trim() || null,

      address:
        form.address.trim() || null,
    };

    // Send only changed fields.

    const changes = {};

    for (const [key, value] of Object.entries(
      updatedValues
    )) {

      const previousValue =
        profile[key] ?? null;

      if (value !== previousValue) {
        changes[key] = value;
      }

    }

    if (!Object.keys(changes).length) {
      setFormError(
        'Make at least one change before saving.'
      );
      return;
    }

    setSaving(true);
    setFormError('');
    setSuccess('');

    try {

      const { data } = await api.patch(
        '/users/me',
        changes
      );

      if (
        !data?.user?.id ||
        data.user.id !== profile.id
      ) {
        throw new Error(
          'Profile update could not be confirmed.'
        );
      }

      // Update current page information.

      setProfile(data.user);

      setForm(prepareForm(data.user));

      setEditing(false);

      setFieldErrors({});

      setSuccess(
        'Profile updated successfully.'
      );

      // Preserve the success message during
      // authentication context refresh.

      try {
        sessionStorage.setItem(
          `agriconnect-profile-saved-${data.user.id}`,
          String(Date.now())
        );
      } catch {
        // Saving profile does not depend
        // on browser storage availability.
      }

      // Refresh the global user information.

      await refreshUser();

    } catch (err) {

      setFormError(
        getErrorMessage(err)
      );

    } finally {

      setSaving(false);

    }
  }

  // ========================================
  // ROLE INFORMATION
  // ========================================

  const roleConfig =
    ROLE_CONFIG[profile?.role] || {
      label: 'User',
      icon: UserRound,
      description: 'Manage your AgriConnect account.',
    };

  const RoleIcon = roleConfig.icon;

  // ========================================
  // PROFILE COMPLETION CALCULATION
  // ========================================

  const profileFields = [
    profile?.fullName,
    profile?.email,
    profile?.phoneNumber,
    profile?.city,
    profile?.address,
  ];

  const completedFields = profileFields.filter(
    (value) => String(value || '').trim()
  ).length;

  const completionPercentage = Math.round(
    (completedFields / profileFields.length) * 100
  );

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading) {
    return (
      <LoadingSpinner
        message="Loading your profile..."
      />
    );
  }

  // ========================================
  // ERROR STATE
  // ========================================

  if (error || !profile) {
    return (
      <div className="ac-page">

        <ErrorMessage
          message={
            error ||
            'Unable to load your profile.'
          }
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

      {/* PROFILE PAGE STYLING */}

      <style>{`
        .ac-profile-banner {
          position: relative;
          overflow: hidden;
          border-radius: 20px;
          padding: 32px;
          background: linear-gradient(
            125deg,
            #0b3c28,
            #17683d
          );
          color: #ffffff;
        }

        .ac-profile-banner-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          flex-wrap: wrap;
          position: relative;
          z-index: 1;
        }

        .ac-profile-identity {
          display: flex;
          align-items: center;
          gap: 22px;
          min-width: 0;
          flex: 1;
        }

        .ac-profile-avatar {
          width: 90px;
          height: 90px;
          min-width: 90px;
          border-radius: 50%;
          background: #d5f58d;
          color: #123e28;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32px;
          font-weight: 700;
          border: 4px solid rgba(255,255,255,0.25);
          box-shadow: 0 8px 22px rgba(0,0,0,0.12);
        }

        .ac-profile-name {
          color: #ffffff;
          font-size: 25px;
          font-weight: 700;
          margin-bottom: 6px;
          overflow-wrap: anywhere;
        }

        .ac-profile-email {
          color: #d5eadd;
          font-size: 14px;
          margin-bottom: 12px;
          overflow-wrap: anywhere;
        }

        .ac-profile-role {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: rgba(255,255,255,0.13);
          border: 1px solid rgba(255,255,255,0.16);
          padding: 7px 13px;
          border-radius: 30px;
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
        }

        .ac-profile-description {
          margin-top: 22px;
          margin-bottom: 0;
          color: #d4ebda;
          font-size: 14px;
          line-height: 1.7;
        }

        .ac-profile-banner-icon {
          color: #d5f58d;
          opacity: 0.85;
          flex-shrink: 0;
        }

        .ac-profile-completion {
          margin-top: 25px;
          max-width: 480px;
        }

        .ac-profile-completion-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          font-size: 13px;
          margin-bottom: 9px;
          color: #e3f3e6;
        }

        .ac-profile-progress {
          height: 9px;
          border-radius: 20px;
          background: rgba(255,255,255,0.18);
          overflow: hidden;
        }

        .ac-profile-progress-value {
          height: 100%;
          background: #d5f58d;
          border-radius: 20px;
          transition: width 0.4s ease;
        }

        .ac-profile-field {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          min-width: 0;
          padding: 10px 0;
        }

        .ac-profile-field-icon {
          width: 43px;
          height: 43px;
          min-width: 43px;
          border-radius: 12px;
          background: #edf6ef;
          color: #17683d;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .ac-profile-field-content {
          min-width: 0;
          flex: 1;
        }

        .ac-profile-field-label {
          display: flex;
          align-items: center;
          font-size: 12px;
          color: #718077;
          margin-bottom: 5px;
        }

        .ac-profile-field-value {
          font-size: 14px;
          color: #183b29;
          font-weight: 600;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
          line-height: 1.6;
        }

        .ac-profile-form label {
          font-size: 14px;
          font-weight: 600;
          color: #244733;
        }

        .ac-profile-form .form-control {
          border-radius: 10px;
          padding: 12px 14px;
          border-color: #d9e4dc;
          font-size: 14px;
        }

        .ac-profile-form .form-control:focus {
          border-color: #17683d;
          box-shadow: 0 0 0 3px
            rgba(23,104,61,0.10);
        }

        .ac-profile-form .form-control.is-invalid {
          border-color: #dc3545;
        }

        .ac-profile-form .form-control:disabled {
          background: #f2f5f3;
          color: #6b7970;
          cursor: not-allowed;
        }

        .ac-profile-notice {
          padding: 17px 20px;
          background: #edf6ff;
          border: 1px solid #d6e7fa;
          border-radius: 14px;
          color: #285984;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          font-size: 14px;
          line-height: 1.7;
        }

        @media (max-width: 768px) {
          .ac-profile-banner {
            padding: 22px;
          }

          .ac-profile-identity {
            gap: 15px;
          }

          .ac-profile-avatar {
            width: 65px;
            height: 65px;
            min-width: 65px;
            font-size: 23px;
          }

          .ac-profile-name {
            font-size: 20px;
          }

          .ac-profile-email {
            font-size: 13px;
          }

          .ac-profile-banner-icon {
            display: none;
          }

          .ac-profile-notice {
            padding: 15px;
            font-size: 13px;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="My profile"
        description="View your account information and manage your personal details."
        icon={UserRound}
        actions={
          <div className="d-flex gap-2 flex-wrap">

            <button
              type="button"
              className="ac-btn ac-btn-secondary"
              onClick={refresh}
              disabled={editing || saving}
            >

              <RefreshCw size={16} />

              Refresh

            </button>

            {!editing && (

              <button
                type="button"
                className="ac-btn ac-btn-primary"
                onClick={startEditing}
                disabled={saving}
              >

                <Pencil size={16} />

                Edit profile

              </button>

            )}

          </div>
        }
      />

      {/* PROFILE BANNER */}

      <section className="ac-profile-banner">

        <div className="ac-profile-banner-content">

          <div className="ac-profile-identity">

            {/* USER AVATAR */}

            <div className="ac-profile-avatar">

              {getInitials(profile.fullName)}

            </div>

            {/* USER INFORMATION */}

            <div style={{ minWidth: 0 }}>

              <h2 className="ac-profile-name">

                {profile.fullName}

              </h2>

              <div className="ac-profile-email">

                {profile.email}

              </div>

              <div className="d-flex align-items-center gap-2 flex-wrap">

                <span className="ac-profile-role">

                  <RoleIcon size={15} />

                  {roleConfig.label}

                </span>

                <StatusBadge
                  status={profile.status}
                />

              </div>

            </div>

          </div>

          {/* ROLE ICON */}

          <RoleIcon
            className="ac-profile-banner-icon"
            size={76}
            strokeWidth={1.4}
          />

        </div>

        <p className="ac-profile-description">

          {roleConfig.description}

        </p>

        {/* PROFILE COMPLETION */}

        <div className="ac-profile-completion">

          <div className="ac-profile-completion-heading">

            <span>

              Profile completion

            </span>

            <strong>

              {completionPercentage}%

            </strong>

          </div>

          <div
            className="ac-profile-progress"
            role="progressbar"
            aria-label="Profile completion"
            aria-valuenow={completionPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >

            <div
              className="ac-profile-progress-value"
              style={{
                width: `${completionPercentage}%`,
              }}
            />

          </div>

        </div>

      </section>

      {/* PERSONAL INFORMATION */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>

            <Contact
              size={19}
              className="me-2"
            />

            {editing
              ? 'Edit personal information'
              : 'Personal information'}

          </h3>

          {editing && (

            <button
              type="button"
              className="ac-btn ac-btn-light ac-btn-sm"
              onClick={cancelEditing}
              disabled={saving}
              aria-label="Close edit form"
            >

              <X size={17} />

            </button>

          )}

        </div>

        <div className="ac-card-body">

          {!editing ? (

            // =================================
            // VIEW PROFILE INFORMATION
            // =================================

            <>

              <div className="ac-grid ac-grid-2">

                <ProfileField
                  icon={UserRound}
                  label="Full name"
                  value={profile.fullName}
                />

                <ProfileField
                  icon={Mail}
                  label="Email address"
                  value={profile.email}
                  locked
                />

                <ProfileField
                  icon={Phone}
                  label="Phone number"
                  value={profile.phoneNumber}
                />

                <ProfileField
                  icon={Building2}
                  label="City"
                  value={profile.city}
                />

              </div>

              <hr />

              <ProfileField
                icon={MapPin}
                label="Residential address"
                value={profile.address}
              />

            </>

          ) : (

            // =================================
            // EDIT PROFILE FORM
            // =================================

            <form
              className="ac-profile-form"
              onSubmit={saveProfile}
              noValidate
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

                  {/* FULL NAME */}

                  <div className="col-md-6">

                    <label
                      htmlFor="fullName"
                      className="form-label"
                    >

                      Full name

                      <span className="text-danger">
                        {' '}*
                      </span>

                    </label>

                    <input
                      id="fullName"
                      type="text"
                      name="fullName"
                      autoComplete="name"
                      value={form.fullName}
                      onChange={handleInput}
                      placeholder="Enter your full name"
                      minLength={2}
                      maxLength={100}
                      required
                      className={
                        'form-control ' +
                        (fieldErrors.fullName
                          ? 'is-invalid'
                          : '')
                      }
                    />

                    {fieldErrors.fullName && (

                      <div className="invalid-feedback">

                        {fieldErrors.fullName}

                      </div>

                    )}

                  </div>

                  {/* EMAIL ADDRESS */}

                  <div className="col-md-6">

                    <label
                      htmlFor="email"
                      className="form-label"
                    >

                      Email address

                      <LockKeyhole
                        size={13}
                        className="ms-2"
                      />

                    </label>

                    <input
                      id="email"
                      type="email"
                      className="form-control"
                      value={profile.email || ''}
                      disabled
                      readOnly
                    />

                    <div className="form-text">

                      Email address cannot be changed here.

                    </div>

                  </div>

                  {/* PHONE NUMBER */}

                  <div className="col-md-6">

                    <label
                      htmlFor="phoneNumber"
                      className="form-label"
                    >

                      Phone number

                    </label>

                    <input
                      id="phoneNumber"
                      type="tel"
                      name="phoneNumber"
                      autoComplete="tel"
                      value={form.phoneNumber}
                      onChange={handleInput}
                      placeholder="03001234567"
                      maxLength={16}
                      className={
                        'form-control ' +
                        (fieldErrors.phoneNumber
                          ? 'is-invalid'
                          : '')
                      }
                    />

                    {fieldErrors.phoneNumber ? (

                      <div className="invalid-feedback">

                        {fieldErrors.phoneNumber}

                      </div>

                    ) : (

                      <div className="form-text">

                        Example 03001234567 or +923001234567

                      </div>

                    )}

                  </div>

                  {/* CITY */}

                  <div className="col-md-6">

                    <label
                      htmlFor="city"
                      className="form-label"
                    >

                      City

                    </label>

                    <input
                      id="city"
                      type="text"
                      name="city"
                      autoComplete="address-level2"
                      value={form.city}
                      onChange={handleInput}
                      placeholder="Islamabad"
                      maxLength={100}
                      className={
                        'form-control ' +
                        (fieldErrors.city
                          ? 'is-invalid'
                          : '')
                      }
                    />

                    {fieldErrors.city && (

                      <div className="invalid-feedback">

                        {fieldErrors.city}

                      </div>

                    )}

                  </div>

                  {/* ADDRESS */}

                  <div className="col-12">

                    <label
                      htmlFor="address"
                      className="form-label"
                    >

                      Residential address

                    </label>

                    <textarea
                      id="address"
                      name="address"
                      autoComplete="street-address"
                      value={form.address}
                      onChange={handleInput}
                      placeholder="Enter your complete address"
                      rows={4}
                      maxLength={500}
                      className={
                        'form-control ' +
                        (fieldErrors.address
                          ? 'is-invalid'
                          : '')
                      }
                    />

                    {fieldErrors.address && (

                      <div className="invalid-feedback">

                        {fieldErrors.address}

                      </div>

                    )}

                    <div className="form-text text-end">

                      {form.address.length}/500

                    </div>

                  </div>

                </div>

                {/* SAVE AND CANCEL BUTTONS */}

                <div className="d-flex gap-2 flex-wrap mt-4">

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

                      <Save size={16} />

                    )}

                    {saving
                      ? 'Saving...'
                      : 'Save changes'}

                  </button>

                  <button
                    type="button"
                    className="ac-btn ac-btn-light"
                    onClick={cancelEditing}
                    disabled={saving}
                  >

                    <X size={16} />

                    Cancel

                  </button>

                </div>

              </fieldset>

            </form>

          )}

        </div>

      </section>

      {/* ACCOUNT INFORMATION */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>

            <ShieldCheck
              size={19}
              className="me-2"
            />

            Account information

          </h3>

        </div>

        <div className="ac-card-body">

          <div className="ac-grid ac-grid-2">

            <ProfileField
              icon={RoleIcon}
              label="Account role"
              value={roleConfig.label}
              locked
            />

            <ProfileField
              icon={CircleCheck}
              label="Account status"
              value={profile.status}
              locked
            />

            <ProfileField
              icon={CalendarDays}
              label="Registration date"
              value={formatDate(profile.createdAt)}
              locked
            />

            <ProfileField
              icon={Clock3}
              label="Last login"
              value={formatDateTime(profile.lastLoginAt)}
              locked
            />

          </div>

        </div>

      </section>

      {/* ACCOUNT SECURITY NOTICE */}

      <div className="ac-profile-notice">

        <LockKeyhole
          size={22}
          className="flex-shrink-0"
        />

        <div>

          <strong>Account security</strong>

          <div>

            Your email address, account role and approval
            status are protected. Contact an administrator
            if you require assistance with these details.

          </div>

        </div>

      </div>

      {/* SUCCESS MESSAGE */}

      <SuccessToast
        message={success}
        onClose={() => setSuccess('')}
      />

    </div>
  );
}