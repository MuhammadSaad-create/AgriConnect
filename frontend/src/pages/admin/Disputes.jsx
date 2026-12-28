import {
  useEffect,
  useState,
} from 'react';

import {
  Scale,
  RefreshCw,
  Eye,
  X,
  CheckCircle2,
  Clock3,
  FileText,
  Package,
  MessageSquare,
  ShieldCheck,
  CalendarDays,
  MapPin,
  Receipt,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  Pagination,
  SearchBar,
  StatCard,
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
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
// FORMAT PRICE
// ==========================================

function formatPrice(value) {
  if (value === null || value === undefined) {
    return '—';
  }

  const amount = String(value);

  if (!/^\d+(\.\d+)?$/.test(amount)) {
    return '—';
  }

  const [whole, decimal = ''] = amount.split('.');

  return (
    'PKR ' +
    BigInt(whole).toLocaleString('en-PK') +
    '.' +
    decimal.padEnd(2, '0').slice(0, 2)
  );
}

// ==========================================
// NORMALIZE DATABASE RESPONSE
// ==========================================

function normalizeDispute(dispute) {
  return {
    ...dispute,

    orderId:
      dispute.order_id ?? dispute.orderId,

    createdAt:
      dispute.created_at ?? dispute.createdAt,

    resolvedBy:
      dispute.resolved_by ?? dispute.resolvedBy,
  };
}

// ==========================================
// INFORMATION FIELD COMPONENT
// ==========================================

function InfoField({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="d-flex align-items-start gap-3">

      <div className="ac-avatar">
        <Icon size={19} />
      </div>

      <div style={{ minWidth: 0 }}>

        <div className="ac-text-muted ac-text-small mb-1">
          {label}
        </div>

        <div className="ac-wrap-text fw-semibold">
          {value || '—'}
        </div>

      </div>

    </div>
  );
}

// ==========================================
// DISPUTE REVIEW COMPONENT
// ==========================================

function DisputeReview({
  dispute,
  onClose,
  onResolved,
}) {
  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  const [resolution, setResolution] =
    useState('');

  const [formError, setFormError] =
    useState('');

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  const [saving, setSaving] = useState(false);

  // ========================================
  // FETCH ASSOCIATED ORDER
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadOrder() {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get(
          `/orders/${dispute.orderId}`,
          { signal }
        );

        if (
          !data?.id ||
          data.id !== dispute.orderId ||
          !Array.isArray(data.items)
        ) {
          throw new Error(
            'Unexpected order response.'
          );
        }

        if (!signal.aborted) {
          setOrder(data);
        }

      } catch (err) {
        if (!signal.aborted) {
          setOrder(null);
          setError(getErrorMessage(err));
        }
      } finally {
        if (!signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadOrder();

    return () => controller.abort();

  }, [dispute.orderId, revision]);

  // ========================================
  // VALIDATE RESOLUTION
  // ========================================

  function handleSubmit(event) {
    event.preventDefault();

    const text = resolution.trim();

    if (text.length < 5) {
      setFormError(
        'Resolution must contain at least 5 characters.'
      );
      return;
    }

    if (text.length > 500) {
      setFormError(
        'Resolution cannot exceed 500 characters.'
      );
      return;
    }

    if (!order || order.status !== 'DELIVERED') {
      setFormError(
        'The associated order must have delivered status.'
      );
      return;
    }

    setFormError('');
    setConfirmOpen(true);
  }

  // ========================================
  // RESOLVE DISPUTE
  // ========================================

  async function resolveDispute() {
    if (saving) return;

    setSaving(true);

    try {
      const { data } = await api.patch(
        `/disputes/${dispute.orderId}/resolve`,
        {
          resolution: resolution.trim(),
        }
      );

      if (
        !data?.id ||
        data.id !== dispute.id ||
        data.status !== 'RESOLVED'
      ) {
        throw new Error(
          'Resolution could not be confirmed. Refresh the dispute queue.'
        );
      }

      setConfirmOpen(false);

      onResolved(
        dispute.id,
        'Dispute resolved successfully.'
      );

    } catch (err) {
      throw new Error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // REVIEW INTERFACE
  // ========================================

  return (
    <section className="ac-card">

      {/* REVIEW HEADER */}

      <div className="ac-card-header">

        <h3>
          <Scale size={20} className="me-2" />
          Review dispute
        </h3>

        <button
          type="button"
          className="ac-btn ac-btn-light ac-btn-sm"
          onClick={onClose}
          disabled={saving}
        >
          <X size={16} />
          Close
        </button>

      </div>

      <div className="ac-card-body">

        {/* DISPUTE INFORMATION */}

        <div className="ac-grid ac-grid-2 mb-4">

          <InfoField
            icon={FileText}
            label="Dispute ID"
            value={dispute.id}
          />

          <InfoField
            icon={CalendarDays}
            label="Complaint submitted"
            value={formatDate(dispute.createdAt)}
          />

          <InfoField
            icon={Package}
            label="Order ID"
            value={dispute.orderId}
          />

          <div>

            <div className="ac-text-muted ac-text-small mb-2">
              Dispute status
            </div>

            <StatusBadge status={dispute.status} />

          </div>

        </div>

        {/* BUYER COMPLAINT */}

        <div className="ac-dispute-complaint mb-4">

          <h6 className="fw-semibold mb-2">

            <MessageSquare
              size={18}
              className="me-2"
            />

            Buyer complaint

          </h6>

          <p
            className="mb-0 ac-wrap-text"
            style={{ whiteSpace: 'pre-wrap' }}
          >
            {dispute.reason || 'No reason provided.'}
          </p>

        </div>

        {/* DELIVERY EVIDENCE */}

        <div className="ac-dispute-evidence mb-4">

          <h6 className="fw-semibold mb-2">

            <ShieldCheck
              size={18}
              className="me-2"
            />

            Delivery evidence

          </h6>

          <p
            className="mb-0 ac-wrap-text"
            style={{ whiteSpace: 'pre-wrap' }}
          >
            {dispute.evidence ||
              'No delivery evidence available.'}
          </p>

        </div>

        <hr />

        {/* ASSOCIATED ORDER */}

        <h5 className="fw-semibold mt-4 mb-3">

          <Package
            size={19}
            className="me-2"
          />

          Associated order

        </h5>

        {loading ? (

          <LoadingSpinner
            message="Loading associated order..."
          />

        ) : error ? (

          <ErrorMessage
            message={error}
            onRetry={() =>
              setRevision((previous) => previous + 1)
            }
          />

        ) : order ? (

          <>

            <div className="ac-grid ac-grid-2 mb-4">

              <InfoField
                icon={Receipt}
                label="Order number"
                value={order.orderNumber}
              />

              <InfoField
                icon={Receipt}
                label="Order amount"
                value={formatPrice(order.totalAmount)}
              />

              <InfoField
                icon={MapPin}
                label="Delivery address"
                value={order.deliveryAddress}
              />

              <InfoField
                icon={CalendarDays}
                label="Order placed"
                value={formatDate(order.createdAt)}
              />

            </div>

            <div className="mb-4">

              <div className="ac-text-muted ac-text-small mb-2">
                Current order status
              </div>

              <StatusBadge status={order.status} />

            </div>

            {/* ORDER ITEMS */}

            {order.items.length > 0 && (

              <div className="ac-table-wrapper mb-4">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Crop</th>
                      <th scope="col">Grade</th>
                      <th scope="col">Quantity</th>
                      <th scope="col">Unit price</th>
                      <th scope="col">Total</th>
                    </tr>

                  </thead>

                  <tbody>

                    {order.items.map((item) => (

                      <tr key={item.id}>

                        <td className="fw-semibold">
                          {item.title}
                        </td>

                        <td>
                          Grade {item.qualityGrade}
                        </td>

                        <td>
                          {item.quantity} {item.unit}
                        </td>

                        <td>
                          {formatPrice(
                            item.agreedUnitPrice
                          )}
                        </td>

                        <td>
                          {formatPrice(item.lineTotal)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}

            {/* ORDER STATUS WARNING */}

            {order.status !== 'DELIVERED' && (

              <div className="alert alert-warning">

                This order is no longer in delivered
                status. Refresh the dispute queue before
                continuing.

              </div>

            )}

          </>

        ) : null}

        <hr className="my-4" />

        {/* RESOLUTION FORM */}

        <form onSubmit={handleSubmit}>

          <h5 className="fw-semibold mb-3">

            <CheckCircle2
              size={19}
              className="me-2"
            />

            Administrator resolution

          </h5>

          <div className="mb-3">

            <label
              htmlFor="resolution"
              className="form-label fw-semibold"
            >
              Resolution remarks
              <span className="text-danger"> *</span>
            </label>

            <textarea
              id="resolution"
              className="form-control"
              rows={5}
              placeholder="Describe your investigation and the final decision..."
              value={resolution}
              onChange={(event) => {
                setResolution(event.target.value);
                setFormError('');
              }}
              minLength={5}
              maxLength={500}
              disabled={saving}
              required
            />

            <div className="d-flex justify-content-between mt-1">

              <small className="text-muted">
                Minimum 5 characters
              </small>

              <small className="text-muted">
                {resolution.length}/500
              </small>

            </div>

          </div>

          {formError && (

            <div
              className="alert alert-danger"
              role="alert"
            >
              {formError}
            </div>

          )}

          <div className="alert alert-info">

            Resolving a dispute records the administrator's
            decision and closes the complaint. Any financial
            adjustment must be handled separately.

          </div>

          {/* FORM ACTIONS */}

          <div className="d-flex flex-wrap gap-2">

            <button
              type="submit"
              className="ac-btn ac-btn-primary"
              disabled={
                saving ||
                loading ||
                !order ||
                order.status !== 'DELIVERED'
              }
            >

              {saving ? (

                <RefreshCw
                  size={16}
                  className="ac-spin"
                />

              ) : (

                <CheckCircle2 size={16} />

              )}

              {saving
                ? 'Resolving...'
                : 'Resolve dispute'}

            </button>

            <button
              type="button"
              className="ac-btn ac-btn-light"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

          </div>

        </form>

      </div>

      {/* CONFIRM RESOLUTION */}

      {confirmOpen && (

        <ConfirmDialog
          open
          title="Resolve this dispute?"
          message={
            `Your resolution for order ${
              order?.orderNumber || dispute.orderId
            } will be recorded and the complaint will be closed.`
          }
          confirmText="Confirm resolution"
          variant="success"
          onCancel={() => {
            if (!saving) {
              setConfirmOpen(false);
            }
          }}
          onConfirm={resolveDispute}
        />

      )}

    </section>
  );
}

// ==========================================
// MAIN DISPUTES COMPONENT
// ==========================================

export default function Disputes() {

  // DATA STATES

  const [disputes, setDisputes] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [revision, setRevision] = useState(0);

  // SEARCH AND PAGINATION

  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);

  // SELECTED DISPUTE

  const [selected, setSelected] = useState(null);

  // ========================================
  // FETCH OPEN DISPUTES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadDisputes() {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get(
          '/disputes/queue',
          { signal }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            'Unexpected dispute queue response.'
          );
        }

        if (!signal.aborted) {
          setDisputes(
            data.map(normalizeDispute)
          );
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

    loadDisputes();

    return () => controller.abort();

  }, [revision]);

  // ========================================
  // REFRESH QUEUE
  // ========================================

  function refresh() {
    setSelected(null);
    setPage(1);

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // SEARCH DISPUTES
  // ========================================

  const term = search.trim().toLowerCase();

  const filtered = disputes.filter((dispute) =>

    [
      dispute.id,
      dispute.orderId,
      dispute.reason,
      dispute.evidence,
    ].some((value) =>
      String(value || '')
        .toLowerCase()
        .includes(term)
    )

  );

  // ========================================
  // PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, lastPage);

  const start = (currentPage - 1) * PAGE_SIZE;

  const visible = filtered.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // OPEN DISPUTE
  // ========================================

  function openDispute(dispute) {
    setSuccess('');
    setSelected(dispute);

    requestAnimationFrame(() => {
      document
        .getElementById('dispute-review')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
  }

  // ========================================
  // HANDLE SUCCESSFUL RESOLUTION
  // ========================================

  function handleResolved(id, message) {
    setDisputes((previous) =>
      previous.filter(
        (dispute) => dispute.id !== id
      )
    );

    setSuccess(message);
    setSelected(null);
    setPage(1);

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // MAIN USER INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-dispute-complaint {
          background: #fff8ed;
          border: 1px solid #f4dfbd;
          border-radius: 14px;
          padding: 20px;
          color: #794711;
        }

        .ac-dispute-evidence {
          background: #eef6ff;
          border: 1px solid #d5e7fb;
          border-radius: 14px;
          padding: 20px;
          color: #23578b;
        }

        .ac-dispute-reason {
          max-width: 340px;
          white-space: normal;
          overflow-wrap: anywhere;
          line-height: 1.6;
        }

        .ac-dispute-id {
          font-family: monospace;
          font-size: 13px;
          color: #476454;
        }

        #dispute-review {
          scroll-margin-top: 100px;
        }

        .ac-dispute-selected {
          background: #f0f8f2;
        }

        @media (max-width: 768px) {
          .ac-dispute-complaint,
          .ac-dispute-evidence {
            padding: 15px;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Dispute management"
        description="Review buyer complaints, investigate delivery discrepancies and record resolutions."
        icon={Scale}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={loading || !!selected}
          >

            <RefreshCw
              size={16}
              className={loading ? 'ac-spin' : ''}
            />

            Refresh

          </button>
        }
      />

      {/* STATISTICS */}

      {!error && (

        <div className="ac-grid ac-grid-2">

          <StatCard
            title="Open disputes loaded"
            value={disputes.length}
            icon={Clock3}
            color="orange"
            description="Awaiting administrator review"
            loading={loading}
          />

          <StatCard
            title="Matching complaints"
            value={filtered.length}
            icon={FileText}
            color="blue"
            description="Based on current search"
            loading={loading}
          />

        </div>

      )}

      {/* SELECTED DISPUTE REVIEW */}

      {selected && (

        <div id="dispute-review">

          <DisputeReview
            key={selected.id}
            dispute={selected}
            onClose={() => setSelected(null)}
            onResolved={handleResolved}
          />

        </div>

      )}

      {/* DISPUTE QUEUE */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>Pending complaints</h3>

        </div>

        <div className="ac-card-body">

          {/* SEARCH TOOLBAR */}

          <div className="ac-toolbar">

            <SearchBar
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search by order ID or complaint"
              ariaLabel="Search disputes"
            />

            <div className="ac-toolbar-right">

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
              >
                Reset
              </button>

            </div>

          </div>

          {/* LOADING AND ERROR STATES */}

          {loading ? (

            <LoadingSpinner
              message="Loading disputes..."
            />

          ) : error ? (

            <ErrorMessage
              message={error}
              onRetry={refresh}
            />

          ) : !filtered.length ? (

            <EmptyState
              icon={Scale}
              title={
                disputes.length
                  ? 'No matching disputes'
                  : 'No pending disputes'
              }
              description={
                disputes.length
                  ? 'Try another order ID or complaint.'
                  : 'Buyer complaints will appear here when submitted.'
              }
              actionLabel={
                disputes.length
                  ? 'Clear search'
                  : 'Refresh'
              }
              onAction={
                disputes.length
                  ? () => {
                      setSearch('');
                      setPage(1);
                    }
                  : refresh
              }
            />

          ) : (

            <>

              <p className="ac-text-muted ac-text-small">

                Oldest complaints appear first.
                The queue returns up to 100 open disputes.

              </p>

              {/* DISPUTES TABLE */}

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Order ID</th>
                      <th scope="col">Complaint</th>
                      <th scope="col">Submitted</th>
                      <th scope="col">Status</th>
                      <th scope="col">Action</th>
                    </tr>

                  </thead>

                  <tbody>

                    {visible.map((dispute) => (

                      <tr
                        key={dispute.id}
                        className={
                          selected?.id === dispute.id
                            ? 'ac-dispute-selected'
                            : ''
                        }
                      >

                        {/* ORDER ID */}

                        <td>

                          <div
                            className="ac-dispute-id"
                            title={dispute.orderId}
                          >

                            {dispute.orderId
                              ?.slice(0, 8)
                              .toUpperCase()}

                            ...

                          </div>

                        </td>

                        {/* COMPLAINT REASON */}

                        <td>

                          <div className="ac-dispute-reason">

                            {dispute.reason?.length > 100
                              ? dispute.reason.slice(0, 100) +
                                '...'
                              : dispute.reason}

                          </div>

                        </td>

                        {/* SUBMISSION DATE */}

                        <td>

                          {formatDate(
                            dispute.createdAt
                          )}

                        </td>

                        {/* STATUS */}

                        <td>

                          <StatusBadge
                            status={dispute.status}
                          />

                        </td>

                        {/* REVIEW BUTTON */}

                        <td>

                          <button
                            type="button"
                            className="ac-btn ac-btn-sm ac-btn-primary"
                            disabled={!!selected}
                            onClick={() =>
                              openDispute(dispute)
                            }
                          >

                            <Eye size={15} />

                            {selected?.id === dispute.id
                              ? 'Reviewing'
                              : 'Review'}

                          </button>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

              {/* PAGINATION */}

              <Pagination
                currentPage={currentPage}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={(number) => {
                  setPage(number);
                }}
              />

            </>

          )}

        </div>

      </section>

      {/* SUCCESS NOTIFICATION */}

      <SuccessToast
        message={success}
        onClose={() => setSuccess('')}
      />

    </div>
  );
}