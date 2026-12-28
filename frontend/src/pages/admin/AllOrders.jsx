import {
  useEffect,
  useState,
} from 'react';

import {
  ShoppingCart,
  RefreshCw,
  Eye,
  X,
  Package,
  MapPin,
  CalendarDays,
  History,
  Receipt,
  UserRound,
  Tractor,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  Pagination,
  StatusBadge,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

// ==========================================
// DISPLAY PRICE IN PKR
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

  const formatted = BigInt(whole).toLocaleString(
    'en-PK'
  );

  return (
    'PKR ' +
    formatted +
    '.' +
    decimal.padEnd(2, '0').slice(0, 2)
  );
}

// ==========================================
// DISPLAY DATE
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
// DISPLAY DATE AND TIME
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
// ORDER INFORMATION FIELD
// ==========================================

function InfoField({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="d-flex gap-3 align-items-start">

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
// ORDER DETAILS COMPONENT
// ==========================================

function OrderDetails({
  orderId,
  onClose,
}) {
  const [order, setOrder] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  // ========================================
  // FETCH SINGLE ORDER DETAILS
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
          !data?.id ||
          data.id !== orderId ||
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
  // REFRESH ORDER DETAILS
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // ORDER DETAILS INTERFACE
  // ========================================

  return (
    <section className="ac-card">

      {/* DETAILS HEADER */}

      <div className="ac-card-header">

        <h3>
          <Receipt
            size={20}
            className="me-2"
          />

          Order details
        </h3>

        <div className="d-flex gap-2">

          <button
            type="button"
            className="ac-btn ac-btn-light ac-btn-sm"
            onClick={refresh}
            disabled={loading}
            aria-label="Refresh order details"
          >
            <RefreshCw
              size={16}
              className={loading ? 'ac-spin' : ''}
            />
          </button>

          <button
            type="button"
            className="ac-btn ac-btn-light ac-btn-sm"
            onClick={onClose}
          >
            <X size={16} />
            Close
          </button>

        </div>

      </div>

      <div className="ac-card-body">

        {loading ? (

          <LoadingSpinner
            message="Loading order details..."
          />

        ) : error ? (

          <ErrorMessage
            message={error}
            onRetry={refresh}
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

            {/* BASIC ORDER INFORMATION */}

            <div className="ac-grid ac-grid-2 mb-4">

              <InfoField
                icon={UserRound}
                label="Buyer profile ID"
                value={order.buyerId}
              />

              <InfoField
                icon={Tractor}
                label="Farmer profile ID"
                value={order.farmerId}
              />

              <InfoField
                icon={CalendarDays}
                label="Order placed"
                value={formatDateTime(order.createdAt)}
              />

              <InfoField
                icon={CalendarDays}
                label="Requested delivery"
                value={formatDate(
                  order.requestedDeliveryDate
                )}
              />

              <InfoField
                icon={MapPin}
                label="Delivery address"
                value={order.deliveryAddress}
              />

              <InfoField
                icon={Receipt}
                label="Total order amount"
                value={formatPrice(order.totalAmount)}
              />

            </div>

            <hr />

            {/* ORDER ITEMS */}

            <h5 className="fw-semibold mt-4 mb-3">

              <Package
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
                      <th scope="col">Unit price</th>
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
                        className="text-end fw-semibold"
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

            <hr className="my-4" />

            {/* ORDER HISTORY */}

            <h5 className="fw-semibold mb-4">

              <History
                size={19}
                className="me-2"
              />

              Order status history

            </h5>

            {order.history.length ? (

              <div className="ac-order-timeline">

                {order.history.map((event, index) => {

                  const latest =
                    index === order.history.length - 1;

                  return (
                    <div
                      key={`${event.createdAt}-${index}`}
                      className="ac-order-event"
                    >

                      <div
                        className={
                          'ac-order-event-dot ' +
                          (latest ? 'latest' : '')
                        }
                      />

                      <div>

                        <div className="d-flex align-items-center gap-2 flex-wrap">

                          <StatusBadge
                            status={event.status}
                          />

                          {latest && (
                            <span className="ac-text-success ac-text-small fw-semibold">
                              Latest update
                            </span>
                          )}

                        </div>

                        <div className="ac-text-muted ac-text-small mt-1">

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
// MAIN ALL ORDERS COMPONENT
// ==========================================

export default function AllOrders() {

  // ========================================
  // DATA STATES
  // ========================================

  const [orders, setOrders] = useState([]);

  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  const [selectedOrder, setSelectedOrder] =
    useState(null);

  // ========================================
  // FETCH ORDERS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadOrders() {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get(
          '/orders',
          {
            params: {
              page,
              limit: PAGE_SIZE,
            },

            signal,
          }
        );

        if (signal.aborted) return;

        if (
          !Array.isArray(data?.data) ||
          !Number.isInteger(data.total)
        ) {
          throw new Error(
            'Unexpected orders response.'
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
  // CHANGE PAGE
  // ========================================

  function changePage(number) {
    setSelectedOrder(null);
    setPage(number);
  }

  // ========================================
  // VIEW ORDER DETAILS
  // ========================================

  function viewOrder(id) {
    setSelectedOrder(id);

    requestAnimationFrame(() => {
      document
        .getElementById('admin-order-details')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
    });
  }

  // ========================================
  // MAIN USER INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-order-timeline {
          position: relative;
          padding-left: 12px;
        }

        .ac-order-event {
          position: relative;
          padding-left: 28px;
          padding-bottom: 24px;
          border-left: 2px solid #dce9df;
        }

        .ac-order-event:last-child {
          border-left-color: transparent;
          padding-bottom: 0;
        }

        .ac-order-event-dot {
          position: absolute;
          left: -7px;
          top: 5px;
          height: 12px;
          width: 12px;
          background: #91b69e;
          border-radius: 50%;
          box-shadow: 0 0 0 4px #eef5ef;
        }

        .ac-order-event-dot.latest {
          background: #17683d;
          box-shadow: 0 0 0 5px #dcefe2;
        }

        .ac-order-count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #e8f4ec;
          color: #17683d;
          border-radius: 25px;
          padding: 5px 12px;
          font-size: 13px;
          font-weight: 600;
        }

        #admin-order-details {
          scroll-margin-top: 100px;
        }

        .ac-order-selected {
          background-color: #f0f8f2;
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="All orders"
        description="Monitor crop orders, delivery information and order progress across AgriConnect."
        icon={ShoppingCart}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={loading}
          >

            <RefreshCw
              size={16}
              className={loading ? 'ac-spin' : ''}
            />

            Refresh

          </button>
        }
      />

      {/* ADMINISTRATOR INFORMATION */}

      <div className="alert alert-info mb-0">

        Administrators can review all marketplace
        orders. Order decisions and fulfilment are
        handled by the respective buyers, farmers
        and transporters.

      </div>

      {/* SELECTED ORDER DETAILS */}

      {selectedOrder && (

        <div id="admin-order-details">

          <OrderDetails
            key={selectedOrder}
            orderId={selectedOrder}
            onClose={() => setSelectedOrder(null)}
          />

        </div>

      )}

      {/* ORDERS TABLE CARD */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>Marketplace orders</h3>

          {!loading && !error && (
            <span className="ac-order-count">

              {total.toLocaleString('en-PK')}

              {total === 1
                ? ' order'
                : ' orders'}

            </span>
          )}

        </div>

        <div className="ac-card-body">

          {/* LOADING STATE */}

          {loading ? (

            <LoadingSpinner
              message="Loading marketplace orders..."
            />

          ) : error ? (

            <ErrorMessage
              message={error}
              onRetry={refresh}
            />

          ) : !orders.length ? (

            <EmptyState
              icon={ShoppingCart}
              title="No orders yet"
              description="Orders will appear here when buyers place requests for available crops."
              actionLabel="Refresh"
              onAction={refresh}
            />

          ) : (

            <>

              {/* ORDER TABLE */}

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Order number</th>
                      <th scope="col">Order date</th>
                      <th scope="col">Requested delivery</th>
                      <th scope="col">Total amount</th>
                      <th scope="col">Status</th>
                      <th scope="col">Action</th>
                    </tr>

                  </thead>

                  <tbody>

                    {orders.map((order) => (

                      <tr
                        key={order.id}
                        className={
                          selectedOrder === order.id
                            ? 'ac-order-selected'
                            : ''
                        }
                      >

                        {/* ORDER NUMBER */}

                        <td>

                          <div className="ac-table-primary-text">
                            {order.orderNumber}
                          </div>

                        </td>

                        {/* ORDER DATE */}

                        <td>

                          {formatDate(
                            order.createdAt
                          )}

                        </td>

                        {/* DELIVERY DATE */}

                        <td>

                          {formatDate(
                            order.requestedDeliveryDate
                          )}

                        </td>

                        {/* ORDER AMOUNT */}

                        <td>

                          <strong className="ac-text-success">

                            {formatPrice(
                              order.totalAmount
                            )}

                          </strong>

                        </td>

                        {/* ORDER STATUS */}

                        <td>

                          <StatusBadge
                            status={order.status}
                          />

                        </td>

                        {/* VIEW DETAILS */}

                        <td>

                          <button
                            type="button"
                            className="ac-btn ac-btn-sm ac-btn-primary"
                            onClick={() => {

                              if (
                                selectedOrder === order.id
                              ) {
                                setSelectedOrder(null);
                              } else {
                                viewOrder(order.id);
                              }

                            }}
                            aria-expanded={
                              selectedOrder === order.id
                            }
                          >

                            <Eye size={15} />

                            {selectedOrder === order.id
                              ? 'Hide'
                              : 'Details'}

                          </button>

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

    </div>
  );
}