import {
  useEffect,
  useState,
} from 'react';

import {
  BadgeCheck,
  RefreshCw,
  Tractor,
  Clock3,
  CheckCircle2,
  XCircle,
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
// PAGINATION CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

// ==========================================
// FARMER VERIFICATION COMPONENT
// ==========================================

export default function FarmerVerification() {

  // DATA STATES

  const [profiles, setProfiles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);

  // FILTER STATES

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  // CONFIRMATION STATE

  const [change, setChange] = useState(null);

  // ========================================
  // FETCH FARMER PROFILES AND USERS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfiles() {
      setLoading(true);
      setError('');

      try {
        const [profileResponse, userResponse] =
          await Promise.all([
            api.get(
              '/crop-listings/farmer-profiles',
              { signal: controller.signal }
            ),

            api.get(
              '/users',
              { signal: controller.signal }
            ),
          ]);

        if (
          !Array.isArray(profileResponse.data) ||
          !Array.isArray(userResponse.data)
        ) {
          throw new Error(
            'Unexpected farmer profile response.'
          );
        }

        if (!controller.signal.aborted) {
          setProfiles(profileResponse.data);
          setUsers(userResponse.data);
        }

      } catch (err) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProfiles();

    return () => controller.abort();

  }, [revision]);

  // ========================================
  // REFRESH DATA
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // CONNECT FARM PROFILES WITH USER ACCOUNTS
  // ========================================

  const userMap = new Map(
    users.map((user) => [user.id, user])
  );

  const farmers = profiles.map((profile) => ({
    ...profile,

    owner: userMap.get(profile.userId),
  }));

  // ========================================
  // VERIFICATION STATISTICS
  // ========================================

  const pending = farmers.filter(
    (farmer) =>
      farmer.verificationStatus === 'PENDING'
  ).length;

  const approved = farmers.filter(
    (farmer) =>
      farmer.verificationStatus === 'APPROVED'
  ).length;

  const rejected = farmers.filter(
    (farmer) =>
      farmer.verificationStatus === 'REJECTED'
  ).length;

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const term = search.trim().toLowerCase();

  const filtered = farmers.filter((farmer) => {
    const matchesSearch = [
      farmer.farmName,
      farmer.location,
      farmer.contact,
      farmer.owner?.fullName,
      farmer.owner?.email,
    ].some((value) =>
      String(value ?? '')
        .toLowerCase()
        .includes(term)
    );

    const matchesStatus =
      !status ||
      farmer.verificationStatus === status;

    return matchesSearch && matchesStatus;
  });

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
  // RESET FILTERS
  // ========================================

  function clearFilters() {
    setSearch('');
    setStatus('');
    setPage(1);
  }

  // ========================================
  // OPEN CONFIRMATION DIALOG
  // ========================================

  function requestChange(farmer, next) {
    setSuccess('');

    setChange({
      farmer,
      next,

      label:
        next === 'APPROVED'
          ? 'Approve'
          : 'Reject',
    });
  }

  // ========================================
  // UPDATE FARMER VERIFICATION
  // ========================================

  async function confirmChange() {
    if (!change) return;

    const { farmer, next } = change;

    try {
      const { data } = await api.patch(
        `/crop-listings/farmer-profiles/${farmer.id}/verify`,
        {
          verificationStatus: next,
        }
      );

      if (
        data?.id !== farmer.id ||
        data?.verificationStatus !== next
      ) {
        throw new Error(
          'Verification could not be confirmed. Refresh the page.'
        );
      }

      setProfiles((previous) =>
        previous.map((profile) =>
          profile.id === farmer.id
            ? { ...profile, ...data }
            : profile
        )
      );

      setChange(null);

      setSuccess(
        `${farmer.farmName} has been ${next.toLowerCase()} successfully.`
      );

    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  // ========================================
  // USER INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE HEADER */}

      <PageHeader
        title="Farmer verification"
        description="Review farm profiles and manage farmer verification requests."
        icon={BadgeCheck}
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

      {/* STATISTICS CARDS */}

      {!error && (
        <div className="ac-grid ac-grid-4">

          <StatCard
            title="Total farms"
            value={farmers.length}
            icon={Tractor}
            color="blue"
            description="Submitted farm profiles"
            loading={loading}
          />

          <StatCard
            title="Pending"
            value={pending}
            icon={Clock3}
            color="orange"
            description="Awaiting verification"
            loading={loading}
          />

          <StatCard
            title="Approved"
            value={approved}
            icon={CheckCircle2}
            color="green"
            description="Verified farm profiles"
            loading={loading}
          />

          <StatCard
            title="Rejected"
            value={rejected}
            icon={XCircle}
            color="red"
            description="Rejected farm profiles"
            loading={loading}
          />

        </div>
      )}

      {/* FARMER MANAGEMENT CARD */}

      <section className="ac-card ac-card-body">

        {/* SEARCH AND FILTER TOOLBAR */}

        <div className="ac-toolbar">

          <SearchBar
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search farmer, farm or location"
            ariaLabel="Search farmer profiles"
          />

          <div className="ac-toolbar-right">

            <select
              className="ac-filter-select"
              aria-label="Filter verification status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">
                All statuses
              </option>

              <option value="PENDING">
                Pending
              </option>

              <option value="APPROVED">
                Approved
              </option>

              <option value="REJECTED">
                Rejected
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
            message="Loading farmer profiles..."
          />

        ) : error ? (

          <ErrorMessage
            message={error}
            onRetry={refresh}
          />

        ) : !filtered.length ? (

          <EmptyState
            icon={Tractor}
            title={
              farmers.length
                ? 'No matching farmers'
                : 'No farm profiles submitted'
            }
            description={
              farmers.length
                ? 'Try another search or clear the filters.'
                : 'Farm profiles will appear here when farmers submit their information.'
            }
            actionLabel={
              farmers.length
                ? 'Clear filters'
                : 'Refresh'
            }
            onAction={
              farmers.length
                ? clearFilters
                : refresh
            }
          />

        ) : (

          <>

            {/* FARMER TABLE */}

            <div className="ac-table-wrapper">

              <table className="ac-table">

                <thead>
                  <tr>
                    <th>Farmer</th>
                    <th>Farm details</th>
                    <th>Contact</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {visible.map((farmer) => (
                    <tr key={farmer.id}>

                      {/* FARMER INFORMATION */}

                      <td>
                        <div className="ac-table-primary-text">
                          {farmer.owner?.fullName ||
                            'Unknown farmer'}
                        </div>

                        <div className="ac-table-secondary-text">
                          {farmer.owner?.email || '—'}
                        </div>
                      </td>

                      {/* FARM INFORMATION */}

                      <td>
                        <div className="ac-table-primary-text">
                          {farmer.farmName}
                        </div>

                        <div className="ac-table-secondary-text">
                          {farmer.location}
                        </div>
                      </td>

                      {/* CONTACT */}

                      <td>
                        {farmer.contact || '—'}
                      </td>

                      {/* SUBMISSION DATE */}

                      <td>
                        {farmer.createdAt
                          ? new Date(
                              farmer.createdAt
                            ).toLocaleDateString('en-GB')
                          : '—'}
                      </td>

                      {/* VERIFICATION STATUS */}

                      <td>
                        <StatusBadge
                          status={farmer.verificationStatus}
                        />
                      </td>

                      {/* ADMIN ACTIONS */}

                      <td>

                        <div className="ac-table-actions">

                          {farmer.verificationStatus !==
                            'APPROVED' && (

                            <button
                              type="button"
                              className="ac-btn ac-btn-sm ac-btn-primary"
                              onClick={() =>
                                requestChange(
                                  farmer,
                                  'APPROVED'
                                )
                              }
                            >
                              Approve
                            </button>

                          )}

                          {farmer.verificationStatus !==
                            'REJECTED' && (

                            <button
                              type="button"
                              className="ac-btn ac-btn-sm ac-btn-danger-outline"
                              onClick={() =>
                                requestChange(
                                  farmer,
                                  'REJECTED'
                                )
                              }
                            >
                              Reject
                            </button>

                          )}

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
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />

          </>
        )}

      </section>

      {/* CONFIRMATION DIALOG */}

      {change && (
        <ConfirmDialog
          open
          title={`${change.label} farmer profile?`}
          message={
            change.next === 'APPROVED'
              ? `Approve ${change.farmer.farmName} and allow this farmer to create crop listings?`
              : `Reject the verification of ${change.farmer.farmName}? The farmer will lose permission to create new crop listings.`
          }
          confirmText={change.label}
          variant={
            change.next === 'APPROVED'
              ? 'success'
              : 'danger'
          }
          onCancel={() => setChange(null)}
          onConfirm={confirmChange}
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