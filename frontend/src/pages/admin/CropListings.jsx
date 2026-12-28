import {
  Fragment,
  useEffect,
  useState,
} from 'react';

import {
  Wheat,
  RefreshCw,
  Pencil,
  Eye,
  Power,
  Save,
  Search,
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
  StatusBadge,
  SuccessToast,
} from '../../components/common/SharedComponents';

// ==========================================
// CONFIGURATION
// ==========================================

const PAGE_SIZE = 10;

const ENDPOINT = '/crop-listings';

const currency = new Intl.NumberFormat(
  'en-PK',
  {
    style: 'currency',
    currency: 'PKR',
    maximumFractionDigits: 2,
  }
);

// ==========================================
// EDIT CROP LISTING FORM
// ==========================================

function ListingEditor({
  listing,
  onCancel,
  onSaved,
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const committed =
    Number(listing.quantityListed) -
    Number(listing.quantityAvailable);

  // ========================================
  // SAVE UPDATED LISTING
  // ========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const form = new FormData(
      event.currentTarget
    );

    const changes = {};

    for (const [key, raw] of form) {
      const numeric =
        key === 'pricePerUnit' ||
        key === 'quantityListed';

      const value = numeric
        ? Number(raw)
        : raw.trim();

      const previous = numeric
        ? Number(listing[key])
        : listing[key];

      if (value !== previous) {
        changes[key] = value;
      }
    }

    // VALIDATION

    if (form.get('title').trim().length < 3) {
      setError(
        'Crop title must contain at least 3 characters.'
      );
      return;
    }

    if (form.get('location').trim().length < 3) {
      setError(
        'Location must contain at least 3 characters.'
      );
      return;
    }

    if (
      form.get('description').trim().length < 10
    ) {
      setError(
        'Description must contain at least 10 characters.'
      );
      return;
    }

    if (!Object.keys(changes).length) {
      setError(
        'Make at least one change before saving.'
      );
      return;
    }

    const from = form.get('availableFrom');
    const until = form.get('availableUntil');

    if (from > until) {
      setError(
        'Availability end date cannot be before the start date.'
      );
      return;
    }

    if (
      listing.harvestDate &&
      from < listing.harvestDate
    ) {
      setError(
        'Availability cannot begin before the harvest date.'
      );
      return;
    }

    setSaving(true);
    setError('');

    try {
      const { data } = await api.patch(
        `${ENDPOINT}/${listing.id}`,
        changes
      );

      if (
        !data?.success ||
        data.data?.id !== listing.id
      ) {
        throw new Error(
          'Listing update could not be confirmed.'
        );
      }

      onSaved('Crop listing updated successfully.');

    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  }

  // ========================================
  // EDIT FORM INTERFACE
  // ========================================

  return (
    <form onSubmit={handleSubmit}>

      <fieldset disabled={saving}>

        <h5 className="fw-semibold mb-3">
          Edit crop listing
        </h5>

        <div className="row g-3">

          {/* CROP TITLE */}

          <div className="col-md-6">

            <label
              className="form-label"
              htmlFor="listingTitle"
            >
              Crop title
            </label>

            <input
              id="listingTitle"
              className="form-control"
              name="title"
              defaultValue={listing.title}
              minLength={3}
              maxLength={150}
              required
            />

          </div>

          {/* LOCATION */}

          <div className="col-md-6">

            <label
              className="form-label"
              htmlFor="listingLocation"
            >
              Location
            </label>

            <input
              id="listingLocation"
              className="form-control"
              name="location"
              defaultValue={listing.location}
              minLength={3}
              maxLength={200}
              required
            />

          </div>

          {/* DESCRIPTION */}

          <div className="col-12">

            <label
              className="form-label"
              htmlFor="listingDescription"
            >
              Description
            </label>

            <textarea
              id="listingDescription"
              className="form-control"
              name="description"
              rows={3}
              defaultValue={listing.description}
              minLength={10}
              maxLength={2000}
              required
            />

          </div>

          {/* PRICE */}

          <div className="col-md-4">

            <label
              className="form-label"
              htmlFor="listingPrice"
            >
              Price per {listing.unit} (PKR)
            </label>

            <input
              id="listingPrice"
              type="number"
              className="form-control"
              name="pricePerUnit"
              min="0"
              max="9999999999.99"
              step="0.01"
              defaultValue={listing.pricePerUnit}
              required
            />

          </div>

          {/* QUANTITY */}

          <div className="col-md-4">

            <label
              className="form-label"
              htmlFor="listingQuantity"
            >
              Total quantity ({listing.unit})
            </label>

            <input
              id="listingQuantity"
              type="number"
              className="form-control"
              name="quantityListed"
              min={Math.max(1, committed)}
              max="1000000000"
              step="1"
              defaultValue={listing.quantityListed}
              required
            />

            <small className="text-muted">
              {committed} {listing.unit} already committed
            </small>

          </div>

          {/* QUALITY GRADE */}

          <div className="col-md-4">

            <label
              className="form-label"
              htmlFor="listingGrade"
            >
              Quality grade
            </label>

            <select
              id="listingGrade"
              className="form-select"
              name="qualityGrade"
              defaultValue={listing.qualityGrade}
            >
              <option value="A">Grade A</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
            </select>

          </div>

          {/* AVAILABLE FROM */}

          <div className="col-md-6">

            <label
              className="form-label"
              htmlFor="availableFrom"
            >
              Available from
            </label>

            <input
              id="availableFrom"
              type="date"
              className="form-control"
              name="availableFrom"
              min={listing.harvestDate || undefined}
              defaultValue={listing.availableFrom}
              required
            />

          </div>

          {/* AVAILABLE UNTIL */}

          <div className="col-md-6">

            <label
              className="form-label"
              htmlFor="availableUntil"
            >
              Available until
            </label>

            <input
              id="availableUntil"
              type="date"
              className="form-control"
              name="availableUntil"
              defaultValue={listing.availableUntil}
              required
            />

          </div>

        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div
            className="alert alert-danger mt-3"
            role="alert"
          >
            {error}
          </div>
        )}

        {/* FORM BUTTONS */}

        <div className="d-flex gap-2 mt-4">

          <button
            type="submit"
            className="ac-btn ac-btn-primary"
          >

            {saving ? (
              <RefreshCw
                size={16}
                className="ac-spin"
              />
            ) : (
              <Save size={16} />
            )}

            {saving
              ? 'Saving...'
              : 'Save changes'}

          </button>

          <button
            type="button"
            className="ac-btn ac-btn-light"
            onClick={onCancel}
          >
            Cancel
          </button>

        </div>

      </fieldset>

    </form>
  );
}

