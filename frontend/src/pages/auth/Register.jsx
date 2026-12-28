import { useState } from 'react';

import { Link } from 'react-router-dom';

import {
  Sprout,
  Tractor,
  ShoppingBasket,
  Truck,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Clock3,
  ShieldCheck,
} from 'lucide-react';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

// ==========================================
// AVAILABLE REGISTRATION ROLES
// ==========================================

const registrationRoles = [
  {
    value: ROLES.FARMER,
    title: 'Farmer',
    description: 'Sell your crops',
    icon: Tractor,
  },
  {
    value: ROLES.BUYER,
    title: 'Buyer',
    description: 'Purchase crops',
    icon: ShoppingBasket,
  },
  {
    value: ROLES.TRANSPORTER,
    title: 'Transporter',
    description: 'Deliver orders',
    icon: Truck,
  },
];

// ==========================================
// INITIAL FORM VALUES
// ==========================================

const initialForm = {
  fullName: '',
  email: '',
  phoneNumber: '',
  city: '',
  address: '',
  role: '',
  password: '',
  confirmPassword: '',
};

// ==========================================
// PASSWORD STRENGTH
// ==========================================

function getPasswordStrength(password) {
  if (!password) {
    return {
      score: 0,
      label: '',
      color: '#e5e7eb',
    };
  }

  let score = 0;

  if (Array.from(password).length >= 8) {
    score++;
  }

  if (/[a-z]/.test(password) &&
      /[A-Z]/.test(password)) {
    score++;
  }

  if (/[0-9]/.test(password)) {
    score++;
  }

  if (/[^A-Za-z0-9\s]/.test(password)) {
    score++;
  }

  if (Array.from(password).length < 8 || score <= 1) {
    return {
      score: 1,
      label: 'Weak',
      color: '#dc2626',
    };
  }

  if (score === 2) {
    return {
      score: 2,
      label: 'Fair',
      color: '#d97706',
    };
  }

  if (score === 3) {
    return {
      score: 3,
      label: 'Good',
      color: '#65a30d',
    };
  }

  return {
    score: 4,
    label: 'Strong',
    color: '#15803d',
  };
}

// ==========================================
// REGISTRATION COMPONENT
// ==========================================

