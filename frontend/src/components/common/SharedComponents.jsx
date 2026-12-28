import {
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Inbox,
  LoaderCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

// ==========================================
// 1. PAGE HEADER
// ==========================================

export function PageHeader({
  title,
  description,
  actions,
  icon: Icon,
}) {
  return (
    <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap mb-4">

      <div className="d-flex align-items-center gap-3">

        {Icon && (
          <div
            className="d-flex align-items-center justify-content-center"
            style={{
              width: '50px',
              minWidth: '50px',
              height: '50px',
              borderRadius: '14px',
              background: '#e7f5ea',
              color: '#17683d',
            }}
          >
            <Icon size={25} />
          </div>
        )}

        <div>

          <h2
            style={{
              fontFamily: 'Poppins, sans-serif',
              fontSize: '23px',
              fontWeight: 600,
              color: '#173d29',
              letterSpacing: '-0.6px',
              margin: 0,
            }}
          >
            {title}
          </h2>

          {description && (
            <p
              style={{
                color: '#718078',
                fontSize: '14px',
                margin: '6px 0 0',
                lineHeight: 1.6,
              }}
            >
              {description}
            </p>
          )}

        </div>
      </div>

      {actions && (
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {actions}
        </div>
      )}

    </div>
  );
}

// ==========================================
// 2. STATISTICS CARD
// ==========================================

const statColors = {
  green: {
    background: '#e8f6ec',
    color: '#15803d',
  },

  blue: {
    background: '#eaf2ff',
    color: '#2563eb',
  },

  orange: {
    background: '#fff5e5',
    color: '#c2410c',
  },

  red: {
    background: '#fef2f2',
    color: '#dc2626',
  },

  purple: {
    background: '#f3edff',
    color: '#7c3aed',
  },

  teal: {
    background: '#e6f7f5',
    color: '#0f766e',
  },
};

export function StatCard({
  title,
  value,
  icon: Icon,
  color = 'green',
  description,
  trend,
  trendLabel = 'Previous period',
  loading = false,
}) {
  const theme =
    statColors[color] || statColors.green;

  const hasTrend =
    typeof trend === 'number' &&
    Number.isFinite(trend);

  const trendColor =
    trend > 0
      ? '#15803d'
      : trend < 0
        ? '#dc2626'
        : '#64748b';

  return (
    <article
      className="ac-stat-card h-100"
      style={{
        background: '#ffffff',
        border: '1px solid #e1eae3',
        borderRadius: '18px',
        padding: '23px',
        boxShadow:
          '0 4px 14px rgba(16,61,44,0.03)',
      }}
    >

      <div className="d-flex align-items-center justify-content-between gap-3">

        <div
          style={{
            color: '#718078',
            fontSize: '14px',
            fontWeight: 500,
          }}
        >
          {title}
        </div>

        {Icon && (
          <div
            className="d-flex align-items-center justify-content-center"
            style={{
              width: '47px',
              minWidth: '47px',
              height: '47px',
              borderRadius: '14px',
              background: theme.background,
              color: theme.color,
            }}
          >
            <Icon size={24} />
          </div>
        )}

      </div>

      <div
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontWeight: 700,
          fontSize: '30px',
          color: '#143b28',
          marginTop: '12px',
          letterSpacing: '-0.8px',
          overflowWrap: 'anywhere',
        }}
      >

        {loading ? (
          <span
            className="spinner-border spinner-border-sm"
            role="status"
          >
            <span className="visually-hidden">
              Loading
            </span>
          </span>
        ) : (
          value ?? '—'
        )}

      </div>

      {description && (
        <p
          style={{
            color: '#718078',
            fontSize: '12px',
            margin: '8px 0 0',
            lineHeight: 1.6,
          }}
        >
          {description}
        </p>
      )}

      {hasTrend && !loading && (
        <div
          className="d-flex align-items-center gap-2 flex-wrap"
          style={{
            marginTop: '13px',
            fontSize: '12px',
          }}
        >

          <span
            className="d-flex align-items-center gap-1"
            style={{
              color: trendColor,
              fontWeight: 600,
            }}
          >

            {trend > 0 && (
              <ArrowUpRight size={16} />
            )}

            {trend < 0 && (
              <ArrowDownRight size={16} />
            )}

            {trend > 0 ? '+' : ''}
            {trend}%

          </span>

          <span style={{ color: '#819187' }}>
            {trendLabel}
          </span>

        </div>
      )}

    </article>
  );
}