// ==========================================
// MAIN CROP LISTINGS COMPONENT
// ==========================================

export default function CropListings() {

  // DATA STATES

  const [query, setQuery] = useState({
    page: 1,
  });

  const [result, setResult] = useState({
    data: [],
    total: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // INTERACTION STATES

  const [selection, setSelection] = useState(null);
  const [target, setTarget] = useState(null);

  const editing = selection?.mode === 'edit';

  // ========================================
  // FETCH CROP LISTINGS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const { signal } = controller;

    async function loadListings() {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get(
          ENDPOINT,
          {
            params: {
              ...query,
              limit: PAGE_SIZE,
            },
            signal,
          }
        );

        if (signal.aborted) return;

        if (
          !data?.success ||
          !Array.isArray(data.data) ||
          !Number.isInteger(data.total)
        ) {
          throw new Error(
            'Unexpected crop listings response.'
          );
        }

        const lastPage = Math.max(
          1,
          Math.ceil(data.total / PAGE_SIZE)
        );

        if (query.page > lastPage) {
          setQuery({
            ...query,
            page: lastPage,
          });
          return;
        }

        setResult(data);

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

    loadListings();

    return () => controller.abort();

  }, [query]);

  // ========================================
  // REFRESH LISTINGS
  // ========================================

  function refresh(next = query) {
    setSelection(null);
    setQuery({ ...next });
  }

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  function handleSearch(event) {
    event.preventDefault();

    const filters = {
      page: 1,
    };

    const form = new FormData(
      event.currentTarget
    );

    for (const [key, value] of form) {
      if (value.trim()) {
        filters[key] = value.trim();
      }
    }

    refresh(filters);
  }

  // ========================================
  // SUCCESSFUL UPDATE
  // ========================================

  function handleSaved(message) {
    setSuccess(message);
    setTarget(null);
    refresh();
  }

  // ========================================
  // DEACTIVATE LISTING
  // ========================================

  async function deactivateListing() {
    if (!target) return;

    try {
      const { data } = await api.delete(
        `${ENDPOINT}/${target.id}`
      );

      if (
        !data?.success ||
        data.id !== target.id
      ) {
        throw new Error(
          'Deactivation could not be confirmed.'
        );
      }

      handleSaved(
        'Crop listing deactivated successfully.'
      );

    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  const filtered =
    Object.keys(query).length > 1;

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE HEADER */}

      <PageHeader
        title="Crop listings"
        description="Review agricultural products, prices and available stock across all farms."
        icon={Wheat}
        actions={
          <button
            type="button"
            className="ac-btn ac-btn-secondary"
            disabled={loading || editing}
            onClick={() => refresh()}
          >
            <RefreshCw
              size={16}
              className={loading ? 'ac-spin' : ''}
            />
            Refresh
          </button>
        }
      />

      {/* MAIN CARD */}

      <section className="ac-card ac-card-body">

        {/* SEARCH TOOLBAR */}

        <form
          onSubmit={handleSearch}
          onReset={() => refresh({ page: 1 })}
        >

          <fieldset
            disabled={editing || loading}
            className="d-flex flex-wrap gap-2 mb-4"
          >

            <input
              type="search"
              name="search"
              className="form-control flex-grow-1 w-auto"
              placeholder="Search crop title"
              aria-label="Crop title"
              maxLength={150}
            />

            <input
              type="search"
              name="location"
              className="form-control w-auto"
              placeholder="Location"
              aria-label="Location"
              maxLength={200}
            />

            <select
              className="ac-filter-select"
              name="status"
              aria-label="Listing status"
            >
              <option value="">
                All statuses
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="SOLD_OUT">
                Sold out
              </option>

              <option value="INACTIVE">
                Inactive
              </option>
            </select>

            <button
              type="submit"
              className="ac-btn ac-btn-primary"
            >
              <Search size={16} />
              Search
            </button>

            <button
              type="reset"
              className="ac-btn ac-btn-light"
            >
              Reset
            </button>

          </fieldset>

        </form>

        {/* LOADING STATE */}

        {loading ? (

          <LoadingSpinner
            message="Loading crop listings..."
          />

        ) : error ? (

          <ErrorMessage
            message={error}
            onRetry={() => refresh()}
          />

        ) : !result.total ? (

          <EmptyState
            icon={Wheat}
            title={
              filtered
                ? 'No matching crops'
                : 'No crop listings yet'
            }
            description={
              filtered
                ? 'Reset the filters or try another search.'
                : 'Listings will appear when verified farmers add their crops.'
            }
          />

        ) : (

          <>

            {/* TOTAL RECORDS */}

            <p
              className="ac-text-muted"
              aria-live="polite"
            >
              {result.total}
              {filtered
                ? ' matching listings'
                : ' total listings'}
            </p>

            {/* CROP LISTINGS TABLE */}

            <div className="ac-table-wrapper">

              <table className="ac-table">

                <thead>
                  <tr>
                    <th>Crop</th>
                    <th>Farm</th>
                    <th>Price</th>
                    <th>Available</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {result.data.map((listing) => {

                    const open =
                      selection?.id === listing.id;

                    const inactive =
                      listing.status === 'INACTIVE';

                    return (
                      <Fragment key={listing.id}>

                        <tr>

                          {/* CROP INFORMATION */}

                          <td>
                            <div className="ac-table-primary-text">
                              {listing.title}
                            </div>

                            <div className="ac-table-secondary-text">
                              {listing.category?.name || '—'}
                            </div>
                          </td>

                          {/* FARM INFORMATION */}

                          <td>
                            <div className="ac-table-primary-text">
                              {listing.farmer?.farmName || '—'}
                            </div>

                            <div className="ac-table-secondary-text">
                              {listing.location}
                            </div>
                          </td>

                          {/* PRICE */}

                          <td>
                            {currency.format(
                              Number(listing.pricePerUnit)
                            )}
                            {' / '}
                            {listing.unit}
                          </td>

                          {/* QUANTITY */}

                          <td>
                            {listing.quantityAvailable}
                            {' '}
                            {listing.unit}
                          </td>

                          {/* LISTING STATUS */}

                          <td>
                            <StatusBadge
                              status={listing.status}
                            />
                          </td>

                          {/* ACTION BUTTONS */}

                          <td>

                            <div className="ac-table-actions">

                              <button
                                type="button"
                                className="ac-btn ac-btn-sm ac-btn-light"
                                disabled={editing}
                                aria-expanded={open}
                                onClick={() =>
                                  setSelection(
                                    open
                                      ? null
                                      : {
                                          id: listing.id,
                                          mode: 'details',
                                        }
                                  )
                                }
                              >
                                <Eye size={14} />

                                {open
                                  ? 'Hide'
                                  : 'Details'}
                              </button>

                              {!inactive && (
                                <>

                                  <button
                                    type="button"
                                    className="ac-btn ac-btn-sm ac-btn-secondary"
                                    disabled={editing}
                                    onClick={() => {
                                      setSuccess('');

                                      setSelection({
                                        id: listing.id,
                                        mode: 'edit',
                                      });
                                    }}
                                  >
                                    <Pencil size={14} />
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    className="ac-btn ac-btn-sm ac-btn-danger-outline"
                                    disabled={editing}
                                    onClick={() => {
                                      setSuccess('');
                                      setTarget(listing);
                                    }}
                                  >
                                    <Power size={14} />
                                    Deactivate
                                  </button>

                                </>
                              )}

                            </div>

                          </td>

                        </tr>

                        {/* EXPANDED DETAILS */}

                        {open && (

                          <tr>

                            <td
                              colSpan={6}
                              className="bg-light"
                              style={{
                                whiteSpace: 'normal',
                              }}
                            >

                              {editing ? (

                                <ListingEditor
                                  listing={listing}
                                  onCancel={() =>
                                    setSelection(null)
                                  }
                                  onSaved={handleSaved}
                                />

                              ) : (

                                <div className="p-2">

                                  <h6 className="fw-semibold">
                                    Crop details
                                  </h6>

                                  <p className="ac-wrap-text">
                                    {listing.description}
                                  </p>

                                  <dl className="ac-grid ac-grid-3 mb-0">

                                    <div>
                                      <dt className="ac-text-muted ac-text-small">
                                        Quality grade
                                      </dt>

                                      <dd>
                                        {listing.qualityGrade}
                                      </dd>
                                    </div>

                                    <div>
                                      <dt className="ac-text-muted ac-text-small">
                                        Total quantity
                                      </dt>

                                      <dd>
                                        {listing.quantityListed}
                                        {' '}
                                        {listing.unit}
                                      </dd>
                                    </div>

                                    <div>
                                      <dt className="ac-text-muted ac-text-small">
                                        Available quantity
                                      </dt>

                                      <dd>
                                        {listing.quantityAvailable}
                                        {' '}
                                        {listing.unit}
                                      </dd>
                                    </div>

                                    <div>
                                      <dt className="ac-text-muted ac-text-small">
                                        Harvest date
                                      </dt>

                                      <dd>
                                        {listing.harvestDate ||
                                          'Not provided'}
                                      </dd>
                                    </div>

                                    <div>
                                      <dt className="ac-text-muted ac-text-small">
                                        Available from
                                      </dt>

                                      <dd>
                                        {listing.availableFrom}
                                      </dd>
                                    </div>

                                    <div>
                                      <dt className="ac-text-muted ac-text-small">
                                        Available until
                                      </dt>

                                      <dd>
                                        {listing.availableUntil}
                                      </dd>
                                    </div>

                                  </dl>

                                </div>
                              )}

                            </td>

                          </tr>

                        )}

                      </Fragment>
                    );
                  })}

                </tbody>

              </table>

            </div>

            {/* PAGINATION */}

            {!editing && (
              <Pagination
                currentPage={query.page}
                totalItems={result.total}
                pageSize={PAGE_SIZE}
                onPageChange={(page) =>
                  refresh({
                    ...query,
                    page,
                  })
                }
              />
            )}

          </>
        )}

      </section>

      {/* CONFIRMATION DIALOG */}

      {target && (
        <ConfirmDialog
          open
          title="Deactivate crop listing?"
          message={
            `"${target.title}" will be removed from the marketplace. The current backend does not support reactivation or editing of inactive listings.`
          }
          confirmText="Deactivate"
          variant="danger"
          onCancel={() => setTarget(null)}
          onConfirm={deactivateListing}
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