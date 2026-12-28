import {
  Fragment,
  useEffect,
  useState,
} from 'react';

import {
  FileText,
  RefreshCw,
  Eye,
  PlusCircle,
  Pencil,
  Trash2,
  LogOut,
  Activity,
  ShieldCheck,
  CalendarDays,
  Database,
  UserRound,
  Hash,
  X,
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
  SearchBar,
  StatCard,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

// ==========================================
// AVAILABLE AUDIT ACTIONS
// ==========================================

const ACTIONS = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGOUT',
];

// ==========================================
// DATABASE ENTITIES
// ==========================================

const ENTITIES = [
  'users',
  'farmer_profiles',
  'buyer_profiles',
  'driver_profiles',
  'crop_categories',
  'crop_listings',
  'orders',
  'transport_bookings',
  'deliveries',
  'payments',
  'disputes',
  'market_prices',
];

// ==========================================
// ACTION BADGE CONFIGURATION
// ==========================================

const ACTION_CONFIG = {
  CREATE: {
    label: 'Create',
    icon: PlusCircle,
    background: '#e6f6eb',
    color: '#17683d',
  },

  UPDATE: {
    label: 'Update',
    icon: Pencil,
    background: '#e8f1ff',
    color: '#2458b8',
  },

  DELETE: {
    label: 'Delete',
    icon: Trash2,
    background: '#fdebec',
    color: '#b4232c',
  },

  LOGOUT: {
    label: 'Logout',
    icon: LogOut,
    background: '#fff3df',
    color: '#a15c07',
  },
};

// ==========================================
// FORMAT DATABASE ENTITY NAMES
// ==========================================

function formatLabel(value) {
  return String(value || 'Unknown')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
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
    second: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  });
}

// ==========================================
// NORMALIZE BACKEND RESPONSE
// ==========================================

function normalizeLog(log) {
  return {
    id: log.id,

    actorId:
      log.actor_id ?? log.actorId,

    actorName:
      log.actor_name ?? log.actorName,

    action: log.action,

    entityName:
      log.entity_name ?? log.entityName,

    recordId:
      log.record_id ?? log.recordId,

    summary: log.summary,

    createdAt:
      log.created_at ?? log.createdAt,
  };
}

// ==========================================
// ACTION BADGE COMPONENT
// ==========================================

function ActionBadge({ action }) {
  const config = ACTION_CONFIG[action] || {
    label: formatLabel(action),
    icon: Activity,
    background: '#edf0f2',
    color: '#475569',
  };

  const Icon = config.icon;

  return (
    <span
      className="ac-audit-badge"
      style={{
        backgroundColor: config.background,
        color: config.color,
      }}
    >

      <Icon size={13} />

      {config.label}

    </span>
  );
}

// ==========================================
// USER INITIALS
// ==========================================