// ==========================================
// 3. LOADING SPINNER
// ==========================================

export function LoadingSpinner({
  message = 'Loading data...',
  fullPage = false,
}) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center gap-3"
      role="status"
      aria-live="polite"
      style={{
        minHeight: fullPage ? '70vh' : '220px',
        padding: '30px',
        textAlign: 'center',
      }}
    >

      <div
        className="spinner-border"
        style={{
          width: '38px',
          height: '38px',
          color: '#17683d',
          borderWidth: '3px',
        }}
      />

      <div
        style={{
          color: '#718078',
          fontSize: '14px',
          fontWeight: 500,
        }}
      >
        {message}
      </div>

    </div>
  );
}

// ==========================================
// 4. REUSABLE SEARCH BAR
// ==========================================

export function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search records...',
  disabled = false,
  ariaLabel = 'Search records',
}) {
  return (
    <div
      className="position-relative d-flex align-items-center"
      style={{
        width: '100%',
        maxWidth: '420px',
      }}
    >

      <Search
        size={19}
        color="#819187"
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '15px',
          pointerEvents: 'none',
        }}
      />

      <input
        type="search"
        className="form-control"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        style={{
          height: '47px',
          borderRadius: '12px',
          borderColor: '#dce6de',
          paddingLeft: '44px',
          paddingRight: '42px',
          fontSize: '14px',
          color: '#183c2b',
          background: '#ffffff',
        }}
      />

      {value && !disabled && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="d-flex align-items-center justify-content-center"
          style={{
            position: 'absolute',
            right: '10px',
            width: '29px',
            height: '29px',
            border: 'none',
            background: '#edf5ef',
            color: '#527460',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>
      )}

    </div>
  );
}

// ==========================================
// 5. STATUS BADGES
// ==========================================

const badgeColors = {
  success: {
    background: '#e7f7ec',
    color: '#166534',
  },

  warning: {
    background: '#fff6df',
    color: '#92400e',
  },

  danger: {
    background: '#fef2f2',
    color: '#b91c1c',
  },

  info: {
    background: '#eaf2ff',
    color: '#1d4ed8',
  },

  purple: {
    background: '#f3edff',
    color: '#6d28d9',
  },

  neutral: {
    background: '#f1f5f4',
    color: '#52675b',
  },
};

const statusTypes = {
  ACTIVE: 'success',
  APPROVED: 'success',
  ACCEPTED: 'success',
  VERIFIED: 'success',
  COMPLETED: 'success',
  DELIVERED: 'success',
  CONFIRMED: 'success',
  PAID: 'success',
  RESOLVED: 'success',

  PENDING: 'warning',
  REQUESTED: 'warning',
  REPORTED: 'warning',
  AWAITING_APPROVAL: 'warning',

  REJECTED: 'danger',
  SUSPENDED: 'danger',
  CANCELLED: 'danger',
  FAILED: 'danger',
  DISPUTED: 'danger',

  PROCESSING: 'info',
  IN_TRANSIT: 'info',
  ASSIGNED: 'info',
  READY_FOR_PICKUP: 'info',
  OPEN: 'info',

  ADMIN: 'purple',
  FARMER: 'success',
  BUYER: 'info',
  TRANSPORTER: 'warning',

  INACTIVE: 'neutral',
  SOLD_OUT: 'neutral',
  CLOSED: 'neutral',
};

