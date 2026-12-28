import { useState } from 'react';

import {
  Link,
  useNavigate,
} from 'react-router-dom';

import {
  Sprout,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Truck,
  ShoppingBasket,
  Wheat,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';

import {
  useAuth,
  ROLES,
} from '../../context/AuthContext';

// ==========================================
// DASHBOARD ROUTES
// ==========================================

const dashboardRoutes = {
  [ROLES.ADMIN]: '/admin/dashboard',
  [ROLES.FARMER]: '/farmer/dashboard',
  [ROLES.BUYER]: '/buyer/dashboard',
  [ROLES.TRANSPORTER]: '/transporter/dashboard',
};

// ==========================================
// PLATFORM FEATURES
// ==========================================

const features = [
  {
    icon: Wheat,
    title: 'Direct crop trading',
    description:
      'Connect farmers directly with buyers.',
  },
  {
    icon: ShoppingBasket,
    title: 'Smart marketplace',
    description:
      'Discover crops and compare market prices.',
  },
  {
    icon: Truck,
    title: 'Integrated logistics',
    description:
      'Manage transportation and deliveries.',
  },
  {
    icon: ShieldCheck,
    title: 'Account protection',
    description:
      'Access features based on your account role.',
  },
];

// ==========================================
// LOGIN COMPONENT
// ==========================================

export default function Login() {
  const navigate = useNavigate();

  const {
    login,
    authError,
    clearAuthError,
    loading,
  } = useAuth();

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [validationError, setValidationError] =
    useState('');

  // ========================================
  // FORM VALIDATION
  // ========================================

  function validateForm() {
    if (!email.trim()) {
      return 'Please enter your email address.';
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      return 'Please enter a valid email address.';
    }

    if (!password) {
      return 'Please enter your password.';
    }

    return '';
  }

  // ========================================
  // CLEAR FORM ERRORS
  // ========================================

  function clearErrors() {
    setValidationError('');
    clearAuthError();
  }

  // ========================================
  // HANDLE LOGIN
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting || loading) {
      return;
    }

    clearErrors();

    const error = validateForm();

    if (error) {
      setValidationError(error);
      return;
    }

    setSubmitting(true);

    try {
      const user = await login(
        email.trim(),
        password
      );

      const dashboard = dashboardRoutes[user.role];

      if (!dashboard) {
        setValidationError(
          'Your account role is not supported.'
        );

        return;
      }

      navigate(dashboard, {
        replace: true,
      });
    } catch {
      // AuthContext provides the error message.
    } finally {
      setSubmitting(false);
    }
  }

  const errorMessage =
    validationError || authError;

  // ========================================
  // LOGIN PAGE INTERFACE
  // ========================================

  return (
    <>
      <style>{`
        .ac-login-page {
          min-height: 100vh;
          min-height: 100dvh;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #ffffff;
          font-family: 'Inter', sans-serif;
          color: #18382b;
        }

        .ac-login-brand {
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background: linear-gradient(
            145deg,
            #0a3526,
            #105439 65%,
            #17633f
          );
          padding: 48px 60px;
          color: white;
        }

        .ac-login-brand::before {
          content: '';
          position: absolute;
          width: 520px;
          height: 520px;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.09);
          right: -260px;
          top: -180px;
          pointer-events: none;
        }

        .ac-login-brand::after {
          content: '';
          position: absolute;
          width: 420px;
          height: 420px;
          border-radius: 50%;
          background: rgba(255,255,255,0.03);
          bottom: -230px;
          left: -180px;
          pointer-events: none;
        }

        .ac-login-logo {
          display: flex;
          align-items: center;
          gap: 12px;
          font-family: 'Poppins', sans-serif;
          font-size: 25px;
          font-weight: 700;
          letter-spacing: -0.8px;
          position: relative;
          z-index: 1;
        }

        .ac-login-logo-icon {
          width: 47px;
          height: 47px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #d5f58d;
          color: #12472e;
          border-radius: 14px;
        }

        .ac-login-brand-content {
          position: relative;
          z-index: 1;
          max-width: 510px;
          padding: 55px 0;
        }

        .ac-login-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(255,255,255,0.09);
          border: 1px solid rgba(255,255,255,0.15);
          border-radius: 30px;
          padding: 8px 16px;
          font-size: 12px;
          font-weight: 500;
          color: #d5f58d;
          margin-bottom: 25px;
        }

        .ac-login-brand h1 {
          font-family: 'Poppins', sans-serif;
          font-size: clamp(34px, 3.6vw, 56px);
          font-weight: 700;
          line-height: 1.2;
          letter-spacing: -1.6px;
          margin-bottom: 20px;
          color: white;
        }

        .ac-login-brand h1 span {
          color: #d5f58d;
        }

        .ac-login-intro {
          font-size: 15px;
          line-height: 1.8;
          color: #c4ded0;
          margin-bottom: 34px;
        }

        .ac-login-features {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        .ac-login-feature {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }

        .ac-login-feature-icon {
          min-width: 38px;
          height: 38px;
          display: flex;
          justify-content: center;
          align-items: center;
          background: rgba(255,255,255,0.10);
          color: #d5f58d;
          border-radius: 10px;
        }

        .ac-login-feature h3 {
          font-size: 14px;
          font-weight: 600;
          margin: 0 0 5px;
          color: white;
        }

        .ac-login-feature p {
          font-size: 12px;
          line-height: 1.6;
          color: #b8d6c7;
          margin: 0;
        }

        .ac-login-copyright {
          font-size: 12px;
          color: #b8d6c7;
          position: relative;
          z-index: 1;
        }

        .ac-login-form-section {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 48px;
          background: #ffffff;
        }

        .ac-login-form-box {
          width: 100%;
          max-width: 420px;
        }

        .ac-login-mobile-logo {
          display: none;
          color: #145d38;
          margin-bottom: 40px;
        }

        .ac-login-welcome-icon {
          width: 58px;
          height: 58px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #edf7f0;
          color: #17683d;
          border-radius: 16px;
          margin-bottom: 24px;
        }

        .ac-login-form-box h2 {
          font-family: 'Poppins', sans-serif;
          font-size: 32px;
          font-weight: 700;
          color: #143b28;
          letter-spacing: -1px;
          margin-bottom: 10px;
        }

        .ac-login-subtitle {
          font-size: 14px;
          color: #718078;
          line-height: 1.7;
          margin-bottom: 30px;
        }

        .ac-login-field {
          margin-bottom: 22px;
        }

        .ac-login-label {
          display: block;
          font-size: 14px;
          font-weight: 600;
          color: #263e31;
          margin-bottom: 9px;
        }

        .ac-login-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .ac-login-input-icon {
          position: absolute;
          left: 17px;
          color: #82948a;
          pointer-events: none;
        }

        .ac-login-input {
          width: 100%;
          height: 54px;
          border: 1.5px solid #dce5df;
          border-radius: 12px;
          background: #fbfdfb;
          padding: 0 48px;
          outline: none;
          color: #203b2d;
          font-size: 14px;
          transition: all 0.2s ease;
        }

        .ac-login-input::placeholder {
          color: #94a49a;
        }

        .ac-login-input:focus {
          background: #ffffff;
          border-color: #19864c;
          box-shadow: 0 0 0 4px rgba(25,134,76,0.10);
        }

        .ac-login-password-toggle {
          position: absolute;
          right: 10px;
          background: transparent;
          border: none;
          color: #7a8c81;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 9px;
          border-radius: 8px;
          cursor: pointer;
        }

        .ac-login-password-toggle:hover {
          background: #eaf5ed;
          color: #17683d;
        }

        .ac-login-submit {
          width: 100%;
          height: 54px;
          margin-top: 5px;
          border: none;
          border-radius: 12px;
          background: #17683d;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .ac-login-submit:hover:not(:disabled) {
          background: #10542f;
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(23,104,61,0.18);
        }

        .ac-login-submit:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .ac-login-error {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 14px 16px;
          margin-bottom: 22px;
          border: 1px solid #fecaca;
          background: #fef2f2;
          border-radius: 12px;
          color: #b91c1c;
          font-size: 13px;
          line-height: 1.6;
        }

        .ac-login-error svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .ac-login-register {
          text-align: center;
          font-size: 14px;
          color: #718078;
          margin-top: 26px;
          margin-bottom: 0;
        }

        .ac-login-register a {
          color: #17683d;
          font-weight: 600;
          text-decoration: none;
        }

        .ac-login-register a:hover {
          text-decoration: underline;
        }

        .ac-login-security {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border-top: 1px solid #edf0ee;
          margin-top: 32px;
          padding-top: 22px;
          font-size: 12px;
          color: #718078;
        }

        .ac-login-spinner {
          animation: acLoginSpin 0.8s linear infinite;
        }

        @keyframes acLoginSpin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 1100px) {
          .ac-login-brand {
            padding: 40px;
          }

          .ac-login-features {
            grid-template-columns: 1fr;
            gap: 18px;
          }
        }

        @media (max-width: 850px) {
          .ac-login-page {
            grid-template-columns: 1fr;
            background: #f5faf6;
          }

          .ac-login-brand {
            display: none;
          }

          .ac-login-form-section {
            padding: 35px 24px;
            background: #f5faf6;
          }

          .ac-login-form-box {
            background: white;
            border: 1px solid #e1ebe4;
            border-radius: 22px;
            padding: 35px;
            box-shadow: 0 15px 45px rgba(16,70,35,0.06);
          }

          .ac-login-mobile-logo {
            display: flex;
          }

          .ac-login-welcome-icon {
            display: none;
          }
        }

        @media (max-width: 480px) {
          .ac-login-form-section {
            padding: 18px;
          }

          .ac-login-form-box {
            padding: 28px 20px;
          }

          .ac-login-form-box h2 {
            font-size: 27px;
          }

          .ac-login-input {
            font-size: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-login-page * {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <main className="ac-login-page">

        {/* LEFT SIDE — BRANDING */}

        <section className="ac-login-brand">

          <div className="ac-login-logo">
            <div className="ac-login-logo-icon">
              <Sprout size={28} />
            </div>

            <span>AgriConnect</span>
          </div>

          <div className="ac-login-brand-content">

            <div className="ac-login-badge">
              <Sprout size={15} />
              Smart Agricultural Marketplace
            </div>

            <h1>
              Growing together.
              <br />
              <span>Trading smarter.</span>
            </h1>

            <p className="ac-login-intro">
              Bringing farmers, buyers and transporters
              together through one connected agricultural
              marketplace.
            </p>

            <div className="ac-login-features">

              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    className="ac-login-feature"
                    key={feature.title}
                  >
                    <div className="ac-login-feature-icon">
                      <Icon size={20} />
                    </div>

                    <div>
                      <h3>{feature.title}</h3>

                      <p>{feature.description}</p>
                    </div>
                  </div>
                );
              })}

            </div>
          </div>

          <div className="ac-login-copyright">
            © {new Date().getFullYear()} AgriConnect.
            All rights reserved.
          </div>

        </section>

        {/* RIGHT SIDE — LOGIN FORM */}

        <section className="ac-login-form-section">

          <div className="ac-login-form-box">

            <div className="ac-login-logo ac-login-mobile-logo">
              <div className="ac-login-logo-icon">
                <Sprout size={27} />
              </div>

              <span>AgriConnect</span>
            </div>

            <div className="ac-login-welcome-icon">
              <Sprout size={30} />
            </div>

            <h2>Welcome back!</h2>

            <p className="ac-login-subtitle">
              Sign in to your AgriConnect account
              to continue.
            </p>

            {/* ERROR MESSAGE */}

            {errorMessage && (
              <div
                className="ac-login-error"
                role="alert"
              >
                <AlertCircle size={18} />

                <span>{errorMessage}</span>
              </div>
            )}

            {/* LOGIN FORM */}

            <form
              onSubmit={handleSubmit}
              noValidate
            >

              {/* EMAIL ADDRESS */}

              <div className="ac-login-field">

                <label
                  htmlFor="login-email"
                  className="ac-login-label"
                >
                  Email address
                </label>

                <div className="ac-login-input-wrapper">

                  <Mail
                    size={19}
                    className="ac-login-input-icon"
                  />

                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    className="ac-login-input"
                    placeholder="Enter your email address"
                    value={email}
                    autoComplete="email"
                    required
                    disabled={submitting}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      clearErrors();
                    }}
                  />

                </div>
              </div>

              {/* PASSWORD */}

              <div className="ac-login-field">

                <label
                  htmlFor="login-password"
                  className="ac-login-label"
                >
                  Password
                </label>

                <div className="ac-login-input-wrapper">

                  <LockKeyhole
                    size={19}
                    className="ac-login-input-icon"
                  />

                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="ac-login-input"
                    placeholder="Enter your password"
                    value={password}
                    autoComplete="current-password"
                    required
                    disabled={submitting}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      clearErrors();
                    }}
                  />

                  <button
                    type="button"
                    className="ac-login-password-toggle"
                    onClick={() => {
                      setShowPassword(!showPassword);
                    }}
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>
              </div>

              {/* LOGIN BUTTON */}

              <button
                type="submit"
                className="ac-login-submit"
                disabled={submitting || loading}
              >
                {submitting || loading ? (
                  <>
                    <LoaderCircle
                      size={20}
                      className="ac-login-spinner"
                    />

                    {submitting
                      ? 'Signing in...'
                      : 'Checking session...'}
                  </>
                ) : (
                  <>
                    Sign in

                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            {/* REGISTRATION LINK */}

            <p className="ac-login-register">
              Don't have an account?{' '}

              <Link
                to="/register"
                onClick={clearErrors}
              >
                Create account
              </Link>
            </p>

            {/* SECURITY INFORMATION */}

            <div className="ac-login-security">
              <ShieldCheck size={16} />

              <span>
                Protected by account authentication
              </span>
            </div>

          </div>
        </section>
      </main>
    </>
  );
}