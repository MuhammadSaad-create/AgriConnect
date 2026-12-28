import {
  useEffect,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import {
  ShoppingCart,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Package,
  Truck,
  Clock3,
  MapPin,
  CalendarDays,
  Receipt,
  History,
  X,
  ArrowRight,
  ClipboardList,
  UserRound,
  Wheat,
  Info,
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
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

// ==========================================
// ORDER ACTION CONFIGURATION
// ==========================================

const ORDER_ACTIONS = {

  REQUESTED: [
    {
      label: 'Accept',
      next: 'ACCEPTED',
      icon: CheckCircle2,
      variant: 'primary',
      description:
        'Accept this buyer request and proceed with order preparation.',
    },

    {
      label: 'Reject',
      next: 'REJECTED',
      icon: XCircle,
      variant: 'danger-outline',
      description:
        'Reject this order and release its reserved crop quantity back into available stock.',
    },
  ],

  ACCEPTED: [
    {
      label: 'Start processing',
      next: 'PROCESSING',
      icon: Package,
      variant: 'primary',
      description:
        'Start preparing the agricultural products for delivery.',
    },
  ],

  PROCESSING: [
    {
      label: 'Ready for pickup',
      next: 'READY_FOR_PICKUP',
      icon: Truck,
      variant: 'primary',
      description:
        'Confirm that the products are prepared and ready for transportation.',
    },
  ],

};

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
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// FORMAT DATE AND TIME
// ==========================================

function formatDateTime(value) {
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
// FORMAT ORDER STATUS
// ==========================================

function formatStatus(value) {
  return String(value || '')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

// ==========================================
// ORDER INFORMATION FIELD
// ==========================================

function OrderField({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="ac-incoming-field">

      <div className="ac-incoming-field-icon">

        <Icon size={19} />

      </div>

      <div style={{ minWidth: 0 }}>

        <div className="ac-text-muted ac-text-small mb-1">

          {label}

        </div>

        <div className="fw-semibold ac-wrap-text">

          {value || '—'}

        </div>

      </div>

    </div>
  );
}

// ==========================================
// ORDER ACTION BUTTONS
// ==========================================

function OrderActions({
  order,
  onAction,
  disabled,
  verified,
}) {

  const actions =
    ORDER_ACTIONS[order.status] || [];

  const allowedActions = actions.filter(
    (action) =>
      verified || action.next === 'REJECTED'
  );

  const transportAvailable =
    AVAILABLE_ROUTES.includes(
      '/farmer/transport'
    );

  if (
    order.status === 'READY_FOR_PICKUP' &&
    transportAvailable
  ) {
    return (
      <Link
        to="/farmer/transport"
        className="ac-btn ac-btn-primary ac-btn-sm"
      >

        <Truck size={15} />

        Transportation

        <ArrowRight size={14} />

      </Link>
    );
  }

  if (!allowedActions.length) {
    return null;
  }

  return (
    <>

      {allowedActions.map((action) => {

        const Icon = action.icon;

        return (

          <button
            key={action.next}
            type="button"
            className={
              `ac-btn ac-btn-sm ac-btn-${action.variant}`
            }
            disabled={disabled}
            onClick={() =>
              onAction(order, action)
            }
          >

            <Icon size={15} />

            {action.label}

          </button>

        );

      })}

    </>
  );
}

// ==========================================
// ORDER DETAILS COMPONENT
// ==========================================

function OrderDetails({
  orderId,
  onClose,
  onAction,
  disabled,
  verified,
}) {

  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  // ========================================
  // FETCH COMPLETE ORDER DETAILS
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    async function loadOrder() {

      setLoading(true);
      setError('');

      try {

        const { data } = await api.get(
          `/orders/${orderId}`,
          { signal }
        );

        if (
          data?.id !== orderId ||
          !Array.isArray(data.items) ||
          !Array.isArray(data.history)
        ) {
          throw new Error(
            'Unexpected order details response.'
          );
        }

        if (!signal.aborted) {
          setOrder(data);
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

    loadOrder();

    return () => controller.abort();

  }, [orderId, revision]);

  // ========================================
  // ORDER DETAILS INTERFACE
  // ========================================

  return (
    <section className="ac-card">

      <div className="ac-card-header">

        <h3>

          <ClipboardList
            size={20}
            className="me-2"
          />

          Order details

        </h3>

        <button
          type="button"
          className="ac-btn ac-btn-light ac-btn-sm"
          onClick={onClose}
          disabled={disabled}
        >

          <X size={16} />

          Close

        </button>

      </div>

      <div className="ac-card-body">

        {loading ? (

          <LoadingSpinner
            message="Loading order information..."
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

            {/* ORDER NUMBER AND STATUS */}

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

              <div>

                <div className="ac-text-muted ac-text-small">

                  Order number

                </div>

                <h4 className="fw-bold mb-0">

                  {order.orderNumber}

                </h4>

              </div>

              <StatusBadge status={order.status} />

            </div>

            {/* CUSTOMER AND DELIVERY DETAILS */}

            <div className="ac-grid ac-grid-2 mb-4">

              <OrderField
                icon={UserRound}
                label="Buyer profile ID"
                value={order.buyerId}
              />

              <OrderField
                icon={Receipt}
                label="Total order amount"
                value={formatPrice(order.totalAmount)}
              />

              <OrderField
                icon={CalendarDays}
                label="Order placed"
                value={formatDateTime(order.createdAt)}
              />

              <OrderField
                icon={CalendarDays}
                label="Requested delivery date"
                value={formatDate(
                  order.requestedDeliveryDate
                )}
              />

              <OrderField
                icon={MapPin}
                label="Delivery address"
                value={order.deliveryAddress}
              />

              <OrderField
                icon={Clock3}
                label="Last updated"
                value={formatDateTime(order.updatedAt)}
              />

            </div>

            <hr />

            {/* ORDER ITEMS */}

            <h5 className="fw-semibold mt-4 mb-3">

              <Wheat
                size={19}
                className="me-2"
              />

              Ordered crops

            </h5>

            {order.items.length ? (

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Crop</th>
                      <th scope="col">Grade</th>
                      <th scope="col">Quantity</th>
                      <th scope="col">Agreed price</th>
                      <th scope="col">Total</th>
                    </tr>

                  </thead>

                  <tbody>

                    {order.items.map((item) => (

                      <tr key={item.id}>

                        <td>

                          <div className="ac-table-primary-text">

                            {item.title}

                          </div>

                        </td>

                        <td>

                          Grade {item.qualityGrade}

                        </td>

                        <td>

                          {Number(
                            item.quantity
                          ).toLocaleString('en-PK')}

                          {' '}

                          {item.unit}

                        </td>

                        <td>

                          {formatPrice(
                            item.agreedUnitPrice
                          )}

                        </td>

                        <td className="fw-semibold">

                          {formatPrice(item.lineTotal)}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                  <tfoot>

                    <tr>

                      <td
                        colSpan={4}
                        className="text-end fw-bold"
                      >

                        Grand total

                      </td>

                      <td className="fw-bold ac-text-success">

                        {formatPrice(order.totalAmount)}

                      </td>

                    </tr>

                  </tfoot>

                </table>

              </div>

            ) : (

              <p className="ac-text-muted">
                No order items available.
              </p>

            )}

            {/* ORDER ACTIONS */}

            <div className="d-flex gap-2 flex-wrap mt-4">

              <OrderActions
                order={order}
                onAction={onAction}
                disabled={disabled}
                verified={verified}
              />

            </div>

            {/* ORDER HISTORY */}

            <hr className="my-4" />

            <h5 className="fw-semibold mb-4">

              <History
                size={19}
                className="me-2"
              />

              Order history

            </h5>

            {order.history.length ? (

              <div className="ac-incoming-timeline">

                {order.history.map((event, index) => {

                  const latest =
                    index === order.history.length - 1;

                  return (

                    <div
                      key={`${event.createdAt}-${index}`}
                      className="ac-incoming-event"
                    >

                      <div
                        className={
                          'ac-incoming-dot ' +
                          (latest ? 'latest' : '')
                        }
                      />

                      <div>

                        <div className="d-flex gap-2 align-items-center flex-wrap">

                          <StatusBadge
                            status={event.status}
                          />

                          {latest && (

                            <span className="ac-text-success ac-text-small fw-semibold">

                              Current status

                            </span>

                          )}

                        </div>

                        <div className="ac-text-muted ac-text-small mt-2">

                          {formatDateTime(
                            event.createdAt
                          )}

                        </div>

                      </div>

                    </div>

                  );

                })}

              </div>

            ) : (

              <p className="ac-text-muted">

                No order history available.

              </p>

            )}

          </>

        ) : null}

      </div>

    </section>
  );
}

// ==========================================
// MAIN INCOMING ORDERS COMPONENT
// ==========================================

export default function IncomingOrders() {

  // ========================================
  // DATA STATES
  // ========================================

  const [orders, setOrders] = useState([]);

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [verified, setVerified] = useState(false);

  const [pendingOrders, setPendingOrders] =
    useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [success, setSuccess] = useState('');

  const [revision, setRevision] = useState(0);

  // ========================================
  // INTERACTION STATES
  // ========================================

  const [selectedOrder, setSelectedOrder] =
    useState(null);

  const [change, setChange] = useState(null);

  const [saving, setSaving] = useState(false);

  // ========================================
  // FETCH FARMER ORDERS
  // ========================================

  useEffect(() => {

    const controller = new AbortController();

    const { signal } = controller;

    async function loadOrders() {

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
          orderResponse,
          notificationResponse,
          profileResponse,
        ] = await Promise.all([

          api.get('/orders', {
            params: {
              page,
              limit: PAGE_SIZE,
            },
            signal,
          }),

          api.get('/notifications', {
            signal,
          }),

          profileRequest,

        ]);

        if (signal.aborted) return;

        const data = orderResponse.data;

        if (
          !Array.isArray(data?.data) ||
          !Number.isInteger(data.total) ||
          !Array.isArray(
            notificationResponse.data?.pendingOrders
          )
        ) {
          throw new Error(
            'Unexpected incoming orders response.'
          );
        }

        const lastPage = Math.max(
          1,
          Math.ceil(data.total / PAGE_SIZE)
        );

        if (page > lastPage) {
          setPage(lastPage);
          return;
        }

        setOrders(data.data);

        setTotal(data.total);

        setPendingOrders(
          notificationResponse.data.pendingOrders
        );

        setVerified(
          profileResponse.data?.verificationStatus ===
            'APPROVED'
        );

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

    loadOrders();

    return () => controller.abort();

  }, [page, revision]);

  // ========================================
  // REFRESH ORDERS
  // ========================================

  function refresh() {

    setSelectedOrder(null);

    setRevision(
      (previous) => previous + 1
    );

  }

  // ========================================
  // VIEW ORDER
  // ========================================

  function viewOrder(id) {

    if (selectedOrder === id) {
      setSelectedOrder(null);
      return;
    }

    setSelectedOrder(id);

    requestAnimationFrame(() => {

      document
        .getElementById('incoming-order-details')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });

    });

  }

  // ========================================
  // OPEN CONFIRMATION DIALOG
  // ========================================

  function requestAction(order, action) {

    setSuccess('');

    setChange({
      order,
      action,
    });

  }

  // ========================================
  // UPDATE ORDER STATUS
  // ========================================

  async function confirmAction() {

    if (!change || saving) return;

    const {
      order,
      action,
    } = change;

    setSaving(true);

    try {

      // Accept and reject use a separate endpoint.

      const isDecision =
        action.next === 'ACCEPTED' ||
        action.next === 'REJECTED';

      const endpoint = isDecision

        ? `/orders/${order.id}/decision`

        : `/orders/${order.id}/status`;

      const payload = isDecision

        ? {
            decision: action.next,
          }

        : {
            status: action.next,
          };

      const { data } = await api.patch(
        endpoint,
        payload
      );

      // VERIFY BACKEND RESPONSE

      if (
        data?.id !== order.id ||
        data.status !== action.next
      ) {
        throw new Error(
          'Order update could not be confirmed. Refresh the page.'
        );
      }

      // UPDATE LOCAL ORDER RECORD

      setOrders((previous) =>
        previous.map((item) =>
          item.id === order.id
            ? {
                ...item,
                ...data,
              }
            : item
        )
      );

      setChange(null);

      setSelectedOrder(null);

      setSuccess(
        `Order ${order.orderNumber} is now ${
          formatStatus(action.next)
        }.`
      );

      // REFRESH ORDER AND NOTIFICATION DATA

      setRevision(
        (previous) => previous + 1
      );

    } catch (err) {

      if (err.response?.status === 409) {
        throw new Error(
          'This order has already changed or cannot be updated. Close this dialog and refresh the page.'
        );
      }

      throw new Error(
        getErrorMessage(err)
      );

    } finally {

      setSaving(false);

    }

  }

  // ========================================
  // CHANGE PAGE
  // ========================================

  function changePage(number) {

    setSelectedOrder(null);

    setPage(number);

  }

  // ========================================
  // MAIN USER INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-incoming-field {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 10px 0;
          min-width: 0;
        }

        .ac-incoming-field-icon {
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

        .ac-incoming-summary {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 20px;
        }

        .ac-incoming-stat {
          padding: 24px;
          background: #ffffff;
          border: 1px solid #e0e9e2;
          border-radius: 17px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
        }

        .ac-incoming-stat-label {
          font-size: 14px;
          color: #65776a;
          margin-bottom: 10px;
        }

        .ac-incoming-stat-value {
          font-size: 29px;
          font-weight: 700;
          color: #173d29;
          margin-bottom: 5px;
        }

        .ac-incoming-stat-description {
          color: #76867b;
          font-size: 12px;
        }

        .ac-incoming-stat-icon {
          width: 54px;
          height: 54px;
          min-width: 54px;
          border-radius: 15px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .ac-incoming-stat-icon.green {
          background: #e7f5eb;
          color: #17683d;
        }

        .ac-incoming-stat-icon.orange {
          background: #fff3df;
          color: #bb700c;
        }

        .ac-incoming-timeline {
          padding-left: 12px;
          position: relative;
        }

        .ac-incoming-event {
          position: relative;
          border-left: 2px solid #dce9df;
          padding-left: 28px;
          padding-bottom: 25px;
        }

        .ac-incoming-event:last-child {
          border-left-color: transparent;
          padding-bottom: 0;
        }

        .ac-incoming-dot {
          position: absolute;
          top: 6px;
          left: -7px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #91b69e;
          box-shadow: 0 0 0 4px #eef5ef;
        }

        .ac-incoming-dot.latest {
          background: #17683d;
          box-shadow: 0 0 0 5px #dcefe2;
        }

        .ac-incoming-notice {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          background: #edf6ff;
          border: 1px solid #d8e9fb;
          border-radius: 14px;
          padding: 17px 20px;
          color: #285984;
          font-size: 14px;
          line-height: 1.7;
        }

        .ac-incoming-pending {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          padding: 16px;
          border: 1px solid #f0dfba;
          background: #fff9ef;
          border-radius: 13px;
          margin-bottom: 12px;
          flex-wrap: wrap;
        }

        .ac-incoming-pending:last-child {
          margin-bottom: 0;
        }

        .ac-incoming-pending-number {
          font-size: 14px;
          font-weight: 600;
          color: #77470c;
          margin-bottom: 5px;
          overflow-wrap: anywhere;
        }

        .ac-incoming-pending-amount {
          font-size: 13px;
          color: #87683f;
        }

        .ac-incoming-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 7px;
          min-width: 120px;
        }

        .ac-incoming-selected {
          background: #f1f8f3;
        }

        #incoming-order-details {
          scroll-margin-top: 100px;
        }

        @media (max-width: 768px) {
          .ac-incoming-summary {
            grid-template-columns: 1fr;
          }

          .ac-incoming-stat {
            padding: 18px;
          }

          .ac-incoming-notice {
            padding: 15px;
            font-size: 13px;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Incoming orders"
        description="Review buyer requests, manage crop orders and prepare products for transportation."
        icon={ShoppingCart}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={loading || saving}
          >

            <RefreshCw
              size={16}
              className={loading ? 'ac-spin' : ''}
            />

            Refresh

          </button>
        }
      />

      {/* INFORMATION NOTICE */}

      <div className="ac-incoming-notice">

        <Info
          size={22}
          className="flex-shrink-0"
        />

        <div>

          <strong>Order management</strong>

          <div>

            Review buyer requests before accepting them.
            Rejecting a request releases its reserved
            crop quantity back into available stock.

          </div>

        </div>

      </div>

      {/* LOADING AND ERROR STATES */}

      {loading ? (

        <LoadingSpinner
          message="Loading incoming orders..."
        />

      ) : error ? (

        <ErrorMessage
          message={error}
          onRetry={refresh}
        />

      ) : (

        <>

          {/* FARMER VERIFICATION WARNING */}

          {!verified && (

            <div className="alert alert-warning">

              An approved farmer profile is required
              to accept and process orders.

              <Link
                to="/farmer/farm-profile"
                className="ms-2 fw-semibold"
              >

                View farmer profile

              </Link>

            </div>

          )}

          {/* ORDER STATISTICS */}

          <div className="ac-incoming-summary">

            <div className="ac-incoming-stat">

              <div>

                <div className="ac-incoming-stat-label">

                  Total incoming orders

                </div>

                <div className="ac-incoming-stat-value">

                  {total.toLocaleString('en-PK')}

                </div>

                <div className="ac-incoming-stat-description">

                  Across all order statuses

                </div>

              </div>

              <div className="ac-incoming-stat-icon green">

                <ShoppingCart size={27} />

              </div>

            </div>

            <div className="ac-incoming-stat">

              <div>

                <div className="ac-incoming-stat-label">

                  Pending order requests

                </div>

                <div className="ac-incoming-stat-value">

                  {pendingOrders.length === 100
                    ? '100+'
                    : pendingOrders.length}

                </div>

                <div className="ac-incoming-stat-description">

                  Awaiting your decision

                </div>

              </div>

              <div className="ac-incoming-stat-icon orange">

                <Clock3 size={27} />

              </div>

            </div>

          </div>

          {/* SELECTED ORDER DETAILS */}

          {selectedOrder && (

            <div id="incoming-order-details">

              <OrderDetails
                key={selectedOrder}
                orderId={selectedOrder}
                onClose={() =>
                  setSelectedOrder(null)
                }
                onAction={requestAction}
                disabled={saving || !!change}
                verified={verified}
              />

            </div>

          )}

          {/* PENDING ORDER REQUESTS */}

          {pendingOrders.length > 0 && (

            <section className="ac-card">

              <div className="ac-card-header">

                <h3>

                  <Clock3
                    size={19}
                    className="me-2"
                  />

                  Orders requiring attention

                </h3>

              </div>

              <div className="ac-card-body">

                {pendingOrders
                  .slice(0, 5)
                  .map((order) => (

                    <div
                      key={order.id}
                      className="ac-incoming-pending"
                    >

                      <div>

                        <div className="ac-incoming-pending-number">

                          {order.order_number}

                        </div>

                        <div className="ac-incoming-pending-amount">

                          {formatPrice(order.total_amount)}

                          {' · '}

                          {formatDateTime(order.created_at)}

                        </div>

                      </div>

                      <button
                        type="button"
                        className="ac-btn ac-btn-light ac-btn-sm"
                        onClick={() =>
                          viewOrder(order.id)
                        }
                        disabled={saving}
                      >

                        <Eye size={15} />

                        {selectedOrder === order.id
                          ? 'Hide details'
                          : 'Review request'}

                      </button>

                    </div>

                  ))}

                {pendingOrders.length > 5 && (

                  <div className="ac-text-muted ac-text-small mt-3">

                    Showing the five most recent
                    pending requests.

                  </div>

                )}

              </div>

            </section>

          )}

          {/* ALL INCOMING ORDERS */}

          <section className="ac-card">

            <div className="ac-card-header">

              <h3>

                <Package
                  size={19}
                  className="me-2"
                />

                Order history

              </h3>

            </div>

            <div className="ac-card-body">

              {!orders.length ? (

                <EmptyState
                  icon={ShoppingCart}
                  title="No incoming orders yet"
                  description="Orders will appear here when buyers purchase your agricultural products."
                  actionLabel="Refresh"
                  onAction={refresh}
                />

              ) : (

                <>

                  <div className="ac-table-wrapper">

                    <table className="ac-table">

                      <thead>

                        <tr>
                          <th scope="col">Order</th>
                          <th scope="col">Delivery date</th>
                          <th scope="col">Amount</th>
                          <th scope="col">Status</th>
                          <th scope="col">Actions</th>
                        </tr>

                      </thead>

                      <tbody>

                        {orders.map((order) => (

                          <tr
                            key={order.id}
                            className={
                              selectedOrder === order.id
                                ? 'ac-incoming-selected'
                                : ''
                            }
                          >

                            {/* ORDER INFORMATION */}

                            <td>

                              <div className="ac-table-primary-text">

                                {order.orderNumber}

                              </div>

                              <div className="ac-table-secondary-text">

                                {formatDate(order.createdAt)}

                              </div>

                            </td>

                            {/* REQUESTED DELIVERY */}

                            <td>

                              {formatDate(
                                order.requestedDeliveryDate
                              )}

                            </td>

                            {/* ORDER VALUE */}

                            <td>

                              <strong className="ac-text-success">

                                {formatPrice(
                                  order.totalAmount
                                )}

                              </strong>

                            </td>

                            {/* STATUS */}

                            <td>

                              <StatusBadge
                                status={order.status}
                              />

                            </td>

                            {/* ACTION BUTTONS */}

                            <td>

                              <div className="ac-incoming-actions">

                                <button
                                  type="button"
                                  className="ac-btn ac-btn-light ac-btn-sm"
                                  onClick={() =>
                                    viewOrder(order.id)
                                  }
                                  disabled={saving}
                                  aria-expanded={
                                    selectedOrder === order.id
                                  }
                                >

                                  <Eye size={15} />

                                  {selectedOrder === order.id
                                    ? 'Hide'
                                    : 'Details'}

                                </button>

                                <OrderActions
                                  order={order}
                                  onAction={requestAction}
                                  disabled={
                                    saving || !!change
                                  }
                                  verified={verified}
                                />

                              </div>

                            </td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                  {/* SERVER-SIDE PAGINATION */}

                  <Pagination
                    currentPage={page}
                    totalItems={total}
                    pageSize={PAGE_SIZE}
                    onPageChange={changePage}
                  />

                </>

              )}

            </div>

          </section>

        </>

      )}

      {/* ORDER CONFIRMATION DIALOG */}

      {change && (

        <ConfirmDialog
          open
          title={`${change.action.label} order?`}
          message={
            `Order ${change.order.orderNumber}. ${
              change.action.description
            } Order amount: ${
              formatPrice(change.order.totalAmount)
            }.`
          }
          confirmText={change.action.label}
          variant={
            change.action.next === 'REJECTED'
              ? 'danger'
              : 'success'
          }
          onCancel={() => {
            if (!saving) {
              setChange(null);
            }
          }}
          onConfirm={confirmAction}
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