function formatBadgeText(value) {
  return String(value)
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

export function StatusBadge({
  status,
  label,
  type,
  showDot = true,
}) {
  const normalizedStatus =
    String(status || 'UNKNOWN').toUpperCase();

  const badgeType =
    type ||
    statusTypes[normalizedStatus] ||
    'neutral';

  const theme =
    badgeColors[badgeType] ||
    badgeColors.neutral;

  return (
    <span
      className="d-inline-flex align-items-center gap-2"
      style={{
        background: theme.background,
        color: theme.color,
        padding: '6px 11px',
        borderRadius: '30px',
        fontSize: '12px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >

      {showDot && (
        <Circle
          size={7}
          fill="currentColor"
          strokeWidth={0}
          aria-hidden="true"
        />
      )}

      {label || formatBadgeText(normalizedStatus)}

    </span>
  );
}

// ==========================================
// 6. EMPTY DATA SCREEN
// ==========================================

export function EmptyState({
  title = 'No records found',
  description = 'There are no records to display.',
  icon: Icon = Inbox,
  actionLabel,
  onAction,
}) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center text-center"
      style={{
        minHeight: '280px',
        padding: '40px 24px',
      }}
    >

      <div
        className="d-flex align-items-center justify-content-center mb-4"
        style={{
          width: '78px',
          height: '78px',
          borderRadius: '22px',
          background: '#edf7ef',
          color: '#17683d',
        }}
      >
        <Icon size={36} />
      </div>

      <h3
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontSize: '19px',
          fontWeight: 600,
          color: '#173d29',
          marginBottom: '10px',
        }}
      >
        {title}
      </h3>

      <p
        style={{
          maxWidth: '420px',
          color: '#718078',
          fontSize: '14px',
          lineHeight: 1.7,
          marginBottom: '20px',
        }}
      >
        {description}
      </p>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn btn-success"
          style={{
            background: '#17683d',
            borderColor: '#17683d',
            padding: '11px 20px',
            borderRadius: '11px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {actionLabel}
        </button>
      )}

    </div>
  );
}

// ==========================================
// 7. ERROR MESSAGE
// ==========================================

export function ErrorMessage({
  message = 'Something went wrong.',
  onRetry,
  onClose,
}) {
  return (
    <div
      role="alert"
      className="d-flex align-items-start gap-3 mb-3"
      style={{
        background: '#fef2f2',
        color: '#b91c1c',
        border: '1px solid #fecaca',
        borderRadius: '13px',
        padding: '17px',
      }}
    >

      <AlertCircle
        size={21}
        style={{
          flexShrink: 0,
          marginTop: '2px',
        }}
      />

      <div className="flex-grow-1">

        <div
          style={{
            fontSize: '14px',
            lineHeight: 1.7,
            overflowWrap: 'anywhere',
          }}
        >
          {message}
        </div>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn btn-sm btn-outline-danger mt-3 d-flex align-items-center gap-2"
          >
            <RefreshCw size={15} />

            Try again
          </button>
        )}

      </div>

      {onClose && (
        <button
          type="button"
          aria-label="Close error"
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#b91c1c',
            padding: '2px',
            cursor: 'pointer',
          }}
        >
          <X size={19} />
        </button>
      )}

    </div>
  );
}

// ==========================================
// 8. CONFIRMATION DIALOG
// ==========================================