export default function Register() {
  const {
    register,
    authError,
    clearAuthError,
  } = useAuth();

  const [form, setForm] = useState(initialForm);

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [validationError, setValidationError] =
    useState('');

  const [registeredUser, setRegisteredUser] =
    useState(null);

  const strength = getPasswordStrength(
    form.password
  );

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setValidationError('');
    clearAuthError();
  }

  // ========================================
  // HANDLE ROLE SELECTION
  // ========================================

  function selectRole(role) {
    setForm((previous) => ({
      ...previous,
      role,
    }));

    setValidationError('');
    clearAuthError();
  }

  // ========================================
  // VALIDATE REGISTRATION FORM
  // ========================================

  function validateForm() {
    if (!form.role) {
      return 'Please select your account type.';
    }

    const nameLength = Array.from(
      form.fullName.trim()
    ).length;

    if (nameLength < 2 || nameLength > 100) {
      return 'Full name must contain 2 to 100 characters.';
    }

    if (!form.email.trim()) {
      return 'Please enter your email address.';
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }

    if (form.email.trim().length > 255) {
      return 'Email address is too long.';
    }

    const phonePattern = /^\+?[0-9]{7,15}$/;

    if (
      form.phoneNumber.trim() &&
      !phonePattern.test(form.phoneNumber.trim())
    ) {
      return 'Phone number must contain 7 to 15 digits, optionally starting with +.';
    }

    if (form.city.trim().length > 100) {
      return 'City cannot exceed 100 characters.';
    }

    if (form.address.trim().length > 500) {
      return 'Address cannot exceed 500 characters.';
    }

    if (!form.password.trim()) {
      return 'Please enter a password.';
    }

    if (Array.from(form.password).length < 8) {
      return 'Password must contain at least 8 characters.';
    }

    if (
      new TextEncoder().encode(form.password).length > 72
    ) {
      return 'Password is too long. Use a maximum of 72 bytes.';
    }

    if (!form.confirmPassword) {
      return 'Please confirm your password.';
    }

    if (form.password !== form.confirmPassword) {
      return 'Passwords do not match.';
    }

    return '';
  }

  // ========================================
  // SUBMIT REGISTRATION
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    clearAuthError();

    const error = validateForm();

    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError('');
    setSubmitting(true);

    try {
      const userData = {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      };

      if (form.phoneNumber.trim()) {
        userData.phoneNumber =
          form.phoneNumber.trim();
      }

      if (form.city.trim()) {
        userData.city = form.city.trim();
      }

      if (form.address.trim()) {
        userData.address = form.address.trim();
      }

      const response = await register(userData);

      setRegisteredUser(response.user);

      setForm(initialForm);

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } catch {
      // Authentication context handles API errors.
    } finally {
      setSubmitting(false);
    }
  }

  const errorMessage =
    validationError || authError;

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <>
      <style>{`
        .ac-register-page {
          min-height: 100vh;
          min-height: 100dvh;
          background: #f4f8f5;
          font-family: 'Inter', sans-serif;
          color: #183b2b;
          padding-bottom: 35px;
        }

        .ac-register-header {
          background: white;
          border-bottom: 1px solid #e1eae3;
          padding: 18px 6%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .ac-register-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: 'Poppins', sans-serif;
          font-weight: 700;
          font-size: 23px;
          color: #14532d;
          letter-spacing: -0.7px;
        }

        .ac-register-logo-icon {
          width: 43px;
          height: 43px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #17683d;
          color: #d5f58d;
          border-radius: 13px;
        }

        .ac-register-back {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #17683d;
          text-decoration: none;
          font-size: 14px;
          font-weight: 600;
        }

        .ac-register-back:hover {
          color: #0d4226;
        }

        .ac-register-container {
          width: min(760px, 92%);
          margin: 38px auto 0;
        }

        .ac-register-card {
          background: white;
          padding: 40px;
          border: 1px solid #e0eae2;
          border-radius: 22px;
          box-shadow: 0 10px 35px
            rgba(20,83,45,0.05);
        }

        .ac-register-heading {
          text-align: center;
          margin-bottom: 30px;
        }

        .ac-register-heading h1 {
          font-family: 'Poppins', sans-serif;
          font-size: 30px;
          font-weight: 700;
          color: #143b28;
          letter-spacing: -0.9px;
          margin-bottom: 10px;
        }

        .ac-register-heading p {
          color: #718078;
          font-size: 14px;
          line-height: 1.6;
          margin: 0;
        }

        .ac-register-section {
          margin-bottom: 28px;
        }

        .ac-register-section-title {
          font-family: 'Poppins', sans-serif;
          font-size: 16px;
          font-weight: 600;
          color: #173f2a;
          margin-bottom: 16px;
        }

        .ac-register-roles {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
        }

        .ac-register-role {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 22px 10px;
          border: 1.5px solid #dce6de;
          border-radius: 15px;
          background: #ffffff;
          cursor: pointer;
          transition: all 0.2s ease;
          color: #456352;
        }

        .ac-register-role:hover {
          background: #f4faf5;
          border-color: #7ab88c;
          transform: translateY(-2px);
        }

        .ac-register-role.selected {
          background: #edf8ef;
          border-color: #19864c;
          box-shadow: 0 0 0 2px
            rgba(25,134,76,0.08);
          color: #17683d;
        }

        .ac-register-role-icon {
          width: 46px;
          height: 46px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 13px;
          background: #edf6ef;
          color: #17683d;
        }

        .ac-register-role.selected
        .ac-register-role-icon {
          background: #17683d;
          color: white;
        }

        .ac-register-role strong {
          font-size: 14px;
          font-weight: 600;
        }

        .ac-register-role small {
          font-size: 12px;
          color: #718078;
        }

        .ac-register-selected-icon {
          position: absolute;
          top: 10px;
          right: 10px;
          color: #19864c;
        }

        .ac-register-divider {
          height: 1px;
          background: #e9efea;
          margin: 28px 0;
        }

        .ac-register-label {
          display: block;
          margin-bottom: 8px;
          font-size: 13px;
          font-weight: 600;
          color: #294638;
        }

        .ac-register-required {
          color: #dc2626;
        }

        .ac-register-optional {
          color: #84938a;
          font-weight: 400;
          font-size: 12px;
        }

        .ac-register-input {
          width: 100%;
          height: 50px;
          padding: 0 15px;
          border: 1.5px solid #dce5df;
          background: #fbfdfb;
          border-radius: 11px;
          font-size: 14px;
          color: #183b2b;
          outline: none;
          transition: all 0.2s ease;
        }

        .ac-register-input::placeholder {
          color: #94a49a;
        }

        .ac-register-input:focus {
          background: white;
          border-color: #19864c;
          box-shadow: 0 0 0 4px
            rgba(25,134,76,0.09);
        }

        .ac-register-textarea {
          min-height: 90px;
          padding: 13px 15px;
          resize: vertical;
        }

        .ac-register-password-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .ac-register-password-wrapper input {
          padding-right: 48px;
        }

        .ac-register-eye {
          position: absolute;
          right: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: transparent;
          border: none;
          color: #819187;
          padding: 8px;
          cursor: pointer;
          border-radius: 8px;
        }

        .ac-register-eye:hover {
          color: #17683d;
          background: #eaf5ed;
        }

        .ac-register-strength {
          display: flex;
          gap: 5px;
          margin-top: 10px;
        }

        .ac-register-strength-bar {
          height: 4px;
          flex: 1;
          border-radius: 5px;
          transition: background 0.2s ease;
        }

        .ac-register-strength-label {
          font-size: 12px;
          font-weight: 600;
          margin-top: 6px;
        }

        .ac-register-hint {
          font-size: 12px;
          color: #718078;
          margin-top: 7px;
          margin-bottom: 0;
          line-height: 1.5;
        }

        .ac-register-notice {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          border: 1px solid #dcebdd;
          background: #f1f8f2;
          border-radius: 12px;
          margin-bottom: 22px;
          color: #27613e;
          font-size: 13px;
          line-height: 1.7;
        }

        .ac-register-notice svg,
        .ac-register-error svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .ac-register-error {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #b91c1c;
          border-radius: 12px;
          padding: 15px;
          margin-bottom: 20px;
          font-size: 13px;
          line-height: 1.6;
        }

        .ac-register-submit {
          width: 100%;
          min-height: 54px;
          border: none;
          background: #17683d;
          color: white;
          border-radius: 12px;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          text-decoration: none;
          transition: all 0.2s ease;
        }

        .ac-register-submit:hover:not(:disabled) {
          background: #10542f;
          color: white;
          transform: translateY(-2px);
          box-shadow: 0 8px 20px
            rgba(23,104,61,0.18);
        }

        .ac-register-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .ac-register-login {
          text-align: center;
          font-size: 14px;
          color: #718078;
          margin-top: 24px;
          margin-bottom: 0;
        }

        .ac-register-login a {
          text-decoration: none;
          font-weight: 600;
          color: #17683d;
        }

        .ac-register-login a:hover {
          text-decoration: underline;
        }

        .ac-register-footer {
          text-align: center;
          font-size: 12px;
          color: #819187;
          margin-top: 25px;
        }

        .ac-register-success {
          text-align: center;
          max-width: 520px;
          margin: 60px auto;
        }

        .ac-register-success-icon {
          width: 85px;
          height: 85px;
          margin: 0 auto 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #e5f6e9;
          color: #15803d;
        }

        .ac-register-success h1 {
          font-family: 'Poppins', sans-serif;
          font-size: 27px;
          font-weight: 700;
          color: #143b28;
          margin-bottom: 16px;
        }

        .ac-register-success p {
          color: #64776b;
          font-size: 14px;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .ac-register-pending {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 8px;
          background: #fffbeb;
          color: #a16207;
          border: 1px solid #fde68a;
          padding: 14px;
          border-radius: 12px;
          margin: 24px 0;
          font-size: 14px;
          font-weight: 600;
        }

        .ac-register-spinner {
          animation: acRegisterSpin 0.8s linear infinite;
        }

        @keyframes acRegisterSpin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 650px) {
          .ac-register-header {
            padding: 16px 4%;
          }

          .ac-register-logo {
            font-size: 19px;
          }

          .ac-register-logo-icon {
            width: 38px;
            height: 38px;
          }

          .ac-register-back {
            font-size: 12px;
          }

          .ac-register-container {
            margin-top: 22px;
          }

          .ac-register-card {
            padding: 25px 20px;
            border-radius: 17px;
          }

          .ac-register-heading h1 {
            font-size: 25px;
          }

          .ac-register-roles {
            grid-template-columns: 1fr;
            gap: 10px;
          }

          .ac-register-role {
            flex-direction: row;
            justify-content: flex-start;
            padding: 15px;
            gap: 12px;
          }

          .ac-register-role small {
            display: none;
          }

          .ac-register-selected-icon {
            top: 50%;
            right: 16px;
            transform: translateY(-50%);
          }

          .ac-register-input {
            font-size: 16px;
          }

          .ac-register-success {
            margin-top: 30px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-register-page * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div className="ac-register-page">

        {/* HEADER */}

        <header className="ac-register-header">

          <div className="ac-register-logo">

            <div className="ac-register-logo-icon">
              <Sprout size={26} />
            </div>

            <span>AgriConnect</span>

          </div>

          <Link
            to="/login"
            className="ac-register-back"
            onClick={clearAuthError}
          >
            <ArrowLeft size={17} />

            Back to login
          </Link>

        </header>

        <main className="ac-register-container">

          {/* REGISTRATION SUCCESS SCREEN */}

          {registeredUser ? (

            <section className="ac-register-card ac-register-success">

              <div className="ac-register-success-icon">
                <CheckCircle2 size={46} />
              </div>

              <h1>Registration successful!</h1>

              <p>
                Welcome to AgriConnect,{' '}
                <strong>
                  {registeredUser.fullName}
                </strong>.
              </p>

              <p>
                Your account has been created using{' '}
                <strong>
                  {registeredUser.email}
                </strong>.
              </p>

              <div className="ac-register-pending">
                <Clock3 size={20} />

                Awaiting administrator approval
              </div>

              <p>
                Your account is currently under review.
                You can sign in once an administrator
                activates your account.
              </p>

              <Link
                to="/login"
                className="ac-register-submit mt-4"
                onClick={clearAuthError}
              >
                Return to login

                <ArrowRight size={19} />
              </Link>

            </section>

          ) : (

            <section className="ac-register-card">

              {/* PAGE HEADING */}

              <div className="ac-register-heading">

                <h1>Create your account</h1>

                <p>
                  Join AgriConnect and become part of
                  our agricultural marketplace.
                </p>

              </div>

              <form
                onSubmit={handleSubmit}
                noValidate
              >

                <fieldset
                  disabled={submitting}
                  className="border-0 p-0 m-0"
                >

                  {/* ROLE SELECTION */}

                  <div className="ac-register-section">

                    <h2 className="ac-register-section-title">
                      Choose your account type
                      <span className="ac-register-required">
                        {' '}*
                      </span>
                    </h2>

                    <div className="ac-register-roles">

                      {registrationRoles.map((role) => {
                        const Icon = role.icon;

                        const selected =
                          form.role === role.value;

                        return (
                          <button
                            key={role.value}
                            type="button"
                            className={
                              `ac-register-role ${
                                selected ? 'selected' : ''
                              }`
                            }
                            aria-pressed={selected}
                            onClick={() => {
                              selectRole(role.value);
                            }}
                          >

                            <div className="ac-register-role-icon">
                              <Icon size={25} />
                            </div>

                            <strong>
                              {role.title}
                            </strong>

                            <small>
                              {role.description}
                            </small>

                            {selected && (
                              <CheckCircle2
                                size={19}
                                className="ac-register-selected-icon"
                              />
                            )}

                          </button>
                        );
                      })}

                    </div>
                  </div>

                  <div className="ac-register-divider" />

                  {/* PERSONAL INFORMATION */}

                  <div className="ac-register-section">

                    <h2 className="ac-register-section-title">
                      Personal information
                    </h2>

                    <div className="row g-3">

                      {/* FULL NAME */}

                      <div className="col-md-6">

                        <label
                          htmlFor="fullName"
                          className="ac-register-label"
                        >
                          Full name
                          <span className="ac-register-required">
                            {' '}*
                          </span>
                        </label>

                        <input
                          id="fullName"
                          type="text"
                          name="fullName"
                          className="ac-register-input"
                          placeholder="Enter your full name"
                          value={form.fullName}
                          onChange={handleChange}
                          autoComplete="name"
                          maxLength={100}
                          required
                        />

                      </div>

                      {/* EMAIL */}

                      <div className="col-md-6">

                        <label
                          htmlFor="email"
                          className="ac-register-label"
                        >
                          Email address
                          <span className="ac-register-required">
                            {' '}*
                          </span>
                        </label>

                        <input
                          id="email"
                          type="email"
                          name="email"
                          className="ac-register-input"
                          placeholder="example@email.com"
                          value={form.email}
                          onChange={handleChange}
                          autoComplete="email"
                          maxLength={255}
                          required
                        />

                      </div>

                      {/* PHONE NUMBER */}

                      <div className="col-md-6">

                        <label
                          htmlFor="phoneNumber"
                          className="ac-register-label"
                        >
                          Phone number{' '}

                          <span className="ac-register-optional">
                            (Optional)
                          </span>
                        </label>

                        <input
                          id="phoneNumber"
                          type="tel"
                          name="phoneNumber"
                          className="ac-register-input"
                          placeholder="03001234567"
                          value={form.phoneNumber}
                          onChange={handleChange}
                          autoComplete="tel"
                          maxLength={16}
                        />

                      </div>

                      {/* CITY */}

                      <div className="col-md-6">

                        <label
                          htmlFor="city"
                          className="ac-register-label"
                        >
                          City{' '}

                          <span className="ac-register-optional">
                            (Optional)
                          </span>
                        </label>

                        <input
                          id="city"
                          type="text"
                          name="city"
                          className="ac-register-input"
                          placeholder="Islamabad"
                          value={form.city}
                          onChange={handleChange}
                          autoComplete="address-level2"
                          maxLength={100}
                        />

                      </div>

                      {/* ADDRESS */}

                      <div className="col-12">

                        <label
                          htmlFor="address"
                          className="ac-register-label"
                        >
                          Address{' '}

                          <span className="ac-register-optional">
                            (Optional)
                          </span>
                        </label>

                        <textarea
                          id="address"
                          name="address"
                          className="ac-register-input ac-register-textarea"
                          placeholder="Enter your complete address"
                          value={form.address}
                          onChange={handleChange}
                          autoComplete="street-address"
                          maxLength={500}
                          rows={3}
                        />

                      </div>

                    </div>
                  </div>

                  <div className="ac-register-divider" />

                  {/* PASSWORD SECTION */}

                  <div className="ac-register-section">

                    <h2 className="ac-register-section-title">
                      Account security
                    </h2>

                    <div className="row g-3">

                      {/* PASSWORD */}

                      <div className="col-md-6">

                        <label
                          htmlFor="password"
                          className="ac-register-label"
                        >
                          Password
                          <span className="ac-register-required">
                            {' '}*
                          </span>
                        </label>

                        <div className="ac-register-password-wrapper">

                          <input
                            id="password"
                            type={
                              showPassword
                                ? 'text'
                                : 'password'
                            }
                            name="password"
                            className="ac-register-input"
                            placeholder="Create a password"
                            value={form.password}
                            onChange={handleChange}
                            autoComplete="new-password"
                            required
                          />

                          <button
                            type="button"
                            className="ac-register-eye"
                            aria-label={
                              showPassword
                                ? 'Hide password'
                                : 'Show password'
                            }
                            aria-pressed={showPassword}
                            onClick={() => {
                              setShowPassword(!showPassword);
                            }}
                          >

                            {showPassword ? (
                              <EyeOff size={19} />
                            ) : (
                              <Eye size={19} />
                            )}

                          </button>

                        </div>

                        {form.password && (
                          <>
                            <div className="ac-register-strength">

                              {[1, 2, 3, 4].map((level) => (
                                <div
                                  key={level}
                                  className="ac-register-strength-bar"
                                  style={{
                                    background:
                                      level <= strength.score
                                        ? strength.color
                                        : '#e5e7eb',
                                  }}
                                />
                              ))}

                            </div>

                            <div
                              className="ac-register-strength-label"
                              style={{
                                color: strength.color,
                              }}
                            >
                              {strength.label}
                            </div>
                          </>
                        )}

                        <p className="ac-register-hint">
                          Use at least 8 characters.
                        </p>

                      </div>

                      {/* CONFIRM PASSWORD */}

                      <div className="col-md-6">

                        <label
                          htmlFor="confirmPassword"
                          className="ac-register-label"
                        >
                          Confirm password
                          <span className="ac-register-required">
                            {' '}*
                          </span>
                        </label>

                        <div className="ac-register-password-wrapper">

                          <input
                            id="confirmPassword"
                            type={
                              showConfirmPassword
                                ? 'text'
                                : 'password'
                            }
                            name="confirmPassword"
                            className="ac-register-input"
                            placeholder="Re-enter password"
                            value={form.confirmPassword}
                            onChange={handleChange}
                            autoComplete="new-password"
                            required
                          />

                          <button
                            type="button"
                            className="ac-register-eye"
                            aria-label={
                              showConfirmPassword
                                ? 'Hide confirmed password'
                                : 'Show confirmed password'
                            }
                            aria-pressed={showConfirmPassword}
                            onClick={() => {
                              setShowConfirmPassword(
                                !showConfirmPassword
                              );
                            }}
                          >

                            {showConfirmPassword ? (
                              <EyeOff size={19} />
                            ) : (
                              <Eye size={19} />
                            )}

                          </button>

                        </div>

                        {form.confirmPassword && (
                          <p
                            className="ac-register-hint"
                            style={{
                              color:
                                form.password ===
                                form.confirmPassword
                                  ? '#15803d'
                                  : '#dc2626',
                            }}
                          >
                            {form.password ===
                            form.confirmPassword
                              ? 'Passwords match'
                              : 'Passwords do not match'}
                          </p>
                        )}

                      </div>
                    </div>
                  </div>

                  {/* APPROVAL INFORMATION */}

                  <div className="ac-register-notice">

                    <ShieldCheck size={21} />

                    <div>
                      <strong>
                        Account approval required
                      </strong>

                      <br />

                      Your registration will be reviewed
                      by an administrator before you can
                      access your dashboard.
                    </div>

                  </div>

                  {/* ERROR MESSAGE */}

                  {errorMessage && (
                    <div
                      className="ac-register-error"
                      role="alert"
                    >
                      <AlertCircle size={19} />

                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* SUBMIT BUTTON */}

                  <button
                    type="submit"
                    className="ac-register-submit"
                    disabled={submitting}
                  >

                    {submitting ? (
                      <>
                        <LoaderCircle
                          size={20}
                          className="ac-register-spinner"
                        />

                        Creating account...
                      </>
                    ) : (
                      <>
                        Create account

                        <ArrowRight size={19} />
                      </>
                    )}

                  </button>

                </fieldset>

                {/* LOGIN LINK */}

                <p className="ac-register-login">
                  Already have an account?{' '}

                  <Link
                    to="/login"
                    onClick={clearAuthError}
                  >
                    Sign in
                  </Link>
                </p>

              </form>
            </section>

          )}

          <footer className="ac-register-footer">
            © {new Date().getFullYear()} AgriConnect.
            All rights reserved.
          </footer>

        </main>
      </div>
    </>
  );
}