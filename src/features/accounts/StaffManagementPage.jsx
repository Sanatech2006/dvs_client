import { useCallback, useEffect, useState } from 'react';
import { extractApiError, extractFieldErrors } from '../../api/client';
import {
  activateStaff,
  bulkDeleteStaff,
  createStaff,
  deactivateStaff,
  deleteStaff,
  downloadStaffTemplate,
  importStaffExcel,
  listStaff,
  listStaffDepartments,
  previewStaffExcel,
  updateStaff,
} from '../../api/staff';
import ActionIconButton from '../../components/common/ActionIconButton';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import DetailModal from '../../components/common/DetailModal';
import ExcelBulkModal from '../../components/common/ExcelBulkModal';
import {
  BanIcon,
  CheckCircleIcon,
  DownloadIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UploadCloudIcon,
  UsersIcon,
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
  const [statusAction, setStatusAction] = useState(null); // { row, action: 'activate' | 'deactivate' }
  const [statusUpdating, setStatusUpdating] = useState(false);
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

  const handleStatusToggle = async () => {
    if (!statusAction?.row) return;
    const { row, action } = statusAction;
    const isActivate = action === 'activate';
    setStatusUpdating(true);
    try {
      const res = isActivate ? await activateStaff(row.id) : await deactivateStaff(row.id);
      const updatedStaff = res?.staff;
      if (updatedStaff) {
        setRows((prev) => prev.map((item) => (item.id === updatedStaff.id ? updatedStaff : item)));
        setViewItem((prev) => (prev?.id === updatedStaff.id ? updatedStaff : prev));
      }
      const msg =
        res?.detail ||
        `Staff '${row.staff_id} - ${row.staff_name}' has been ${isActivate ? 'activated' : 'deactivated'}.`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setStatusAction(null);
      await loadStaff();
    } catch (err) {
      const msg = extractApiError(
        err,
        `Unable to ${isActivate ? 'activate' : 'deactivate'} staff account.`
      );
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setStatusAction(null);
    } finally {
      setStatusUpdating(false);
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
      render: (row) => <span className="font-semibold text-[#12131A]">{row.staff_id}</span>,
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
      label: 'Account Status',
      sortable: true,
      sortKey: 'is_active',
      render: (row) => (
        <StatusBadge
          label={!row.is_active ? 'Deactivated' : row.has_login_account ? 'Active' : 'Unlinked'}
          tone={!row.is_active ? 'red' : row.has_login_account ? 'emerald' : 'slate'}
        />
      ),
    },
    {
      key: 'assigned_scripts_count',
      label: 'Assigned Scripts',
      sortable: true,
      sortKey: 'active_assignments_count',
      render: (row) => (
        <span className="font-semibold text-[#12131A] tabular-nums">
          {row.assigned_scripts_count ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (row) => (
        <div className="inline-flex items-center justify-center gap-1">
          <ActionIconButton
            icon={EyeIcon}
            label="View details"
            variant="view"
            onClick={() => setViewItem(row)}
          />
          <ActionIconButton
            icon={PencilIcon}
            label="Edit staff"
            variant="edit"
            onClick={() => openEditModal(row)}
          />
          <ActionIconButton
            icon={row.is_active ? BanIcon : CheckCircleIcon}
            label={row.is_active ? 'Deactivate staff account' : 'Activate staff account'}
            variant={row.is_active ? 'warning' : 'success'}
            onClick={() =>
              setStatusAction({
                row,
                action: row.is_active ? 'deactivate' : 'activate',
              })
            }
          />
          <ActionIconButton
            icon={TrashIcon}
            label="Delete staff"
            variant="delete"
            onClick={() => setDeleteTarget(row)}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UsersIcon}
        title="Staff Management"
        subtitle="Manage examiner and staff master records individually or via validated Excel bulk upload."
        actions={
          <>
            <button
              type="button"
              onClick={downloadStaffTemplate}
              className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap"
            >
              <DownloadIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
              Template
            </button>
            <button
              type="button"
              onClick={() => setBulkOpen(true)}
              className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
            >
              <UploadCloudIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
              Bulk Upload Excel
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="dvs-btn-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap"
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
      <div className="dvs-card flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A8194]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by Staff ID, Name, or Department..."
            className="dvs-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm"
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
            className="dvs-btn-secondary h-10 shrink-0 rounded-full px-4 text-sm font-medium"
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
            className="dvs-btn-delete inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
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
            className="dvs-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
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
                  label: 'Account Status',
                  value: !viewItem.is_active
                    ? 'Deactivated'
                    : viewItem.has_login_account
                    ? 'Linked & Active'
                    : 'Not Linked',
                },
                {
                  label: 'Deactivated At',
                  value: viewItem.deactivated_at
                    ? new Date(viewItem.deactivated_at).toLocaleString()
                    : '—',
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
              className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="staff-form"
              disabled={saving}
              className="dvs-btn-primary rounded-full px-5 py-2 text-sm font-semibold"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Staff'}
            </button>
          </>
        }
      >
        <form id="staff-form" onSubmit={handleSave} className="space-y-4">
          {formError && <AlertBanner type="error" message={formError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Staff ID <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              value={formData.staff_id}
              onChange={(e) => {
                setFormData({ ...formData, staff_id: e.target.value });
                setFieldErrors((prev) => ({ ...prev, staff_id: '' }));
              }}
              placeholder="e.g. STF101"
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
            />
            {fieldErrors.staff_id && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.staff_id}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Staff Name <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              value={formData.staff_name}
              onChange={(e) => {
                setFormData({ ...formData, staff_name: e.target.value });
                setFieldErrors((prev) => ({ ...prev, staff_name: '' }));
              }}
              placeholder="e.g. Dr. A. Kumar"
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
            />
            {fieldErrors.staff_name && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.staff_name}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Department Code <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              value={formData.department_code}
              onChange={(e) => {
                setFormData({ ...formData, department_code: e.target.value.toUpperCase() });
                setFieldErrors((prev) => ({ ...prev, department_code: '' }));
              }}
              placeholder="e.g. CSE"
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm uppercase"
            />
            {fieldErrors.department_code && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.department_code}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Password{' '}
              {editingItem ? (
                '(Leave blank to keep existing)'
              ) : (
                <span className="text-[#E11D48]">*</span>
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
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.password}</p>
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
        open={Boolean(statusAction)}
        onClose={() => setStatusAction(null)}
        onConfirm={handleStatusToggle}
        warning={statusAction?.action === 'deactivate'}
        success={statusAction?.action === 'activate'}
        loading={statusUpdating}
        title={
          statusAction?.action === 'activate'
            ? 'Activate Staff Account'
            : 'Deactivate Staff Account'
        }
        message={
          statusAction?.row
            ? statusAction.action === 'activate'
              ? `Are you sure you want to activate '${statusAction.row.staff_id} - ${statusAction.row.staff_name}'? Their system access will be restored using their existing credentials, with all previous allocations and valuation history preserved.`
              : `Are you sure you want to deactivate '${statusAction.row.staff_id} - ${statusAction.row.staff_name}'? They will immediately lose system access and cannot log in, while their existing script allocations and valuation history remain preserved.`
            : ''
        }
        confirmLabel={
          statusAction?.action === 'activate' ? 'Activate Staff' : 'Deactivate Staff'
        }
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