export function ConfirmDialog({
  open,
  title = 'Confirm action',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
  loading = false,
}) {
  const dialogRef = useRef(null);

  const titleId = useId();

  const messageId = useId();

  const [submitting, setSubmitting] =
    useState(false);

  const [dialogError, setDialogError] =
    useState('');

  const busy = loading || submitting;

  const isDanger = variant === 'danger';

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open) {
      setDialogError('');

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  async function handleConfirm() {
    if (busy || !onConfirm) {
      return;
    }

    setSubmitting(true);
    setDialogError('');

    try {
      await onConfirm();
    } catch (error) {
      setDialogError(
        error?.message ||
        'Unable to complete this action.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <style>{`
        .ac-confirm-dialog {
          width: min(440px, calc(100vw - 32px));
          border: 1px solid #e1eae3;
          border-radius: 21px;
          background: white;
          padding: 30px;
          margin: auto;
          box-shadow:
            0 22px 65px rgba(0,0,0,0.16);
          font-family: 'Inter', sans-serif;
        }

        .ac-confirm-dialog::backdrop {
          background: rgba(10,32,20,0.48);
          backdrop-filter: blur(3px);
        }

        .ac-confirm-dialog[open] {
          animation: acConfirmOpen 0.18s ease;
        }

        @keyframes acConfirmOpen {
          from {
            opacity: 0;
            transform: translateY(10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-confirm-dialog[open] {
            animation: none;
          }
        }
      `}</style>

      <dialog
        ref={dialogRef}
        className="ac-confirm-dialog"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onCancel={(event) => {
          event.preventDefault();

          if (!busy) {
            onCancel?.();
          }
        }}
      >

        <div
          className="d-flex align-items-center justify-content-center mb-4"
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '17px',
            background: isDanger
              ? '#fef2f2'
              : '#e9f6ec',
            color: isDanger
              ? '#dc2626'
              : '#17683d',
          }}
        >

          {isDanger ? (
            <AlertTriangle size={29} />
          ) : (
            <CheckCircle2 size={29} />
          )}

        </div>

        <h3
          id={titleId}
          style={{
            fontFamily: 'Poppins, sans-serif',
            color: '#173d29',
            fontSize: '21px',
            fontWeight: 600,
            marginBottom: '12px',
          }}
        >
          {title}
        </h3>

        <p
          id={messageId}
          style={{
            color: '#718078',
            fontSize: '14px',
            lineHeight: 1.7,
            marginBottom: '25px',
          }}
        >
          {message}
        </p>

        {dialogError && (
          <ErrorMessage message={dialogError} />
        )}

        <div className="d-flex justify-content-end gap-2 flex-wrap">

          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={busy}
            onClick={() => onCancel?.()}
            style={{
              borderRadius: '10px',
              padding: '11px 18px',
              fontSize: '14px',
            }}
          >
            {cancelText}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className={
              `btn d-flex align-items-center gap-2 ${
                isDanger
                  ? 'btn-danger'
                  : 'btn-success'
              }`
            }
            style={{
              borderRadius: '10px',
              padding: '11px 18px',
              fontSize: '14px',
              fontWeight: 600,
            }}
          >

            {busy && (
              <span
                className="spinner-border spinner-border-sm"
                aria-hidden="true"
              />
            )}

            {busy ? 'Processing...' : confirmText}

          </button>

        </div>

      </dialog>
    </>
  );
}

// ==========================================
// 9. PAGINATION
// ==========================================

export function Pagination({
  currentPage = 1,
  totalItems = 0,
  pageSize = 10,
  onPageChange,
}) {
  if (pageSize <= 0 || totalItems <= 0) {
    return null;
  }

  const totalPages = Math.ceil(
    totalItems / pageSize
  );

  const page = Math.min(
    Math.max(currentPage, 1),
    totalPages
  );

  const firstItem =
    (page - 1) * pageSize + 1;

  const lastItem = Math.min(
    page * pageSize,
    totalItems
  );

  const startPage = Math.max(
    1,
    Math.min(page - 2, totalPages - 4)
  );

  const endPage = Math.min(
    totalPages,
    startPage + 4
  );

  const pages = [];

  for (
    let number = startPage;
    number <= endPage;
    number++
  ) {
    pages.push(number);
  }

  function changePage(number) {
    if (
      number >= 1 &&
      number <= totalPages &&
      number !== page
    ) {
      onPageChange?.(number);
    }
  }

  const buttonStyle = {
    minWidth: '37px',
    height: '37px',
    borderRadius: '9px',
    border: '1px solid #dce6de',
    background: '#ffffff',
    color: '#315b42',
    fontSize: '13px',
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <div
      className="d-flex align-items-center justify-content-between flex-wrap gap-3"
      style={{
        marginTop: '22px',
        paddingTop: '18px',
        borderTop: '1px solid #e6ede8',
      }}
    >

      <div
        style={{
          color: '#718078',
          fontSize: '13px',
        }}
      >
        Showing{' '}
        <strong>{firstItem}</strong>
        {' '}to{' '}
        <strong>{lastItem}</strong>
        {' '}of{' '}
        <strong>{totalItems}</strong>
        {' '}records
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="d-flex align-items-center gap-2 flex-wrap"
        >

          <button
            type="button"
            aria-label="Previous page"
            disabled={page === 1}
            onClick={() => changePage(page - 1)}
            style={{
              ...buttonStyle,
              opacity: page === 1 ? 0.4 : 1,
              cursor:
                page === 1
                  ? 'not-allowed'
                  : 'pointer',
            }}
          >
            <ChevronLeft size={18} />
          </button>

          {pages.map((number) => {
            const selected = number === page;

            return (
              <button
                key={number}
                type="button"
                aria-label={`Page ${number}`}
                aria-current={
                  selected ? 'page' : undefined
                }
                onClick={() => changePage(number)}
                style={{
                  ...buttonStyle,
                  background: selected
                    ? '#17683d'
                    : '#ffffff',
                  color: selected
                    ? '#ffffff'
                    : '#315b42',
                  borderColor: selected
                    ? '#17683d'
                    : '#dce6de',
                  cursor: 'pointer',
                }}
              >
                {number}
              </button>
            );
          })}

          <button
            type="button"
            aria-label="Next page"
            disabled={page === totalPages}
            onClick={() => changePage(page + 1)}
            style={{
              ...buttonStyle,
              opacity:
                page === totalPages ? 0.4 : 1,
              cursor:
                page === totalPages
                  ? 'not-allowed'
                  : 'pointer',
            }}
          >
            <ChevronRight size={18} />
          </button>

        </nav>
      )}

    </div>
  );
}

// ==========================================
// 10. SUCCESS NOTIFICATION TOAST
// ==========================================

export function SuccessToast({
  message,
  onClose,
  duration = 4000,
}) {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!message || duration <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      closeRef.current?.();
    }, duration);

    return () => {
      window.clearTimeout(timer);
    };
  }, [message, duration]);

  if (!message) {
    return null;
  }

  return (
    <>
      <style>{`
        .ac-success-toast {
          position: fixed;
          top: 22px;
          right: 22px;
          z-index: 1090;
          width: min(380px, calc(100vw - 32px));
          display: flex;
          align-items: flex-start;
          gap: 13px;
          padding: 18px;
          border: 1px solid #c8e8d1;
          border-left: 5px solid #15803d;
          background: #ffffff;
          border-radius: 14px;
          box-shadow:
            0 12px 35px rgba(16,61,44,0.14);
          animation: acToastEnter 0.25s ease;
          font-family: 'Inter', sans-serif;
        }

        @keyframes acToastEnter {
          from {
            opacity: 0;
            transform: translateY(-15px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 600px) {
          .ac-success-toast {
            right: 16px;
            top: 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ac-success-toast {
            animation: none;
          }
        }
      `}</style>

      <div
        className="ac-success-toast"
        role="status"
        aria-live="polite"
      >

        <CheckCircle2
          size={23}
          color="#15803d"
          style={{
            flexShrink: 0,
          }}
        />

        <div className="flex-grow-1">

          <div
            style={{
              color: '#166534',
              fontSize: '14px',
              fontWeight: 600,
              marginBottom: '4px',
            }}
          >
            Success
          </div>

          <div
            style={{
              color: '#527460',
              fontSize: '13px',
              lineHeight: 1.6,
              overflowWrap: 'anywhere',
            }}
          >
            {message}
          </div>

        </div>

        {onClose && (
          <button
            type="button"
            aria-label="Close notification"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#527460',
              padding: '2px',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        )}

      </div>
    </>
  );
}