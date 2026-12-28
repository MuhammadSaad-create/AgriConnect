import {
  useEffect,
  useState,
} from 'react';

import {
  Wallet,
  CreditCard,
  Banknote,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Receipt,
  Plus,
  X,
  Info,
  Landmark,
  CircleDollarSign,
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
  StatCard,
  LoadingSpinner,
  ErrorMessage,
  EmptyState,
  SearchBar,
  StatusBadge,
  Pagination,
  ConfirmDialog,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const INITIAL_FORM = {
  orderId: '',
  method: 'CASH',
  reference: '',
};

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
// FORMAT DATE AND TIME
// ==========================================

function formatDate(value) {
  if (!value) {
    return '—';
  }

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
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// PAYMENT METHOD LABEL
// ==========================================

function paymentMethod(method) {
  if (method === 'CASH') {
    return 'Cash';
  }

  if (method === 'BANK_RECORD') {
    return 'Bank transfer';
  }

  return method || '—';
}

// ==========================================
// FETCH DELIVERED BUYER ORDERS
// ==========================================

async function fetchDeliveredOrders(signal) {
  const records = new Map();

  let page = 1;

  let totalPages = 1;

  do {
    const { data } = await api.get(
      '/orders',
      {
        params: {
          page,
          limit: 100,
        },
        signal,
      }
    );

    if (!Array.isArray(data?.data)) {
      throw new Error(
        'Unexpected orders response.'
      );
    }

    data.data.forEach((order) => {
      if (order.status === 'DELIVERED') {
        records.set(order.id, order);
      }
    });

    totalPages = Number(data.totalPages) || 0;

    page += 1;
  } while (page <= totalPages);

  return Array.from(records.values());
}

// ==========================================
// MAIN PAYMENTS COMPONENT
// ==========================================

export default function Payments() {

  const { user } = useAuth();

  const isBuyer =
    user?.role === ROLES.BUYER;

  const isFarmer =
    user?.role === ROLES.FARMER;

  // ========================================
  // PAYMENT DATA STATES
  // ========================================

  const [payments, setPayments] =
    useState([]);

  const [orders, setOrders] =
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
  // SEARCH AND FILTER STATES
  // ========================================

  const [search, setSearch] =
    useState('');

  const [status, setStatus] =
    useState('');

  const [method, setMethod] =
    useState('');

  const [page, setPage] =
    useState(1);

  // ========================================
  // PAYMENT FORM STATES
  // ========================================

  const [showForm, setShowForm] =
    useState(false);

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [formError, setFormError] =
    useState('');

  const [confirmation, setConfirmation] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  // ========================================
  // LOAD PAYMENTS AND ORDERS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadPayments() {
      setLoading(true);

      setError('');

      try {
        const [
          paymentResponse,
          deliveredOrders,
        ] = await Promise.all([
          api.get('/payments/history', {
            signal,
          }),

          isBuyer
            ? fetchDeliveredOrders(signal)
            : Promise.resolve([]),
        ]);

        if (
          !Array.isArray(paymentResponse.data)
        ) {
          throw new Error(
            'Unexpected payment history response.'
          );
        }

        if (!signal.aborted) {
          setPayments(paymentResponse.data);

          setOrders(deliveredOrders);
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

    loadPayments();

    return () => {
      controller.abort();
    };
  }, [revision, isBuyer, user?.id]);

  // ========================================
  // REFRESH RECORDS
  // ========================================

  function refresh() {
    if (submitting) {
      return;
    }

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // PAYMENT STATISTICS
  // ========================================

  const confirmedPayments = payments.filter(
    (payment) =>
      payment.status === 'CONFIRMED'
  );

  const pendingPayments = payments.filter(
    (payment) =>
      payment.status === 'REPORTED'
  );

  const totalConfirmed = confirmedPayments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  );

  const totalPending = pendingPayments.reduce(
    (total, payment) =>
      total + Number(payment.amount || 0),
    0
  );

  // ========================================
  // EXCLUDE ALREADY REPORTED ORDERS
  // ========================================

  const paidOrderIds = new Set(
    payments.map(
      (payment) => payment.order_id
    )
  );

  const availableOrders = orders.filter(
    (order) => !paidOrderIds.has(order.id)
  );

  const selectedOrder = availableOrders.find(
    (order) => order.id === form.orderId
  );

  // ========================================
  // SEARCH AND FILTER PAYMENTS
  // ========================================

  const searchTerm = search
    .trim()
    .toLowerCase();

  const filteredPayments = payments.filter(
    (payment) => {
      const matchesSearch =
        String(payment.order_number || '')
          .toLowerCase()
          .includes(searchTerm) ||

        String(payment.reference || '')
          .toLowerCase()
          .includes(searchTerm);

      const matchesStatus =
        !status || payment.status === status;

      const matchesMethod =
        !method || payment.method === method;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesMethod
      );
    }
  );

  // ========================================
  // PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(
      filteredPayments.length / PAGE_SIZE
    )
  );

  const currentPage = Math.min(
    page,
    lastPage
  );

  const start =
    (currentPage - 1) * PAGE_SIZE;

  const visiblePayments = filteredPayments.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // RESET FILTERS
  // ========================================

  function clearFilters() {
    setSearch('');

    setStatus('');

    setMethod('');

    setPage(1);
  }

  // ========================================
  // OPEN PAYMENT FORM
  // ========================================

  function openForm() {
    setForm(INITIAL_FORM);

    setFormError('');

    setSuccess('');

    setShowForm(true);

    requestAnimationFrame(() => {
      document
        .getElementById('payment-form')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
  }

  // ========================================
  // CLOSE PAYMENT FORM
  // ========================================

  function closeForm() {
    setShowForm(false);

    setForm(INITIAL_FORM);

    setFormError('');
  }

  // ========================================
  // HANDLE INPUT CHANGES
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,

      [name]:
        name === 'reference'
          ? value.toUpperCase()
          : value,
    }));

    setFormError('');
  }

  // ========================================
  // VALIDATE PAYMENT FORM
  // ========================================

  function handleSubmit(event) {
    event.preventDefault();

    if (!isBuyer || submitting) {
      return;
    }

    if (!selectedOrder) {
      setFormError(
        'Please select a delivered order.'
      );

      return;
    }

    if (
      !['CASH', 'BANK_RECORD'].includes(
        form.method
      )
    ) {
      setFormError(
        'Please select a payment method.'
      );

      return;
    }

    const reference = form.reference.trim();

    if (!/^[A-Z0-9-]{4,64}$/.test(reference)) {
      setFormError(
        'Reference must contain 4 to 64 characters using uppercase letters, numbers or hyphens.'
      );

      return;
    }

    setFormError('');

    setConfirmation({
      type: 'REPORT',

      order: selectedOrder,

      method: form.method,

      reference,
    });
  }

  // ========================================
  // FARMER PAYMENT CONFIRMATION
  // ========================================

  function openConfirmation(payment) {
    if (
      !isFarmer ||
      payment.status !== 'REPORTED' ||
      submitting
    ) {
      return;
    }

    setSuccess('');

    setConfirmation({
      type: 'CONFIRM',
      payment,
    });
  }

  // ========================================
  // SUBMIT PAYMENT ACTION
  // ========================================

  async function submitPaymentAction() {
    if (!confirmation || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      if (
        confirmation.type === 'REPORT' &&
        isBuyer
      ) {
        const {
          order,
          method,
          reference,
        } = confirmation;

        const { data } = await api.post(
          `/payments/${order.id}`,
          {
            method,
            reference,
          }
        );

        if (
          data?.status !== 'REPORTED' ||
          data?.orderId !== order.id
        ) {
          throw new Error(
            'Payment response could not be verified.'
          );
        }

        closeForm();

        setSuccess(
          'Payment recorded successfully. Waiting for farmer confirmation.'
        );

      } else if (
        confirmation.type === 'CONFIRM' &&
        isFarmer
      ) {
        const { payment } = confirmation;

        const { data } = await api.patch(
          `/payments/${payment.order_id}/confirm`
        );

        if (
          data?.status !== 'CONFIRMED' ||
          data?.orderId !== payment.order_id
        ) {
          throw new Error(
            'Payment confirmation could not be verified.'
          );
        }

        setSuccess(
          'Payment confirmed successfully. The order is now completed.'
        );

      } else {
        throw new Error(
          'This payment action is unavailable.'
        );
      }

      setConfirmation(null);

      setPage(1);

      setRevision(
        (previous) => previous + 1
      );
    } catch (err) {
      throw new Error(
        getErrorMessage(err)
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ========================================
  // CONFIRMATION MESSAGE
  // ========================================

  function getConfirmationMessage() {
    if (!confirmation) {
      return '';
    }

    if (confirmation.type === 'REPORT') {
      return (
        `Record a payment of ` +
        `${formatCurrency(
          confirmation.order.totalAmount
        )} ` +
        `for order ` +
        `${confirmation.order.orderNumber} ` +
        `using ${paymentMethod(
          confirmation.method
        )}? ` +
        `Reference: ${confirmation.reference}. ` +
        `Only continue if you have already paid.`
      );
    }

    return (
      `Confirm that you have received ` +
      `${formatCurrency(
        confirmation.payment.amount
      )} ` +
      `for order ` +
      `${confirmation.payment.order_number}? ` +
      `This will complete the order.`
    );
  }

  // ========================================
  // PAGE INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* ================================== */}
      {/* PAGE HEADER                        */}
      {/* ================================== */}

      <PageHeader
        title="Payments"
        description={
          isBuyer
            ? 'Record payments and monitor your transaction history.'
            : 'Review incoming payments and confirm received amounts.'
        }
        icon={Wallet}
        actions={
          <div className="d-flex flex-wrap gap-2">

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

            {isBuyer && (

              <button
                type="button"
                className="ac-btn ac-btn-primary"
                onClick={openForm}
                disabled={
                  loading ||
                  submitting ||
                  Boolean(error)
                }
              >

                <Plus size={17} />

                Record payment

              </button>

            )}

          </div>
        }
      />

      {/* ================================== */}
      {/* PAYMENT STATISTICS                 */}
      {/* ================================== */}

      <div className="ac-grid ac-grid-4 ac-page-section">

        <StatCard
          title="Total records"
          value={payments.length}
          icon={Receipt}
          color="blue"
          description="Recent payment records"
          loading={loading}
        />

        <StatCard
          title="Pending confirmation"
          value={pendingPayments.length}
          icon={Clock3}
          color="orange"
          description={formatCurrency(
            totalPending
          )}
          loading={loading}
        />

        <StatCard
          title="Confirmed payments"
          value={confirmedPayments.length}
          icon={CheckCircle2}
          color="green"
          description="Verified transactions"
          loading={loading}
        />

        <StatCard
          title={
            isBuyer
              ? 'Confirmed spending'
              : 'Confirmed earnings'
          }
          value={formatCurrency(totalConfirmed)}
          icon={CircleDollarSign}
          color="purple"
          description="From recent payment records"
          loading={loading}
        />

      </div>

      {/* ================================== */}
      {/* PAYMENT INFORMATION                */}
      {/* ================================== */}

      <div
        className="ac-alert ac-alert-info d-flex align-items-start gap-2 mb-4"
        role="note"
      >

        <Info
          size={20}
          className="flex-shrink-0 mt-1"
        />

        <div>

          <strong>
            Payment instructions
          </strong>

          <div className="mt-1">

            {isBuyer
              ? 'Confirm delivery and complete your payment before submitting a payment record. The farmer will verify receipt.'
              : 'Confirm a payment only after you have received and verified the full amount. Confirmation completes the order.'}

          </div>

          <div className="mt-1 ac-text-small">

            AgriConnect records payment information.
            Actual money transfers take place
            outside the platform.

          </div>

        </div>

      </div>

      {/* ================================== */}
      {/* BUYER PAYMENT FORM                 */}
      {/* ================================== */}

      {isBuyer && showForm && (

        <section
          id="payment-form"
          className="ac-card ac-page-section"
          style={{
            scrollMarginTop: '100px',
          }}
        >

          <div className="ac-card-header">

            <div className="d-flex align-items-center gap-2">

              <CreditCard
                size={21}
                className="text-success"
              />

              <h3 className="mb-0">
                Record payment
              </h3>

            </div>

            <button
              type="button"
              className="ac-btn ac-btn-light ac-btn-sm"
              onClick={closeForm}
              disabled={submitting}
              aria-label="Close payment form"
            >

              <X size={18} />

            </button>

          </div>

          <div className="ac-card-body">

            {!availableOrders.length ? (

              <EmptyState
                icon={Receipt}
                title="No available orders"
                description="Delivered orders without a recent payment record will appear here."
                actionLabel="Refresh"
                onAction={refresh}
              />

            ) : (

              <form onSubmit={handleSubmit}>

                {formError && (

                  <div
                    className="alert alert-danger"
                    role="alert"
                  >
                    {formError}
                  </div>

                )}

                {/* ORDER SELECTION */}

                <div className="mb-3">

                  <label
                    htmlFor="orderId"
                    className="form-label fw-semibold"
                  >

                    Select order

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <select
                    id="orderId"
                    name="orderId"
                    className="form-select"
                    value={form.orderId}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                  >

                    <option value="">
                      Select a delivered order
                    </option>

                    {availableOrders.map((order) => (

                      <option
                        key={order.id}
                        value={order.id}
                      >

                        {order.orderNumber}
                        {' — '}
                        {formatCurrency(
                          order.totalAmount
                        )}

                      </option>

                    ))}

                  </select>

                  <div className="form-text">
                    Delivery must be confirmed
                    before recording payment.
                  </div>

                </div>

                {/* ORDER AMOUNT */}

                {selectedOrder && (

                  <div
                    className="p-3 rounded-3 mb-4"
                    style={{
                      background: '#f2f8f4',
                      border: '1px solid #dce9df',
                    }}
                  >

                    <div className="ac-grid ac-grid-2">

                      <div>

                        <div className="ac-text-muted ac-text-small mb-1">
                          Order number
                        </div>

                        <strong>
                          {selectedOrder.orderNumber}
                        </strong>

                      </div>

                      <div>

                        <div className="ac-text-muted ac-text-small mb-1">
                          Payment amount
                        </div>

                        <strong
                          className="text-success"
                          style={{
                            fontSize: '20px',
                          }}
                        >

                          {formatCurrency(
                            selectedOrder.totalAmount
                          )}

                        </strong>

                      </div>

                    </div>

                  </div>

                )}

                <div className="ac-grid ac-grid-2">

                  {/* PAYMENT METHOD */}

                  <div className="mb-3">

                    <label
                      htmlFor="method"
                      className="form-label fw-semibold"
                    >

                      Payment method

                      <span className="text-danger">
                        {' '}*
                      </span>

                    </label>

                    <select
                      id="method"
                      name="method"
                      className="form-select"
                      value={form.method}
                      onChange={handleChange}
                      disabled={submitting}
                      required
                    >

                      <option value="CASH">
                        Cash
                      </option>

                      <option value="BANK_RECORD">
                        Bank transfer
                      </option>

                    </select>

                  </div>

                  {/* TRANSACTION REFERENCE */}

                  <div className="mb-3">

                    <label
                      htmlFor="reference"
                      className="form-label fw-semibold"
                    >

                      Payment reference

                      <span className="text-danger">
                        {' '}*
                      </span>

                    </label>

                    <input
                      id="reference"
                      name="reference"
                      type="text"
                      className="form-control"
                      placeholder={
                        form.method === 'CASH'
                          ? 'e.g. CASH-1001'
                          : 'e.g. BANK-1001'
                      }
                      value={form.reference}
                      onChange={handleChange}
                      minLength={4}
                      maxLength={64}
                      disabled={submitting}
                      required
                    />

                    <div className="form-text">
                      Use a unique receipt or
                      transaction reference.
                    </div>

                  </div>

                </div>

                {/* FORM BUTTONS */}

                <div className="d-flex flex-wrap justify-content-end gap-2 mt-3">

                  <button
                    type="button"
                    className="ac-btn ac-btn-light"
                    onClick={closeForm}
                    disabled={submitting}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="ac-btn ac-btn-primary"
                    disabled={
                      submitting ||
                      loading ||
                      !selectedOrder
                    }
                  >

                    <CreditCard size={16} />

                    Record payment

                  </button>

                </div>

              </form>

            )}

          </div>

        </section>

      )}

      {/* ================================== */}
      {/* PAYMENT HISTORY                    */}
      {/* ================================== */}

      <section className="ac-card">

        <div className="ac-card-header">

          <div className="d-flex align-items-center gap-2">

            <Receipt
              size={20}
              className="text-success"
            />

            <h3 className="mb-0">
              Payment history
            </h3>

          </div>

          <span className="ac-text-muted ac-text-small">
            Latest 100 records
          </span>

        </div>

        <div className="ac-card-body">

          {/* SEARCH AND FILTER TOOLBAR */}

          <div className="ac-toolbar">

            <SearchBar
              value={search}
              onChange={(value) => {
                setSearch(value);

                setPage(1);
              }}
              placeholder="Search order or reference"
              ariaLabel="Search payments"
            />

            <div className="ac-toolbar-right">

              {/* STATUS FILTER */}

              <select
                className="ac-filter-select"
                aria-label="Filter payment status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);

                  setPage(1);
                }}
              >

                <option value="">
                  All statuses
                </option>

                <option value="REPORTED">
                  Pending confirmation
                </option>

                <option value="CONFIRMED">
                  Confirmed
                </option>

              </select>

              {/* PAYMENT METHOD FILTER */}

              <select
                className="ac-filter-select"
                aria-label="Filter payment method"
                value={method}
                onChange={(event) => {
                  setMethod(event.target.value);

                  setPage(1);
                }}
              >

                <option value="">
                  All methods
                </option>

                <option value="CASH">
                  Cash
                </option>

                <option value="BANK_RECORD">
                  Bank transfer
                </option>

              </select>

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={clearFilters}
              >
                Reset
              </button>

            </div>

          </div>

          {/* LOADING AND ERROR STATES */}

          {loading ? (

            <LoadingSpinner
              message="Loading payments..."
            />

          ) : error ? (

            <ErrorMessage
              message={error}
              onRetry={refresh}
            />

          ) : !filteredPayments.length ? (

            <EmptyState
              icon={Wallet}
              title={
                payments.length
                  ? 'No matching payments'
                  : 'No payments yet'
              }
              description={
                payments.length
                  ? 'Try another search or clear the filters.'
                  : 'Payment records will appear here once a buyer reports a payment.'
              }
              actionLabel={
                payments.length
                  ? 'Clear filters'
                  : 'Refresh'
              }
              onAction={
                payments.length
                  ? clearFilters
                  : refresh
              }
            />

          ) : (

            <>

              {/* PAYMENT TABLE */}

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>

                      <th scope="col">
                        Order
                      </th>

                      <th scope="col">
                        Amount
                      </th>

                      <th scope="col">
                        Method
                      </th>

                      <th scope="col">
                        Reference
                      </th>

                      <th scope="col">
                        Status
                      </th>

                      <th scope="col">
                        Date
                      </th>

                      {isFarmer && (
                        <th scope="col">
                          Action
                        </th>
                      )}

                    </tr>

                  </thead>

                  <tbody>

                    {visiblePayments.map(
                      (payment) => (

                        <tr key={payment.id}>

                          {/* ORDER NUMBER */}

                          <td>

                            <div className="ac-table-primary-text">

                              {payment.order_number}

                            </div>

                          </td>

                          {/* PAYMENT AMOUNT */}

                          <td>

                            <strong className="text-success">

                              {formatCurrency(
                                payment.amount
                              )}

                            </strong>

                          </td>

                          {/* PAYMENT METHOD */}

                          <td>

                            <div className="d-flex align-items-center gap-2">

                              {payment.method ===
                              'CASH' ? (

                                <Banknote
                                  size={17}
                                  className="text-success"
                                />

                              ) : (

                                <Landmark
                                  size={17}
                                  className="text-primary"
                                />

                              )}

                              {paymentMethod(
                                payment.method
                              )}

                            </div>

                          </td>

                          {/* REFERENCE */}

                          <td>

                            <span className="ac-wrap-text">

                              {payment.reference}

                            </span>

                          </td>

                          {/* PAYMENT STATUS */}

                          <td>

                            <StatusBadge
                              status={
                                payment.status ===
                                'CONFIRMED'
                                  ? 'CONFIRMED'
                                  : 'PENDING'
                              }
                              label={
                                payment.status ===
                                'CONFIRMED'
                                  ? 'Confirmed'
                                  : 'Reported'
                              }
                            />

                          </td>

                          {/* PAYMENT DATE */}

                          <td>

                            <span className="ac-text-muted ac-text-small">

                              {formatDate(
                                payment.created_at
                              )}

                            </span>

                          </td>

                          {/* FARMER ACTION */}

                          {isFarmer && (

                            <td>

                              {payment.status ===
                              'REPORTED' ? (

                                <button
                                  type="button"
                                  className="ac-btn ac-btn-primary ac-btn-sm"
                                  onClick={() =>
                                    openConfirmation(
                                      payment
                                    )
                                  }
                                  disabled={submitting}
                                >

                                  <CheckCircle2
                                    size={15}
                                  />

                                  Confirm receipt

                                </button>

                              ) : (

                                <span className="d-inline-flex align-items-center gap-1 text-success">

                                  <CheckCircle2
                                    size={16}
                                  />

                                  Received

                                </span>

                              )}

                            </td>

                          )}

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

              {/* PAGINATION */}

              <Pagination
                currentPage={currentPage}
                totalItems={
                  filteredPayments.length
                }
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />

            </>

          )}

        </div>

      </section>

      {/* ================================== */}
      {/* PAYMENT CONFIRMATION DIALOG        */}
      {/* ================================== */}

      {confirmation && (

        <ConfirmDialog
          open
          title={
            confirmation.type === 'REPORT'
              ? 'Record this payment?'
              : 'Confirm payment received?'
          }
          message={getConfirmationMessage()}
          confirmText={
            confirmation.type === 'REPORT'
              ? 'Record payment'
              : 'Confirm receipt'
          }
          cancelText="Cancel"
          variant="success"
          loading={submitting}
          onConfirm={submitPaymentAction}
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