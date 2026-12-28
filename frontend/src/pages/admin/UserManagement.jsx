import {
  Fragment,
  useEffect,
  useState,
} from 'react';

import {
  RefreshCw,
  Users,
  UserCheck,
} from 'lucide-react';

import api, {
  getErrorMessage,
} from '../../services/api';

import {
  ROLES,
} from '../../context/AuthContext';

import {
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  LoadingSpinner,
  PageHeader,
  Pagination,
  SearchBar,
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// PAGINATION CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

// ==========================================
// ACCOUNT STATUS ACTIONS
// ==========================================

const actions = {
  PENDING: [
    ['Approve', 'ACTIVE'],
    ['Reject', 'REJECTED'],
  ],

  ACTIVE: [
    ['Suspend', 'SUSPENDED'],
  ],

  SUSPENDED: [
    ['Reactivate', 'ACTIVE'],
  ],

  INACTIVE: [
    ['Activate', 'ACTIVE'],
  ],

  REJECTED: [
    ['Activate', 'ACTIVE'],
  ],
};

// ==========================================
// SEARCH AND FILTER USERS
// ==========================================

function filterUsers(
  users,
  search,
  role,
  status
) {
  const term = search.trim().toLowerCase();

  return users.filter((user) =>
    (!role || user.role === role) &&

    (!status || user.status === status) &&

    (
      (user.fullName || '')
        .toLowerCase()
        .includes(term) ||

      (user.email || '')
        .toLowerCase()
        .includes(term)
    )
  );
}

// ==========================================
// DETERMINE AVAILABLE ACTIONS
// ==========================================

function actionsFor(user) {
  // Administrator accounts are protected.

  return user.role === ROLES.ADMIN
    ? []
    : actions[user.status] ?? [];
}

// ==========================================
// EXPANDABLE USER DETAILS
// ==========================================

function UserDetails({ user }) {
  const fields = [
    [
      'Phone',
      user.phoneNumber,
    ],

    [
      'City',
      user.city,
    ],

    [
      'Address',
      user.address,
    ],

    [
      'Registered',

      user.createdAt
        ? new Date(
            user.createdAt
          ).toLocaleDateString('en-GB')
        : 'Not available',
    ],

    [
      'Last login',

      user.lastLoginAt
        ? new Date(
            user.lastLoginAt
          ).toLocaleString('en-GB')
        : 'No login recorded',
    ],
  ];

  return (
    <tr id={'details-' + user.id}>

      <td
        colSpan={4}
        className="bg-light"
      >

        <dl className="ac-grid ac-grid-3 mb-0">

          {fields.map(([label, value]) => (
            <div key={label}>

              <dt className="ac-text-muted ac-text-small">
                {label}
              </dt>

              <dd className="ac-wrap-text mb-0">
                {value || '—'}
              </dd>

            </div>
          ))}

        </dl>

      </td>

    </tr>
  );
}

// ==========================================
// MAIN USER MANAGEMENT COMPONENT
// ==========================================

export default function UserManagement({
  approvalsOnly = false,
  Summary,
}) {

  // ========================================
  // USER DATA STATES
  // ========================================

  const [users, setUsers] =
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

  const [role, setRole] =
    useState('');

  const [status, setStatus] =
    useState('');

  const [page, setPage] =
    useState(1);

  // ========================================
  // USER INTERACTION STATES
  // ========================================

  const [expanded, setExpanded] =
    useState(null);

  const [change, setChange] =
    useState(null);

  // ========================================
  // FETCH ALL USERS FROM BACKEND
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadUsers() {
      setLoading(true);

      setError('');

      try {
        const { data } = await api.get(
          '/users',
          { signal }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            'Unexpected user list response.'
          );
        }

        if (!signal.aborted) {
          setUsers(data);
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

    loadUsers();

    return () => {
      controller.abort();
    };
  }, [revision]);

  // ========================================
  // REFRESH USER RECORDS
  // ========================================

  function refresh() {
    setExpanded(null);

    setRevision(
      (previous) => previous + 1
    );
  }

  // ========================================
  // UPDATE SEARCH OR FILTER
  // ========================================

  function updateFilter(setter, value) {
    setter(value);

    setPage(1);

    setExpanded(null);
  }

  // ========================================
  // RESET FILTERS
  // ========================================

  function clearFilters() {
    setRole('');

    setStatus('');

    updateFilter(setSearch, '');
  }

  // ========================================
  // ACCOUNT APPROVAL MODE
  // ========================================

  // Only pending non-administrator accounts
  // are displayed in approval mode.

  const rows = approvalsOnly
    ? users.filter(
        (user) =>
          user.status === 'PENDING' &&
          user.role !== ROLES.ADMIN
      )
    : users;

  // ========================================
  // AVAILABLE ROLE FILTERS
  // ========================================

  const availableRoles = approvalsOnly
    ? Object.values(ROLES).filter(
        (item) => item !== ROLES.ADMIN
      )
    : Object.values(ROLES);

  // ========================================
  // FILTERED USER RECORDS
  // ========================================

  const filtered = filterUsers(
    rows,
    search,
    role,
    approvalsOnly ? 'PENDING' : status
  );

  // ========================================
  // PAGINATION CALCULATIONS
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
  // CONFIRM ACCOUNT STATUS CHANGE
  // ========================================

  async function confirmChange() {
    if (!change) {
      return;
    }

    const { user, next } = change;

    try {
      const { data } = await api.patch(
        '/users/' + user.id + '/status',
        {
          status: next,
        }
      );

      // Verify the backend response.

      if (
        !data?.success ||
        data.id !== user.id ||
        data.status !== next
      ) {
        throw new Error(
          'Update could not be confirmed. Close this dialog and refresh.'
        );
      }

      // Update the user table immediately.

      setUsers((previousUsers) =>
        previousUsers.map((row) =>
          row.id === data.id
            ? {
                ...row,
                status: data.status,
              }
            : row
        )
      );

      setExpanded(null);

      setChange(null);

      // Display success notification.

      setSuccess(
        user.fullName +
        ' is now ' +
        data.status.toLowerCase() +
        '.'
      );
    } catch (err) {
      throw new Error(
        getErrorMessage(err)
      );
    }
  }

  // ========================================
  // USER MANAGEMENT INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* ==================================== */}
      {/* PAGE HEADER                          */}
      {/* ==================================== */}

      <PageHeader
        title={
          approvalsOnly
            ? 'Account approvals'
            : 'All users'
        }

        description={
          approvalsOnly
            ? 'Review pending registrations and approve or reject account requests.'
            : 'Search accounts, review registrations and manage access.'
        }

        icon={
          approvalsOnly
            ? UserCheck
            : Users
        }

        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            onClick={refresh}
            disabled={loading}
          >

            <RefreshCw
              size={16}
              className={
                loading ? 'ac-spin' : ''
              }
            />

            {loading
              ? 'Refreshing...'
              : 'Refresh'}

          </button>
        }
      />

      {/* ==================================== */}
      {/* ACCOUNT APPROVAL STATISTICS          */}
      {/* ==================================== */}

      {Summary && !loading && !error && (
        <Summary rows={rows} />
      )}

      {/* ==================================== */}
      {/* USER MANAGEMENT CARD                 */}
      {/* ==================================== */}

      <section className="ac-card ac-card-body">

        {/* SEARCH AND FILTER TOOLBAR */}

        <div className="ac-toolbar">

          {/* SEARCH BAR */}

          <SearchBar
            value={search}
            onChange={(value) =>
              updateFilter(setSearch, value)
            }
            placeholder="Search by name or email"
            ariaLabel="Search by name or email"
          />

          <div className="ac-toolbar-right">

            {/* ROLE FILTER */}

            <select
              className="ac-filter-select"
              aria-label="Filter by role"
              value={role}
              onChange={(event) =>
                updateFilter(
                  setRole,
                  event.target.value
                )
              }
            >

              <option value="">
                All roles
              </option>

              {availableRoles.map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>
              ))}

            </select>

            {/* STATUS FILTER */}

            <select
              className="ac-filter-select"
              aria-label="Filter by status"
              value={
                approvalsOnly
                  ? 'PENDING'
                  : status
              }
              disabled={approvalsOnly}
              onChange={(event) =>
                updateFilter(
                  setStatus,
                  event.target.value
                )
              }
            >

              <option value="">
                All statuses
              </option>

              {Object.keys(actions).map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {item}
                </option>
              ))}

            </select>

            {/* RESET FILTERS */}

            <button
              type="button"
              className="ac-btn ac-btn-light"
              onClick={clearFilters}
            >
              Reset
            </button>

          </div>

        </div>

        {/* ================================== */}
        {/* LOADING STATE                      */}
        {/* ================================== */}

        {loading ? (

          <LoadingSpinner
            message={
              approvalsOnly
                ? 'Loading pending registrations...'
                : 'Loading users...'
            }
          />

        ) : error ? (

          // ERROR STATE

          <ErrorMessage
            message={error}
            onRetry={refresh}
          />

        ) : !filtered.length ? (

          // EMPTY STATE

          <EmptyState
            title={
              rows.length
                ? 'No matching users'
                : approvalsOnly
                  ? 'No pending approvals'
                  : 'No accounts found'
            }

            description={
              rows.length
                ? 'Try another name or clear the filters.'
                : approvalsOnly
                  ? 'All registration requests have been reviewed.'
                  : 'Refresh to check again.'
            }

            actionLabel={
              rows.length
                ? 'Clear filters'
                : 'Refresh'
            }

            onAction={
              rows.length
                ? clearFilters
                : refresh
            }
          />

        ) : (

          <>

            {/* ============================== */}
            {/* USERS TABLE                    */}
            {/* ============================== */}

            <div className="ac-table-wrapper">

              <table className="ac-table">

                <thead>

                  <tr>

                    <th scope="col">
                      Account
                    </th>

                    <th scope="col">
                      Role
                    </th>

                    <th scope="col">
                      Status
                    </th>

                    <th scope="col">
                      Actions
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {visible.map((user) => {
                    const open =
                      expanded === user.id;

                    return (
                      <Fragment key={user.id}>

                        <tr>

                          {/* USER INFORMATION */}

                          <td>

                            <div className="ac-table-primary-text">
                              {user.fullName}
                            </div>

                            <div className="ac-table-secondary-text">
                              {user.email}
                            </div>

                          </td>

                          {/* USER ROLE */}

                          <td>

                            <StatusBadge
                              status={user.role}
                              showDot={false}
                            />

                          </td>

                          {/* ACCOUNT STATUS */}

                          <td>

                            <StatusBadge
                              status={user.status}
                            />

                          </td>

                          {/* AVAILABLE ACTIONS */}

                          <td>

                            <div className="ac-table-actions">

                              {/* VIEW USER DETAILS */}

                              <button
                                type="button"
                                className="ac-btn ac-btn-sm ac-btn-light"
                                aria-expanded={open}
                                onClick={() =>
                                  setExpanded(
                                    open
                                      ? null
                                      : user.id
                                  )
                                }
                              >

                                {open
                                  ? 'Hide'
                                  : 'Details'}

                              </button>

                              {/* ACCOUNT STATUS BUTTONS */}

                              {actionsFor(user).map(
                                ([label, next]) => (

                                  <button
                                    key={next}
                                    type="button"

                                    className={
                                      'ac-btn ac-btn-sm ' +
                                      (
                                        next === 'ACTIVE'
                                          ? 'ac-btn-primary'
                                          : 'ac-btn-danger-outline'
                                      )
                                    }

                                    onClick={() => {
                                      setSuccess('');

                                      setChange({
                                        user,
                                        label,
                                        next,
                                      });
                                    }}
                                  >

                                    {label}

                                  </button>

                                )
                              )}

                            </div>

                          </td>

                        </tr>

                        {/* EXPANDED USER DETAILS */}

                        {open && (
                          <UserDetails
                            user={user}
                          />
                        )}

                      </Fragment>
                    );
                  })}

                </tbody>

              </table>

            </div>

            {/* ============================== */}
            {/* PAGINATION                     */}
            {/* ============================== */}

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

      </section>

      {/* ==================================== */}
      {/* ACCOUNT CONFIRMATION DIALOG          */}
      {/* ==================================== */}

      {change && (
        <ConfirmDialog
          open

          title={
            change.label + ' account?'
          }

          message={
            change.user.fullName +
            ' (' +
            change.user.email +
            ') will become ' +
            change.next.toLowerCase() +
            '. This ends any existing sessions for this account.'
          }

          confirmText={change.label}

          variant={
            change.next === 'ACTIVE'
              ? 'success'
              : 'danger'
          }

          onCancel={() => setChange(null)}

          onConfirm={confirmChange}
        />
      )}

      {/* ==================================== */}
      {/* SUCCESS NOTIFICATION                 */}
      {/* ==================================== */}

      <SuccessToast
        message={success}
        onClose={() => setSuccess('')}
      />

    </div>
  );
}