function getInitials(name) {
  if (!name) return '?';

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

// ==========================================
// REUSABLE INFORMATION FIELD
// ==========================================

function InfoField({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="d-flex gap-3 align-items-start">

      <div className="ac-avatar">

        <Icon size={18} />

      </div>

      <div style={{ minWidth: 0 }}>

        <div className="ac-text-muted ac-text-small mb-1">
          {label}
        </div>

        <div className="ac-wrap-text fw-semibold">
          {value ?? '—'}
        </div>

      </div>

    </div>
  );
}

// ==========================================
// EXPANDABLE AUDIT DETAILS
// ==========================================

function AuditDetails({ log }) {
  return (
    <tr>

      <td
        colSpan={6}
        className="bg-light"
        style={{
          whiteSpace: 'normal',
        }}
      >

        <div className="p-3">

          <h6 className="fw-semibold mb-4">

            <ShieldCheck
              size={18}
              className="me-2"
            />

            Activity details

          </h6>

          <div className="ac-grid ac-grid-2 mb-4">

            <InfoField
              icon={Hash}
              label="Audit log ID"
              value={log.id}
            />

            <InfoField
              icon={UserRound}
              label="Performed by"
              value={log.actorName}
            />

            <InfoField
              icon={UserRound}
              label="User ID"
              value={log.actorId}
            />

            <InfoField
              icon={Database}
              label="Database entity"
              value={log.entityName}
            />

            <InfoField
              icon={Hash}
              label="Affected record ID"
              value={log.recordId}
            />

            <InfoField
              icon={CalendarDays}
              label="Date and time (Pakistan)"
              value={formatDateTime(log.createdAt)}
            />

          </div>

          {/* ACTION TYPE */}

          <div className="mb-3">

            <div className="ac-text-muted ac-text-small mb-2">
              Action performed
            </div>

            <ActionBadge action={log.action} />

          </div>

          {/* ACTIVITY DESCRIPTION */}

          <div className="ac-audit-description">

            <div className="fw-semibold mb-2">

              <FileText
                size={16}
                className="me-2"
              />

              Activity description

            </div>

            <div
              className="ac-wrap-text"
              style={{
                whiteSpace: 'pre-wrap',
              }}
            >

              {log.summary ||
                'No description available.'}

            </div>

          </div>

        </div>

      </td>

    </tr>
  );
}

// ==========================================
// MAIN AUDIT LOGS COMPONENT
// ==========================================

export default function AuditLogs() {

  // ========================================
  // DATA STATES
  // ========================================

  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [revision, setRevision] = useState(0);

  const [lastUpdated, setLastUpdated] =
    useState('');

  // ========================================
  // SEARCH AND FILTER STATES
  // ========================================

  const [search, setSearch] = useState('');

  const [action, setAction] = useState('');

  const [entity, setEntity] = useState('');

  const [page, setPage] = useState(1);

  // ========================================
  // EXPANDED RECORD STATE
  // ========================================

  const [expanded, setExpanded] = useState(null);

  // ========================================
  // FETCH AUDIT LOGS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadAuditLogs() {
      setLoading(true);
      setError('');

      try {
        const params = {};

        if (action) {
          params.action = action;
        }

        if (entity) {
          params.entity = entity;
        }

        const { data } = await api.get(
          '/audit-logs',
          {
            params,
            signal,
          }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            'Unexpected audit log response.'
          );
        }

        if (!signal.aborted) {
          setLogs(
            data.map(normalizeLog)
          );

          setLastUpdated(
            new Date().toLocaleTimeString(
              'en-GB',
              {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true,
                timeZone: 'Asia/Karachi',
              }
            )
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

    loadAuditLogs();

    return () => controller.abort();

  }, [action, entity, revision]);

  // ========================================
  // REFRESH LOGS
  // ========================================

  function refresh() {
    setExpanded(null);

    setPage(1);

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // RESET FILTERS
  // ========================================

  function resetFilters() {
    setSearch('');
    setAction('');
    setEntity('');
    setPage(1);
    setExpanded(null);
  }

  // ========================================
  // UPDATE FILTERS
  // ========================================

  function updateFilter(setter, value) {
    setter(value);

    setPage(1);

    setExpanded(null);
  }

  // ========================================
  // SEARCH AUDIT LOGS
  // ========================================

  const term = search.trim().toLowerCase();

  const filtered = logs.filter((log) =>

    [
      log.id,
      log.actorId,
      log.actorName,
      log.action,
      log.entityName,
      log.recordId,
      log.summary,
      formatLabel(log.entityName),
    ].some((value) =>

      String(value ?? '')
        .toLowerCase()
        .includes(term)

    )

  );

  // ========================================
  // AUDIT STATISTICS
  // ========================================

  const createCount = logs.filter(
    (log) => log.action === 'CREATE'
  ).length;

  const updateCount = logs.filter(
    (log) => log.action === 'UPDATE'
  ).length;

  const deleteCount = logs.filter(
    (log) => log.action === 'DELETE'
  ).length;

  const logoutCount = logs.filter(
    (log) => log.action === 'LOGOUT'
  ).length;

  // ========================================
  // PAGINATION
  // ========================================

  const lastPage = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    page,
    lastPage
  );

  const start =
    (currentPage - 1) * PAGE_SIZE;

  const visible = filtered.slice(
    start,
    start + PAGE_SIZE
  );

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE STYLING */}

      <style>{`
        .ac-audit-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 6px 11px;
          border-radius: 30px;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
        }

        .ac-audit-avatar {
          width: 38px;
          height: 38px;
          min-width: 38px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #e7f4eb;
          color: #17683d;
          font-size: 13px;
          font-weight: 700;
        }

        .ac-audit-description {
          padding: 18px;
          border-radius: 12px;
          background: #edf6ef;
          border: 1px solid #dcebe0;
          color: #214f32;
        }

        .ac-audit-summary {
          max-width: 300px;
          white-space: normal;
          overflow-wrap: anywhere;
          line-height: 1.6;
          font-size: 13px;
        }

        .ac-audit-entity {
          background: #f0f3f5;
          color: #45566a;
          padding: 5px 10px;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          display: inline-block;
        }

        .ac-audit-notice {
          padding: 16px 20px;
          background: #edf6ff;
          color: #285984;
          border: 1px solid #d8e9fb;
          border-radius: 14px;
          display: flex;
          align-items: flex-start;
          gap: 12px;
          font-size: 14px;
          line-height: 1.7;
        }

        .ac-audit-time {
          font-size: 12px;
          color: #65766c;
          white-space: nowrap;
        }

        .ac-audit-count {
          font-size: 13px;
          font-weight: 600;
          background: #e6f3e9;
          color: #17683d;
          padding: 6px 12px;
          border-radius: 20px;
        }

        .ac-audit-selected {
          background-color: #f1f8f3;
        }

        @media (max-width: 768px) {
          .ac-audit-notice {
            padding: 14px;
            font-size: 13px;
          }

          .ac-audit-description {
            padding: 14px;
          }
        }
      `}</style>

      {/* PAGE HEADER */}

      <PageHeader
        title="Audit logs"
        description="Monitor recorded user activities and administrative changes throughout AgriConnect."
        icon={FileText}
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

      {/* INFORMATION NOTICE */}

      <div className="ac-audit-notice">

        <ShieldCheck
          size={22}
          className="flex-shrink-0"
        />

        <div>

          <strong>Activity monitoring</strong>

          <div>

            This page provides read-only access to
            recorded system activities. The latest
            100 matching records are displayed in
            reverse chronological order.

          </div>

        </div>

      </div>

      {/* STATISTICS */}

      {!error && (

        <div className="ac-grid ac-grid-4">

          <StatCard
            title="Create actions"
            value={createCount}
            icon={PlusCircle}
            color="green"
            description="New records created"
            loading={loading}
          />

          <StatCard
            title="Update actions"
            value={updateCount}
            icon={Pencil}
            color="blue"
            description="Existing records modified"
            loading={loading}
          />

          <StatCard
            title="Delete actions"
            value={deleteCount}
            icon={Trash2}
            color="red"
            description="Deletion or deactivation"
            loading={loading}
          />

          <StatCard
            title="Logout actions"
            value={logoutCount}
            icon={LogOut}
            color="orange"
            description="Recorded logout activities"
            loading={loading}
          />

        </div>

      )}

      {/* LAST UPDATED INFORMATION */}

      {lastUpdated && !loading && !error && (

        <div className="ac-text-muted ac-text-small">

          Last refreshed at {lastUpdated} PKT.
          Statistics represent the loaded audit records.

        </div>

      )}

      {/* AUDIT LOGS TABLE CARD */}

      <section className="ac-card">

        <div className="ac-card-header">

          <h3>Activity history</h3>

          {!loading && !error && (

            <span className="ac-audit-count">

              {filtered.length}

              {filtered.length === 1
                ? ' record'
                : ' records'}

            </span>

          )}

        </div>

        <div className="ac-card-body">

          {/* SEARCH AND FILTER TOOLBAR */}

          <div className="ac-toolbar">

            <SearchBar
              value={search}
              onChange={(value) =>
                updateFilter(setSearch, value)
              }
              placeholder="Search user, activity or record ID"
              ariaLabel="Search audit logs"
            />

            <div className="ac-toolbar-right">

              {/* ACTION FILTER */}

              <select
                className="ac-filter-select"
                aria-label="Filter by action"
                value={action}
                onChange={(event) =>
                  updateFilter(
                    setAction,
                    event.target.value
                  )
                }
              >

                <option value="">
                  All actions
                </option>

                {ACTIONS.map((item) => (

                  <option
                    key={item}
                    value={item}
                  >
                    {formatLabel(item)}
                  </option>

                ))}

              </select>

              {/* ENTITY FILTER */}

              <select
                className="ac-filter-select"
                aria-label="Filter by entity"
                value={entity}
                onChange={(event) =>
                  updateFilter(
                    setEntity,
                    event.target.value
                  )
                }
              >

                <option value="">
                  All entities
                </option>

                {ENTITIES.map((item) => (

                  <option
                    key={item}
                    value={item}
                  >
                    {formatLabel(item)}
                  </option>

                ))}

              </select>

              {/* RESET BUTTON */}

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={resetFilters}
              >
                Reset
              </button>

            </div>

          </div>

          {/* LOADING STATE */}

          {loading ? (

            <LoadingSpinner
              message="Loading audit logs..."
            />

          ) : error ? (

            <ErrorMessage
              message={error}
              onRetry={refresh}
            />

          ) : !filtered.length ? (

            <EmptyState
              icon={FileText}
              title={
                search || action || entity
                  ? 'No matching activities'
                  : 'No audit logs available'
              }
              description={
                search || action || entity
                  ? 'Try another search or clear your filters.'
                  : 'Recorded activities will appear here.'
              }
              actionLabel={
                search || action || entity
                  ? 'Clear filters'
                  : 'Refresh'
              }
              onAction={
                search || action || entity
                  ? resetFilters
                  : refresh
              }
            />

          ) : (

            <>

              {/* AUDIT LOG TABLE */}

              <div className="ac-table-wrapper">

                <table className="ac-table">

                  <thead>

                    <tr>
                      <th scope="col">Performed by</th>
                      <th scope="col">Action</th>
                      <th scope="col">Entity</th>
                      <th scope="col">Description</th>
                      <th scope="col">Date & time</th>
                      <th scope="col">Details</th>
                    </tr>

                  </thead>

                  <tbody>

                    {visible.map((log) => {

                      const open =
                        expanded === log.id;

                      return (

                        <Fragment key={log.id}>

                          <tr
                            className={
                              open
                                ? 'ac-audit-selected'
                                : ''
                            }
                          >

                            {/* USER INFORMATION */}

                            <td>

                              <div className="d-flex align-items-center gap-2">

                                <div className="ac-audit-avatar">

                                  {getInitials(
                                    log.actorName
                                  )}

                                </div>

                                <div>

                                  <div className="ac-table-primary-text">

                                    {log.actorName ||
                                      'Unknown user'}

                                  </div>

                                  <div
                                    className="ac-table-secondary-text"
                                    title={log.actorId}
                                  >

                                    {log.actorId
                                      ? String(log.actorId)
                                          .slice(0, 8) + '...'
                                      : '—'}

                                  </div>

                                </div>

                              </div>

                            </td>

                            {/* ACTION */}

                            <td>

                              <ActionBadge
                                action={log.action}
                              />

                            </td>

                            {/* DATABASE ENTITY */}

                            <td>

                              <span className="ac-audit-entity">

                                {formatLabel(
                                  log.entityName
                                )}

                              </span>

                            </td>

                            {/* DESCRIPTION */}

                            <td>

                              <div className="ac-audit-summary">

                                {log.summary?.length > 85
                                  ? log.summary.slice(0, 85) +
                                    '...'
                                  : log.summary ||
                                    'No description'}

                              </div>

                            </td>

                            {/* TIMESTAMP */}

                            <td>

                              <div className="ac-audit-time">

                                {formatDateTime(
                                  log.createdAt
                                )}

                              </div>

                            </td>

                            {/* DETAILS BUTTON */}

                            <td>

                              <button
                                type="button"
                                className="ac-btn ac-btn-sm ac-btn-light"
                                aria-expanded={open}
                                onClick={() =>
                                  setExpanded(
                                    open
                                      ? null
                                      : log.id
                                  )
                                }
                              >

                                {open ? (

                                  <X size={15} />

                                ) : (

                                  <Eye size={15} />

                                )}

                                {open
                                  ? 'Hide'
                                  : 'View'}

                              </button>

                            </td>

                          </tr>

                          {/* EXPANDED RECORD */}

                          {open && (

                            <AuditDetails
                              log={log}
                            />

                          )}

                        </Fragment>

                      );
                    })}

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
                  setExpanded(null);
                }}
              />

            </>

          )}

        </div>

      </section>

    </div>
  );
}