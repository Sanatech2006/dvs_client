import { useCallback, useEffect, useState } from 'react';
import { extractApiError, extractFieldErrors } from '../../api/client';
import {
  bulkDeleteStaff,
  createStaff,
  deleteStaff,
  downloadStaffTemplate,
  importStaffExcel,
  listStaff,
  listStaffDepartments,
  previewStaffExcel,
  updateStaff,
} from '../../api/staff';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import DetailModal from '../../components/common/DetailModal';
import ExcelBulkModal from '../../components/common/ExcelBulkModal';
import {
  DownloadIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadCloudIcon,
} from '../../components/common/Icons';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import SearchableSelect from '../../components/common/SearchableSelect';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

const INITIAL_FORM = {
  staff_id: '',
  staff_name: '',
  department_code: '',
  password: '',
};

const EXCEL_COLUMNS = [
  { key: 'staff_id', label: 'Staff ID' },
  { key: 'staff_name', label: 'Staff Name' },
  { key: 'department_code', label: 'Department Code' },
  { key: 'password', label: 'Password' },
];

export default function StaffManagementPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [ordering, setOrdering] = useState('staff_id');
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [viewItem, setViewItem] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const data = await listStaffDepartments();
      setDepartments(data?.departments || []);
    } catch {
      // Ignore secondary filter failure
    }
  }, []);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listStaff({
        page,
        ordering: ordering || undefined,
        search: search.trim() || undefined,
        department_code: deptFilter || undefined,
      });
      setRows(data?.results || []);
      setTotalCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load staff records.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, ordering, search, deptFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const validateInline = (draft, isEdit) => {
    const errs = {};
    if (!draft.staff_id.trim()) errs.staff_id = 'Staff ID is required.';
    if (!draft.staff_name.trim()) errs.staff_name = 'Staff Name is required.';
    if (!draft.department_code.trim()) errs.department_code = 'Department Code is required.';
    if (!isEdit && !draft.password.trim()) errs.password = 'Password is required.';
    return errs;
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormData(INITIAL_FORM);
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      staff_id: item.staff_id,
      staff_name: item.staff_name,
      department_code: item.department_code,
      password: '',
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const inlineErrs = validateInline(formData, Boolean(editingItem));
    if (Object.keys(inlineErrs).length > 0) {
      setFieldErrors(inlineErrs);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSaving(true);
    try {
      if (editingItem) {
        await updateStaff(editingItem.id, formData);
        const msg = `Staff '${formData.staff_id}' updated successfully.`;
        setBanner({ type: 'success', message: msg });
        toast.success(msg);
      } else {
        await createStaff(formData);
        const msg = `Staff '${formData.staff_id}' added successfully.`;
        setBanner({ type: 'success', message: msg });
        toast.success(msg);
      }
      setFormOpen(false);
      await Promise.all([loadStaff(), loadDepartments()]);
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Unable to save staff record.');
      if (Object.keys(mapped).length === 0) setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStaff(deleteTarget.id);
      const msg = `Removed staff '${deleteTarget.staff_id} - ${deleteTarget.staff_name}'.`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      await Promise.all([loadStaff(), loadDepartments()]);
    } catch (err) {
      const msg = extractApiError(err, 'Unable to delete staff record.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    setDeleting(true);
    try {
      const res = await bulkDeleteStaff(selectedIds);
      const msg = `Deleted ${res.deleted_count} staff record(s).`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await Promise.all([loadStaff(), loadDepartments()]);
    } catch (err) {
      const msg = extractApiError(err, 'Bulk delete failed.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setBulkDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'staff_id',
      label: 'Staff ID',
      sortable: true,
      render: (row) => <span className="font-semibold text-slate-900">{row.staff_id}</span>,
    },
    { key: 'staff_name', label: 'Staff Name', sortable: true },
    {
      key: 'department_code',
      label: 'Department',
      sortable: true,
      render: (row) => <StatusBadge label={row.department_code} tone="teal" />,
    },
    {
      key: 'has_login_account',
      label: 'Examiner Login',
      render: (row) => (
        <StatusBadge
          label={row.has_login_account ? 'Active' : 'Unlinked'}
          tone={row.has_login_account ? 'emerald' : 'slate'}
        />
      ),
    },
    {
      key: 'assigned_scripts_count',
      label: 'Assigned Scripts',
      sortable: true,
      sortKey: 'active_assignments_count',
      render: (row) => (
        <span className="font-semibold text-slate-700 tabular-nums">
          {row.assigned_scripts_count ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewItem(row)}
            title="View details"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
            View
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit record"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <PencilIcon className="h-3.5 w-3.5 text-slate-500" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete record"
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        subtitle="Manage examiner and staff master records individually or via validated Excel bulk upload."
        actions={
          <>
            <button
              type="button"
              onClick={downloadStaffTemplate}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium whitespace-nowrap text-slate-700 transition hover:bg-slate-50"
            >
              <DownloadIcon className="h-4 w-4 shrink-0 text-[#0F766E]" />
              Template
            </button>
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#0F766E] bg-teal-50/70 px-3.5 text-sm font-semibold whitespace-nowrap text-[#0F766E] transition hover:bg-teal-100"
            >
              <UploadCloudIcon className="h-4 w-4 shrink-0" />
              Bulk Upload Excel
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-slate-800"
            >
              <PlusIcon className="h-4 w-4 shrink-0" />
              Add Staff
            </button>
          </>
        }
      />

      {banner && (
        <AlertBanner
          type={banner.type}
          message={banner.message}
          onClose={() => setBanner(null)}
        />
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAE8] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by Staff ID, Name, or Department..."
            className="h-10 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
        <SearchableSelect
          className="w-full sm:w-56"
          placeholder="All Departments"
          searchPlaceholder="Filter department..."
          value={deptFilter}
          onChange={(val) => {
            setPage(1);
            setDeptFilter(val);
          }}
          options={departments.map((d) => ({ value: d, label: d }))}
        />
        {(search || deptFilter || ordering !== 'staff_id') && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearch('');
              setDeptFilter('');
              setOrdering('staff_id');
            }}
            className="h-10 shrink-0 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Reset
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        page={page}
        totalCount={totalCount}
        onPageChange={setPage}
        ordering={ordering}
        onSortChange={(next) => {
          setPage(1);
          setOrdering(next || 'staff_id');
        }}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        isRowSelectable={(r) => (r.assigned_scripts_count ?? 0) === 0}
        bulkActions={
          <button
            type="button"
            onClick={() => setBulkDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Delete Selected
          </button>
        }
        emptyTitle="No staff records yet"
        emptyDescription="Add individual staff members or upload an Excel file using the Staff Master template."
        emptyAction={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#182026] px-4 py-2 text-xs font-semibold text-white"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Add First Staff
          </button>
        }
      />

      {/* View Detail Modal */}
      <DetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? `${viewItem.staff_id} — ${viewItem.staff_name}` : 'Staff Details'}
        subtitle="Staff Master Record Overview"
        fields={
          viewItem
            ? [
                { label: 'Staff ID', value: viewItem.staff_id },
                { label: 'Staff Name', value: viewItem.staff_name },
                { label: 'Department Code', value: viewItem.department_code },
                {
                  label: 'Examiner Login Account',
                  value: viewItem.has_login_account ? 'Linked & Active' : 'Not Linked',
                },
                { label: 'Active Assigned Scripts', value: String(viewItem.assigned_scripts_count ?? 0) },
                {
                  label: 'Created At',
                  value: viewItem.created_at ? new Date(viewItem.created_at).toLocaleString() : '—',
                },
              ]
            : []
        }
      />

      {/* Add / Edit Staff Modal */}
      <Modal
        open={formOpen}
        onClose={saving ? undefined : () => setFormOpen(false)}
        title={editingItem ? `Edit Staff (${editingItem.staff_id})` : 'Add Staff Member'}
        subtitle="Creates or updates the Staff Master record and examiner login credentials."
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={saving}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="staff-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Staff'}
            </button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSave} className="space-y-4">
          {formError && <AlertBanner type="error" message={formError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Staff ID <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={formData.staff_id}
              onChange={(e) => {
                setFormData({ ...formData, staff_id: e.target.value });
                setFieldErrors((prev) => ({ ...prev, staff_id: '' }));
              }}
              placeholder="e.g. STF101"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.staff_id && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.staff_id}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Staff Name <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={formData.staff_name}
              onChange={(e) => {
                setFormData({ ...formData, staff_name: e.target.value });
                setFieldErrors((prev) => ({ ...prev, staff_name: '' }));
              }}
              placeholder="e.g. Dr. A. Kumar"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.staff_name && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.staff_name}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Department Code <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={formData.department_code}
              onChange={(e) => {
                setFormData({ ...formData, department_code: e.target.value.toUpperCase() });
                setFieldErrors((prev) => ({ ...prev, department_code: '' }));
              }}
              placeholder="e.g. CSE"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm uppercase outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.department_code && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.department_code}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Password{' '}
              {editingItem ? (
                '(Leave blank to keep existing)'
              ) : (
                <span className="text-rose-600">*</span>
              )}
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => {
                setFormData({ ...formData, password: e.target.value });
                setFieldErrors((prev) => ({ ...prev, password: '' }));
              }}
              placeholder={editingItem ? 'Enter new password to reset' : 'Enter initial password'}
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
            )}
          </div>
        </form>
      </Modal>

      <ExcelBulkModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Upload Staff (Excel)"
        subtitle="Preview and validate staff rows before importing into Staff Master."
        columns={EXCEL_COLUMNS}
        onDownloadTemplate={downloadStaffTemplate}
        onPreviewFile={previewStaffExcel}
        onImportFile={importStaffExcel}
        onImportSuccess={(res) => {
          setBanner({
            type: res.rejected_count > 0 ? 'warning' : 'success',
            message: `Staff bulk import finished: ${res.imported_count} imported, ${res.rejected_count} rejected.`,
          });
          loadStaff();
          loadDepartments();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        danger
        loading={deleting}
        title="Delete Staff Record"
        message={
          deleteTarget
            ? `Are you sure you want to delete '${deleteTarget.staff_id} - ${deleteTarget.staff_name}'?`
            : ''
        }
        confirmLabel="Delete Staff"
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        danger
        loading={deleting}
        title="Bulk Delete Staff Records"
        message={`Delete ${selectedIds.length} selected staff record(s)? This action cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.length} Record(s)`}
      />
    </div>
  );
}
