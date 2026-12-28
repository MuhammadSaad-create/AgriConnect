import {
  useEffect,
  useState,
} from 'react';

import {
  Truck,
  Package,
  MapPin,
  RefreshCw,
  CheckCircle2,
  Scale,
  CalendarDays,
  Navigation,
  ClipboardList,
  X,
  Send,
  Info,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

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

const TRANSPORT_STATUSES = [
  'READY_FOR_PICKUP',
  'IN_TRANSIT',
  'DELIVERED',
  'COMPLETED',
];

const INITIAL_FORM = {
  pickup: '',
  region: '',
  weightKg: '',
};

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
// FORMAT CURRENCY
// ==========================================

function formatCurrency(value) {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

// ==========================================
// FORMAT STATUS
// ==========================================

function formatStatus(status) {
  return String(status || '')
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// FETCH TRANSPORTATION ORDERS
// ==========================================

async function fetchOrders(signal) {
  let page = 1;

  let totalPages = 1;

  const records = new Map();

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
      if (
        TRANSPORT_STATUSES.includes(
          order.status
        )
      ) {
        records.set(order.id, order);
      }
    });

    totalPages = Number(data.totalPages) || 0;

    page += 1;
  } while (page <= totalPages);

  return Array.from(records.values());
}

// ==========================================
// MAIN TRANSPORTATION COMPONENT
// ==========================================

