import {
  useEffect,
  useState,
} from 'react';

import {
  FolderTree,
  Plus,
  Pencil,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Power,
  Save,
  X,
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

const EMPTY_FORM = {
  name: '',
  description: '',
};

// ==========================================
// CROP CATEGORY MANAGEMENT
// ==========================================

export default function CropCategories() {

  // DATA STATES

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);

  // SEARCH AND FILTER STATES

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  // FORM STATES

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // CONFIRMATION STATE

  const [change, setChange] = useState(null);

  // ========================================
  // FETCH CROP CATEGORIES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get(
          '/crop-categories',
          { signal: controller.signal }
        );

        if (!Array.isArray(data)) {
          throw new Error(
            'Unexpected category response.'
          );
        }

        if (!controller.signal.aborted) {
          setCategories(data);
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

    loadCategories();

    return () => controller.abort();

  }, [revision]);

  // ========================================
  // REFRESH CATEGORIES
  // ========================================

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  // ========================================
  // CATEGORY STATISTICS
  // ========================================

  const activeCount = categories.filter(
    (category) => category.active
  ).length;

  const inactiveCount =
    categories.length - activeCount;

  // ========================================
  // SEARCH AND FILTER
  // ========================================

  const term = search.trim().toLowerCase();

  const filtered = categories.filter((category) => {
    const matchesSearch =
      category.name.toLowerCase().includes(term) ||
      (category.description || '')
        .toLowerCase()
        .includes(term);

    const matchesStatus =
      !status ||
      (status === 'ACTIVE' && category.active) ||
      (status === 'INACTIVE' && !category.active);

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
  // OPEN CREATE FORM
  // ========================================

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setSuccess('');
    setShowForm(true);
  }

  // ========================================
  // OPEN EDIT FORM
  // ========================================

  function openEdit(category) {
    setEditing(category);

    setForm({
      name: category.name,
      description: category.description || '',
    });

    setFormError('');
    setSuccess('');
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  // ========================================
  // CLOSE FORM
  // ========================================

  function closeForm() {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
  }

  // ========================================
  // HANDLE FORM INPUT
  // ========================================

  function handleInput(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError('');
  }

  // ========================================
  // CREATE OR UPDATE CATEGORY
  // ========================================

  async function saveCategory(event) {
    event.preventDefault();

    if (saving) return;

    const name = form.name
      .trim()
      .replace(/\s+/g, ' ');

    const description =
      form.description.trim();

    if (name.length < 2 || name.length > 100) {
      setFormError(
        'Category name must contain 2 to 100 characters.'
      );
      return;
    }

    if (description.length > 500) {
      setFormError(
        'Description cannot exceed 500 characters.'
      );
      return;
    }

    const duplicate = categories.some(
      (category) =>
        category.id !== editing?.id &&
        category.name.toLowerCase() ===
          name.toLowerCase()
    );

    if (duplicate) {
      setFormError(
        'A category with this name already exists.'
      );
      return;
    }

    const payload = {};

    if (editing) {
      if (name !== editing.name) {
        payload.name = name;
      }

      if (
        description !==
        (editing.description || '')
      ) {
        payload.description = description || null;
      }

      if (!Object.keys(payload).length) {
        setFormError(
          'Make a change before saving.'
        );
        return;
      }
    } else {
      payload.name = name;
      payload.description = description || null;
    }

    setSaving(true);
    setFormError('');
    setSuccess('');

    try {
      const response = editing
        ? await api.patch(
            `/crop-categories/${editing.id}`,
            payload
          )
        : await api.post(
            '/crop-categories',
            payload
          );

      const { data } = response;

      if (
        !data?.success ||
        !data.category?.id ||
        (editing &&
          data.category.id !== editing.id)
      ) {
        throw new Error(
          'Category save could not be confirmed. Refresh the page.'
        );
      }

      const saved = data.category;

      setCategories((previous) => {
        const updated = editing
          ? previous.map((category) =>
              category.id === saved.id
                ? saved
                : category
            )
          : [...previous, saved];

        return updated.sort((a, b) =>
          a.name.localeCompare(b.name)
        );
      });

      setSuccess(
        editing
          ? 'Category updated successfully.'
          : 'Category created successfully.'
      );

      closeForm();
      clearFilters();

    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // ========================================
  // ACTIVATE OR DEACTIVATE CATEGORY
  // ========================================

  async function confirmStatusChange() {
    if (!change) return;

    const category = change;

    try {
      const response = category.active
        ? await api.delete(
            `/crop-categories/${category.id}`
          )
        : await api.patch(
            `/crop-categories/${category.id}`,
            { active: true }
          );

      const { data } = response;

      const confirmed = category.active
        ? data?.success && data.id === category.id
        : data?.success &&
          data.category?.id === category.id &&
          data.category.active === true;

      if (!confirmed) {
        throw new Error(
          'Status update could not be confirmed. Refresh the page.'
        );
      }

      setCategories((previous) =>
        previous.map((item) =>
          item.id === category.id
            ? category.active
              ? { ...item, active: false }
              : data.category
            : item
        )
      );

      setSuccess(
        category.active
          ? 'Category deactivated successfully.'
          : 'Category activated successfully.'
      );

      setChange(null);

    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  // ========================================
  // MAIN INTERFACE
  // ========================================

  return (
    <div className="ac-page">

      {/* PAGE HEADER */}

      <PageHeader
        title="Crop categories"
        description="Organize agricultural products into marketplace categories."
        icon={FolderTree}
        actions={
          <div className="d-flex gap-2 flex-wrap">

            <button
              type="button"
              className="ac-btn ac-btn-secondary"
              onClick={refresh}
              disabled={loading || saving || showForm}
            >
              <RefreshCw
                size={16}
                className={loading ? 'ac-spin' : ''}
              />
              Refresh
            </button>

            <button
              type="button"
              className="ac-btn ac-btn-primary"
              onClick={openCreate}
              disabled={
                loading || saving || showForm || !!error
              }
            >
              <Plus size={17} />
              Add category
            </button>

          </div>
        }
      />

      {/* STATISTICS */}

      {!error && (
        <div className="ac-grid ac-grid-3">

          <StatCard
            title="Total categories"
            value={categories.length}
            icon={FolderTree}
            color="blue"
            description="All crop categories"
            loading={loading}
          />

          <StatCard
            title="Active categories"
            value={activeCount}
            icon={CheckCircle2}
            color="green"
            description="Available to marketplace users"
            loading={loading}
          />

          <StatCard
            title="Inactive categories"
            value={inactiveCount}
            icon={XCircle}
            color="red"
            description="Currently disabled"
            loading={loading}
          />

        </div>
      )}

      {/* CREATE AND EDIT FORM */}

      {showForm && (
        <section className="ac-card">

          <div className="ac-card-header">

            <h3>
              {editing
                ? 'Edit category'
                : 'Create category'}
            </h3>

            <button
              type="button"
              className="ac-btn ac-btn-light ac-btn-sm"
              onClick={closeForm}
              disabled={saving}
              aria-label="Close category form"
            >
              <X size={18} />
            </button>

          </div>

          <form
            className="ac-card-body"
            onSubmit={saveCategory}
          >

            {formError && (
              <div
                className="alert alert-danger mb-3"
                role="alert"
              >
                {formError}
              </div>
            )}

            {/* CATEGORY NAME */}

            <div className="mb-3">

              <label
                htmlFor="categoryName"
                className="form-label fw-semibold"
              >
                Category name
                <span className="text-danger"> *</span>
              </label>

              <input
                id="categoryName"
                type="text"
                name="name"
                className="form-control"
                placeholder="Example: Cereals"
                value={form.name}
                onChange={handleInput}
                minLength={2}
                maxLength={100}
                required
                autoFocus
                disabled={saving}
              />

              <div className="form-text">
                Enter a unique category name.
              </div>

            </div>

            {/* DESCRIPTION */}

            <div className="mb-4">

              <label
                htmlFor="categoryDescription"
                className="form-label fw-semibold"
              >
                Description
              </label>

              <textarea
                id="categoryDescription"
                name="description"
                className="form-control"
                rows={4}
                placeholder="Example: Includes wheat, rice and maize."
                value={form.description}
                onChange={handleInput}
                maxLength={500}
                disabled={saving}
              />

              <div className="form-text text-end">
                {form.description.length}/500
              </div>

            </div>

            {/* FORM BUTTONS */}

            <div className="d-flex gap-2 flex-wrap">

              <button
                type="submit"
                className="ac-btn ac-btn-primary"
                disabled={saving}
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
                  : editing
                    ? 'Save changes'
                    : 'Create category'}
              </button>

              <button
                type="button"
                className="ac-btn ac-btn-light"
                onClick={closeForm}
                disabled={saving}
              >
                Cancel
              </button>

            </div>

          </form>

        </section>
      )}

      {/* CATEGORY TABLE CARD */}

      <section className="ac-card ac-card-body">

        {/* SEARCH AND FILTER */}

        <div className="ac-toolbar">

          <SearchBar
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search categories"
            ariaLabel="Search crop categories"
          />

          <div className="ac-toolbar-right">

            <select
              className="ac-filter-select"
              aria-label="Filter category status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">
                All statuses
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="INACTIVE">
                Inactive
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

        {/* LOADING AND ERROR HANDLING */}

        {loading ? (

          <LoadingSpinner
            message="Loading crop categories..."
          />

        ) : error ? (

          <ErrorMessage
            message={error}
            onRetry={refresh}
          />

        ) : !filtered.length ? (

          <EmptyState
            icon={FolderTree}
            title={
              categories.length
                ? 'No matching categories'
                : 'No crop categories yet'
            }
            description={
              categories.length
                ? 'Try another search or clear the filters.'
                : 'Create your first category to organize crop listings.'
            }
            actionLabel={
              categories.length
                ? 'Clear filters'
                : showForm
                  ? undefined
                  : 'Add category'
            }
            onAction={
              categories.length
                ? clearFilters
                : showForm
                  ? undefined
                  : openCreate
            }
          />

        ) : (

          <>

            {/* CATEGORIES TABLE */}

            <div className="ac-table-wrapper">

              <table className="ac-table">

                <thead>
                  <tr>
                    <th scope="col">Category</th>
                    <th scope="col">Description</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {visible.map((category) => (
                    <tr key={category.id}>

                      <td>
                        <div className="d-flex align-items-center gap-2">

                          <div className="ac-avatar">
                            <FolderTree size={18} />
                          </div>

                          <div className="ac-table-primary-text">
                            {category.name}
                          </div>

                        </div>
                      </td>

                      <td>
                        <div
                          className="ac-wrap-text"
                          style={{
                            maxWidth: '350px',
                            whiteSpace: 'normal',
                          }}
                        >
                          {category.description ||
                            'No description'}
                        </div>
                      </td>

                      <td>
                        <StatusBadge
                          status={
                            category.active
                              ? 'ACTIVE'
                              : 'INACTIVE'
                          }
                        />
                      </td>

                      <td>

                        <div className="ac-table-actions">

                          <button
                            type="button"
                            className="ac-btn ac-btn-sm ac-btn-light"
                            onClick={() =>
                              openEdit(category)
                            }
                            disabled={showForm || saving}
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            className={
                              'ac-btn ac-btn-sm ' +
                              (category.active
                                ? 'ac-btn-danger-outline'
                                : 'ac-btn-primary')
                            }
                            disabled={showForm || saving}
                            onClick={() => {
                              setSuccess('');
                              setChange(category);
                            }}
                          >
                            <Power size={14} />

                            {category.active
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>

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
          title={
            change.active
              ? 'Deactivate category?'
              : 'Activate category?'
          }
          message={
            change.active
              ? `"${change.name}" will be hidden from the category list for regular users. Its database record will be preserved.`
              : `"${change.name}" will become available to marketplace users again.`
          }
          confirmText={
            change.active
              ? 'Deactivate'
              : 'Activate'
          }
          variant={
            change.active
              ? 'danger'
              : 'success'
          }
          onCancel={() => setChange(null)}
          onConfirm={confirmStatusChange}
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