export default function Transportation() {

  // ========================================
  // DATA STATES
  // ========================================

  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [revision, setRevision] = useState(0);

  // ========================================
  // SEARCH AND FILTER STATES
  // ========================================

  const [search, setSearch] = useState('');

  const [status, setStatus] = useState('');

  const [page, setPage] = useState(1);

  // ========================================
  // BOOKING FORM STATES
  // ========================================

  const [selectedOrder, setSelectedOrder] =
    useState(null);

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [formError, setFormError] =
    useState('');

  const [confirmOpen, setConfirmOpen] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  // Track confirmed bookings during this visit.

  const [bookedOrders, setBookedOrders] =
    useState([]);

  // ========================================
  // LOAD ORDERS FROM BACKEND
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadOrders() {
      setLoading(true);

      setError('');

      try {
        const records = await fetchOrders(
          signal
        );

        if (!signal.aborted) {
          setOrders(records);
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

    loadOrders();

    return () => {
      controller.abort();
    };
  }, [revision]);

  // ========================================
  // REFRESH TRANSPORTATION RECORDS
  // ========================================

  function refresh() {
    if (submitting) {
      return;
    }

    closeForm();

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // TRANSPORTATION STATISTICS
  // ========================================

  const readyOrders = orders.filter(
    (order) =>
      order.status === 'READY_FOR_PICKUP'
  ).length;

  const transitOrders = orders.filter(
    (order) =>
      order.status === 'IN_TRANSIT'
  ).length;

  const deliveredOrders = orders.filter(
    (order) =>
      order.status === 'DELIVERED'
  ).length;

  const completedOrders = orders.filter(
    (order) =>
      order.status === 'COMPLETED'
  ).length;

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const searchTerm = search
    .trim()
    .toLowerCase();

  const filteredOrders = orders.filter(
    (order) => {
      const matchesSearch =
        String(order.orderNumber || '')
          .toLowerCase()
          .includes(searchTerm) ||

        String(order.deliveryAddress || '')
          .toLowerCase()
          .includes(searchTerm);

      const matchesStatus =
        !status || order.status === status;

      return matchesSearch && matchesStatus;
    }
  );

  // ========================================
  // PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(
      filteredOrders.length / PAGE_SIZE
    )
  );

  const currentPage = Math.min(
    page,
    lastPage
  );

  const start =
    (currentPage - 1) * PAGE_SIZE;

  const visibleOrders = filteredOrders.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // RESET FILTERS
  // ========================================

  function clearFilters() {
    setSearch('');

    setStatus('');

    setPage(1);
  }

  // ========================================
  // OPEN TRANSPORTATION FORM
  // ========================================

  function openForm(order) {
    if (
      order.status !== 'READY_FOR_PICKUP' ||
      bookedOrders.includes(order.id) ||
      submitting
    ) {
      return;
    }

    setSelectedOrder(order);

    setForm(INITIAL_FORM);

    setFormError('');

    setSuccess('');

    requestAnimationFrame(() => {
      document
        .getElementById('transport-form')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
  }

  // ========================================
  // CLOSE TRANSPORTATION FORM
  // ========================================

  function closeForm() {
    setSelectedOrder(null);

    setForm(INITIAL_FORM);

    setFormError('');

    setConfirmOpen(false);
  }

  // ========================================
  // HANDLE FORM INPUT
  // ========================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError('');
  }

  // ========================================
  // VALIDATE TRANSPORTATION FORM
  // ========================================

  function validateForm() {
    const pickup = form.pickup.trim();

    const region = form.region.trim();

    const weight = Number(form.weightKg);

    if (
      pickup.length < 5 ||
      pickup.length > 240
    ) {
      return (
        'Pickup address must contain ' +
        'between 5 and 240 characters.'
      );
    }

    if (
      region.length < 2 ||
      region.length > 80
    ) {
      return (
        'Region must contain between ' +
        '2 and 80 characters.'
      );
    }

    if (
      !Number.isInteger(weight) ||
      weight < 1 ||
      weight > 100000
    ) {
      return (
        'Weight must be a whole number ' +
        'between 1 and 100,000 kg.'
      );
    }

    return '';
  }

  // ========================================
  // REVIEW TRANSPORTATION REQUEST
  // ========================================

  function handleSubmit(event) {
    event.preventDefault();

    if (!selectedOrder || submitting) {
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);

      return;
    }

    setFormError('');

    setConfirmOpen(true);
  }

  // ========================================
  // MARK BOOKING AS REQUESTED
  // ========================================

  function markBooked(orderId) {
    setBookedOrders((previous) =>
      previous.includes(orderId)
        ? previous
        : [...previous, orderId]
    );
  }

  // ========================================
  // SUBMIT TRANSPORTATION REQUEST
  // ========================================

  async function confirmBooking() {
    if (!selectedOrder || submitting) {
      return;
    }

    const order = selectedOrder;

    const validationError = validateForm();

    if (validationError) {
      throw new Error(validationError);
    }

    setSubmitting(true);

    try {
      const payload = {
        pickup: form.pickup.trim(),

        region: form.region.trim(),

        weightKg: Number(form.weightKg),
      };

      const { data } = await api.post(
        `/transport/orders/${order.id}`,
        payload
      );

      if (
        !data?.id ||
        data.orderId !== order.id
      ) {
        throw new Error(
          'The booking response could not be verified.'
        );
      }

      markBooked(order.id);

      closeForm();

      setSuccess(
        `Transportation requested successfully ` +
        `for order ${order.orderNumber}.`
      );

      setRevision(
        (previous) => previous + 1
      );
    } catch (err) {
      const message = getErrorMessage(err);

      // Handle an existing booking safely.

      if (
        err.response?.status === 409 &&
        /already booked/i.test(message)
      ) {
        markBooked(order.id);

        closeForm();

        setSuccess(
          `Transportation has already been ` +
          `requested for ${order.orderNumber}.`
        );

        return;
      }

      throw new Error(message);
    } finally {
      setSubmitting(false);
    }
  }

  // ========================================
  // DISPLAY ORDER ACTION
  // ========================================

  function renderAction(order) {
    if (order.status === 'READY_FOR_PICKUP') {
      if (bookedOrders.includes(order.id)) {
        return (
          <span className="d-inline-flex align-items-center gap-2 text-success fw-semibold">

            <CheckCircle2 size={16} />

            Requested

          </span>
        );
      }

      return (
        <button
          type="button"
          className="ac-btn ac-btn-primary ac-btn-sm"
          onClick={() => openForm(order)}
          disabled={submitting}
        >

          <Truck size={15} />

          Request transport

        </button>
      );
    }

    if (order.status === 'IN_TRANSIT') {
      return (
        <span className="d-inline-flex align-items-center gap-2 text-primary">

          <Navigation size={16} />

          On the way

        </span>
      );
    }

    if (order.status === 'DELIVERED') {
      return (
        <span className="d-inline-flex align-items-center gap-2 text-success">

          <CheckCircle2 size={16} />

          Delivered

        </span>
      );
    }

    return (
      <span className="d-inline-flex align-items-center gap-2 text-success">

        <CheckCircle2 size={16} />

        Completed

      </span>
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
        title="Transportation"
        description="Request transport for prepared orders and monitor delivery progress."
        icon={Truck}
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
      {/* TRANSPORTATION STATISTICS          */}
      {/* ================================== */}

      <div className="ac-grid ac-grid-4 ac-page-section">

        <StatCard
          title="Ready for pickup"
          value={readyOrders}
          icon={Package}
          color="orange"
          description="Prepared orders"
          loading={loading}
        />

        <StatCard
          title="In transit"
          value={transitOrders}
          icon={Truck}
          color="blue"
          description="Currently being transported"
          loading={loading}
        />

        <StatCard
          title="Delivered"
          value={deliveredOrders}
          icon={MapPin}
          color="purple"
          description="Awaiting buyer confirmation"
          loading={loading}
        />

        <StatCard
          title="Completed"
          value={completedOrders}
          icon={CheckCircle2}
          color="green"
          description="Completed orders"
          loading={loading}
        />

      </div>

      {/* ================================== */}
      {/* INFORMATION MESSAGE                */}
      {/* ================================== */}

      <div
        className="ac-alert ac-alert-info d-flex align-items-start gap-2 mb-4"
        role="note"
      >

        <Info
          size={19}
          className="flex-shrink-0 mt-1"
        />

        <div>

          <strong>
            How transportation works
          </strong>

          <div className="mt-1">

            Mark an order as ready for pickup
            from Incoming Orders. Enter the pickup
            location and shipment weight here.
            Eligible transporters can then accept
            your request.

          </div>

          <div className="mt-1 ac-text-small">

            An order may remain ready for pickup
            until the transporter collects it.
            The system prevents duplicate bookings.

          </div>

        </div>

      </div>

      {/* ================================== */}
      {/* TRANSPORTATION REQUEST FORM        */}
      {/* ================================== */}

      {selectedOrder && (

        <section
          id="transport-form"
          className="ac-card ac-page-section"
          style={{
            scrollMarginTop: '100px',
          }}
        >

          <div className="ac-card-header">

            <div className="d-flex align-items-center gap-2">

              <Truck
                size={21}
                className="text-success"
              />

              <h3 className="mb-0">
                Request transportation
              </h3>

            </div>

            <button
              type="button"
              className="ac-btn ac-btn-light ac-btn-sm"
              onClick={closeForm}
              disabled={submitting}
              aria-label="Close transportation form"
            >

              <X size={18} />

            </button>

          </div>

          <div className="ac-card-body">

            {/* SELECTED ORDER SUMMARY */}

            <div
              className="p-3 rounded-3 mb-4"
              style={{
                background: '#f3f8f4',
                border: '1px solid #dce9df',
              }}
            >

              <div className="ac-grid ac-grid-3">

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
                    Requested delivery date
                  </div>

                  <strong>

                    {formatDate(
                      selectedOrder.requestedDeliveryDate
                    )}

                  </strong>

                </div>

                <div>

                  <div className="ac-text-muted ac-text-small mb-1">
                    Order amount
                  </div>

                  <strong className="text-success">

                    {formatCurrency(
                      selectedOrder.totalAmount
                    )}

                  </strong>

                </div>

              </div>

              <div className="mt-3">

                <div className="ac-text-muted ac-text-small mb-1">
                  Delivery address
                </div>

                <div className="d-flex align-items-start gap-2">

                  <MapPin
                    size={17}
                    className="text-success flex-shrink-0 mt-1"
                  />

                  <span className="ac-wrap-text">

                    {selectedOrder.deliveryAddress}

                  </span>

                </div>

              </div>

            </div>

            {/* FORM VALIDATION ERROR */}

            {formError && (

              <div
                className="alert alert-danger"
                role="alert"
              >

                {formError}

              </div>

            )}

            {/* BOOKING FORM */}

            <form onSubmit={handleSubmit}>

              <div className="mb-3">

                <label
                  htmlFor="pickup"
                  className="form-label fw-semibold"
                >

                  <MapPin
                    size={16}
                    className="me-2"
                  />

                  Pickup address

                  <span className="text-danger">
                    {' '}*
                  </span>

                </label>

                <textarea
                  id="pickup"
                  name="pickup"
                  className="form-control"
                  rows={3}
                  placeholder="Enter your complete farm or warehouse address"
                  value={form.pickup}
                  onChange={handleChange}
                  minLength={5}
                  maxLength={240}
                  disabled={submitting}
                  required
                />

                <div className="form-text d-flex justify-content-between gap-2">

                  <span>
                    Enter the location where the
                    transporter will collect the crops.
                  </span>

                  <span>
                    {form.pickup.length}/240
                  </span>

                </div>

              </div>

              <div className="ac-grid ac-grid-2">

                {/* REGION */}

                <div className="mb-3">

                  <label
                    htmlFor="region"
                    className="form-label fw-semibold"
                  >

                    <Navigation
                      size={16}
                      className="me-2"
                    />

                    Pickup region

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <input
                    id="region"
                    name="region"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Rawalpindi"
                    value={form.region}
                    onChange={handleChange}
                    minLength={2}
                    maxLength={80}
                    disabled={submitting}
                    required
                  />

                  <div className="form-text">
                    Enter the pickup city or district.
                  </div>

                </div>

                {/* SHIPMENT WEIGHT */}

                <div className="mb-3">

                  <label
                    htmlFor="weightKg"
                    className="form-label fw-semibold"
                  >

                    <Scale
                      size={16}
                      className="me-2"
                    />

                    Shipment weight

                    <span className="text-danger">
                      {' '}*
                    </span>

                  </label>

                  <div className="input-group">

                    <input
                      id="weightKg"
                      name="weightKg"
                      type="number"
                      className="form-control"
                      placeholder="e.g. 500"
                      value={form.weightKg}
                      onChange={handleChange}
                      min={1}
                      max={100000}
                      step={1}
                      disabled={submitting}
                      required
                    />

                    <span className="input-group-text">
                      kg
                    </span>

                  </div>

                  <div className="form-text">
                    Enter the total shipment weight
                    in whole kilograms.
                  </div>

                </div>

              </div>

              {/* FORM ACTIONS */}

              <div className="d-flex justify-content-end flex-wrap gap-2 mt-3">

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
                  disabled={submitting}
                >

                  <Send size={16} />

                  {submitting
                    ? 'Submitting...'
                    : 'Request transportation'}

                </button>

              </div>

            </form>

          </div>

        </section>

      )}

      {/* ================================== */}
      {/* TRANSPORTATION RECORDS             */}
      {/* ================================== */}

      <section className="ac-card">

        <div className="ac-card-header">

          <div className="d-flex align-items-center gap-2">

            <ClipboardList
              size={20}
              className="text-success"
            />

            <h3 className="mb-0">
              Transportation records
            </h3>

          </div>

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
              placeholder="Search order or address"
              ariaLabel="Search transportation orders"
            />

            <div className="ac-toolbar-right">

              <select
                className="ac-filter-select"
                aria-label="Filter by order status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);

                  setPage(1);
                }}
              >

                <option value="">
                  All statuses
                </option>

                {TRANSPORT_STATUSES.map(
                  (item) => (

                    <option
                      key={item}
                      value={item}
                    >

                      {formatStatus(item)}

                    </option>

                  )
                )}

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

          {/* LOADING STATE */}

          {loading ? (

            <LoadingSpinner
              message="Loading transportation records..."
            />

          ) : error ? (

            <ErrorMessage
              message={error}
              onRetry={refresh}
            />

          ) : !filteredOrders.length ? (

            <EmptyState
              icon={Truck}
              title={
                orders.length
                  ? 'No matching orders'
                  : 'No transportation records'
              }
              description={
                orders.length
                  ? 'Try another search or clear your filters.'
                  : 'Orders will appear here when they are ready for pickup.'
              }
              actionLabel={
                orders.length
                  ? 'Clear filters'
                  : 'Refresh'
              }
              onAction={
                orders.length
                  ? clearFilters
                  : refresh
              }
            />

          ) : (

            <>

              {/* ORDERS TABLE */}

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>

                      <th scope="col">
                        Order
                      </th>

                      <th scope="col">
                        Delivery address
                      </th>

                      <th scope="col">
                        Requested date
                      </th>

                      <th scope="col">
                        Status
                      </th>

                      <th scope="col">
                        Action
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {visibleOrders.map((order) => (

                      <tr key={order.id}>

                        {/* ORDER INFORMATION */}

                        <td>

                          <div className="ac-table-primary-text">

                            {order.orderNumber}

                          </div>

                          <div className="ac-table-secondary-text">

                            {formatCurrency(
                              order.totalAmount
                            )}

                          </div>

                        </td>

                        {/* DELIVERY ADDRESS */}

                        <td>

                          <div
                            className="d-flex align-items-start gap-2"
                            style={{
                              minWidth: '160px',
                              maxWidth: '260px',
                              whiteSpace: 'normal',
                            }}
                          >

                            <MapPin
                              size={16}
                              className="text-success flex-shrink-0 mt-1"
                            />

                            <span className="ac-wrap-text">

                              {order.deliveryAddress}

                            </span>

                          </div>

                        </td>

                        {/* DELIVERY DATE */}

                        <td>

                          <div className="d-flex align-items-center gap-2">

                            <CalendarDays
                              size={16}
                              className="text-secondary"
                            />

                            {formatDate(
                              order.requestedDeliveryDate
                            )}

                          </div>

                        </td>

                        {/* ORDER STATUS */}

                        <td>

                          <StatusBadge
                            status={order.status}
                            label={formatStatus(
                              order.status
                            )}
                          />

                        </td>

                        {/* TRANSPORTATION ACTION */}

                        <td>

                          <div className="ac-table-actions">

                            {renderAction(order)}

                          </div>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

              {/* PAGINATION */}

              <Pagination
                currentPage={currentPage}
                totalItems={filteredOrders.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />

            </>

          )}

        </div>

      </section>

      {/* ================================== */}
      {/* CONFIRM TRANSPORTATION REQUEST     */}
      {/* ================================== */}

      {confirmOpen && selectedOrder && (

        <ConfirmDialog
          open
          title="Confirm transportation request?"
          message={
            `Request transportation for order ` +
            `${selectedOrder.orderNumber} ` +
            `with a shipment weight of ` +
            `${form.weightKg} kg from ` +
            `${form.pickup.trim()}, ` +
            `${form.region.trim()}? ` +
            `Eligible transporters will be able ` +
            `to accept this job.`
          }
          confirmText="Confirm request"
          cancelText="Cancel"
          variant="success"
          loading={submitting}
          onConfirm={confirmBooking}
          onCancel={() => {
            if (!submitting) {
              setConfirmOpen(false);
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