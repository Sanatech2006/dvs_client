import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  bulkDeleteStudents,
  createStudent,
  deleteStudent,
  downloadStudentTemplate,
  importStudentExcel,
  listCourses,
  listStudents,
  previewStudentExcel,
  updateStudent,
} from '../../api/academics';
import { extractApiError, extractFieldErrors } from '../../api/client';
import { listPackets } from '../../api/valuation';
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
  register_number: '',
  packet_number: '',
  course_code: '',
};

const EXCEL_COLUMNS = [
  { key: 'register_number', label: 'Register Number' },
  { key: 'course_code', label: 'Course Code' },
  { key: 'packet_number', label: 'Packet Number' },
];

export default function StudentManagementPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [ordering, setOrdering] = useState('');
  const [packets, setPackets] = useState([]);
  const [courses, setCourses] = useState([]);

  const [search, setSearch] = useState('');
  const [packetFilter, setPacketFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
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

  const loadReferenceData = useCallback(async () => {
    try {
      const [pktRes, crsRes] = await Promise.all([
        listPackets({ all: 'true' }),
        listCourses({ all: 'true' }),
      ]);
      setPackets(pktRes?.results || []);
      setCourses(crsRes?.results || []);
    } catch {
      // Ignore secondary fetch errors
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listStudents({
        page,
        ordering: ordering || undefined,
        search: search.trim() || undefined,
        packet_number: packetFilter || undefined,
        course_code: courseFilter || undefined,
      });
      setRows(data?.results || []);
      setTotalCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load student records.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, ordering, search, packetFilter, courseFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadReferenceData();
  }, [loadReferenceData]);

  const validateInline = (draft) => {
    const errs = {};
    if (!draft.register_number.trim()) errs.register_number = 'Register Number is required.';
    if (!draft.packet_number.trim()) errs.packet_number = 'Packet Number is required.';
    if (!draft.course_code.trim()) errs.course_code = 'Course Code is required.';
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
      register_number: item.register_number,
      packet_number: item.packet_number,
      course_code: item.course_code,
    });
    setFieldErrors({});
    setFormError('');
    setFormOpen(true);
  };

  const handlePacketSelectInForm = (pktNum) => {
    const found = packets.find((p) => p.packet_number === pktNum);
    setFormData((prev) => ({
      ...prev,
      packet_number: pktNum,
      course_code: found ? found.course_code : prev.course_code,
    }));
    setFieldErrors((prev) => ({ ...prev, packet_number: '', course_code: '' }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const inlineErrs = validateInline(formData);
    if (Object.keys(inlineErrs).length > 0) {
      setFieldErrors(inlineErrs);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSaving(true);
    try {
      if (editingItem) {
        await updateStudent(editingItem.id, formData);
        const msg = `Student '${formData.register_number}' updated successfully.`;
        setBanner({ type: 'success', message: msg });
        toast.success(msg);
      } else {
        await createStudent(formData);
        const msg = `Student '${formData.register_number}' registered in Packet '${formData.packet_number}'.`;
        setBanner({ type: 'success', message: msg });
        toast.success(msg);
      }
      setFormOpen(false);
      await Promise.all([loadStudents(), loadReferenceData()]);
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Unable to save student record.');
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
      await deleteStudent(deleteTarget.id);
      const msg = `Deleted student '${deleteTarget.register_number}' (${deleteTarget.packet_number}).`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      await Promise.all([loadStudents(), loadReferenceData()]);
    } catch (err) {
      const msg = extractApiError(err, 'Unable to delete student record.');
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
      const res = await bulkDeleteStudents(selectedIds);
      const msg = `Deleted ${res.deleted_count} student record(s).`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await Promise.all([loadStudents(), loadReferenceData()]);
    } catch (err) {
      const msg = extractApiError(err, 'Bulk delete failed.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setBulkDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const uniqueCourseCodes = Array.from(new Set(courses.map((c) => c.course_code))).sort();

  const columns = [
    {
      key: 'register_number',
      label: 'Register Number',
      sortable: true,
      render: (row) => <span className="font-semibold text-slate-900">{row.register_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      sortable: true,
      render: (row) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{row.course_code}</p>
          <p className="truncate text-xs text-slate-500">{row.course_title || '—'}</p>
        </div>
      ),
    },
    {
      key: 'packet_number',
      label: 'Packet Number',
      sortable: true,
      sortKey: 'packet__packet_number',
      render: (row) => <span className="font-semibold text-[#0F766E]">{row.packet_number}</span>,
    },
    {
      key: 'department_code',
      label: 'Dept',
      sortable: true,
      sortKey: 'packet__course__department_code',
      render: (row) => <StatusBadge label={row.department_code || '—'} tone="teal" />,
    },
    {
      key: 'has_uploaded_script',
      label: 'Answer Script',
      render: (row) => (
        <StatusBadge
          label={row.has_uploaded_script ? 'Uploaded' : 'Pending'}
          tone={row.has_uploaded_script ? 'emerald' : 'amber'}
        />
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
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
            View
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <PencilIcon className="h-3.5 w-3.5 text-slate-500" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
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
        title="Student Management"
        subtitle="Register students against courses and packets individually or through validated Excel bulk upload."
        actions={
          <>
            <button
              type="button"
              onClick={downloadStudentTemplate}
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
              Add Student
            </button>
          </>
        }
      />

      {packets.length === 0 && (
        <AlertBanner
          type="warning"
          title="Packets Required Before Adding Students"
          message={
            <>
              Students must belong to an existing Packet Number. Create courses, question templates,
              and packets first under{' '}
              <Link to="/courses?tab=packets" className="font-semibold underline">
                Course Management → Packets
              </Link>
              .
            </>
          }
        />
      )}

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
            placeholder="Search by Register Number, Course Code, or Packet..."
            className="h-10 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
        <SearchableSelect
          className="w-full sm:w-48"
          placeholder="All Courses"
          searchPlaceholder="Filter course..."
          value={courseFilter}
          onChange={(val) => {
            setPage(1);
            setCourseFilter(val);
          }}
          options={uniqueCourseCodes.map((code) => ({ value: code, label: code }))}
        />
        <SearchableSelect
          className="w-full sm:w-56"
          placeholder="All Packets"
          searchPlaceholder="Filter packet..."
          value={packetFilter}
          onChange={(val) => {
            setPage(1);
            setPacketFilter(val);
          }}
          options={packets.map((p) => ({
            value: p.packet_number,
            label: p.packet_number,
            sublabel: `${p.course_code} • ${p.department_code}`,
          }))}
        />
        {(search || courseFilter || packetFilter || ordering) && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearch('');
              setCourseFilter('');
              setPacketFilter('');
              setOrdering('');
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
          setOrdering(next);
        }}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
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
        emptyTitle="No student records yet"
        emptyDescription="Add students individually or upload the Student Master Excel template."
        emptyAction={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#182026] px-4 py-2 text-xs font-semibold text-white"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Add First Student
          </button>
        }
      />

      {/* View Detail Modal */}
      <DetailModal
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={viewItem ? viewItem.register_number : 'Student Details'}
        subtitle="Student Master Record Overview"
        fields={
          viewItem
            ? [
                { label: 'Register Number', value: viewItem.register_number },
                { label: 'Packet Number', value: viewItem.packet_number },
                { label: 'Course Code', value: viewItem.course_code },
                { label: 'Department Code', value: viewItem.department_code },
                { label: 'Course Title', value: viewItem.course_title, fullWidth: true },
                {
                  label: 'Answer Script Upload',
                  value: viewItem.has_uploaded_script ? 'Uploaded' : 'Pending Upload',
                },
                {
                  label: 'Registered On',
                  value: viewItem.created_at ? new Date(viewItem.created_at).toLocaleString() : '—',
                },
              ]
            : []
        }
      />

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={saving ? undefined : () => setFormOpen(false)}
        title={editingItem ? `Edit Student (${editingItem.register_number})` : 'Add Student Record'}
        subtitle="Validates Register Number uniqueness, Course Code, and Packet capacity."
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
              form="student-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Student'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} className="space-y-4">
          {formError && <AlertBanner type="error" message={formError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Register Number <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={formData.register_number}
              onChange={(e) => {
                setFormData({ ...formData, register_number: e.target.value });
                setFieldErrors((prev) => ({ ...prev, register_number: '' }));
              }}
              placeholder="e.g. 24CS001"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.register_number && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.register_number}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Packet Number <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Packet Number..."
              searchPlaceholder="Search packet number..."
              value={formData.packet_number}
              onChange={handlePacketSelectInForm}
              options={packets.map((p) => ({
                value: p.packet_number,
                label: `${p.packet_number} — ${p.course_code}`,
                sublabel: `${p.course_title} (${p.registered_students_count}/${p.number_of_answer_scripts} students)`,
                badge: p.department_code,
              }))}
            />
            {fieldErrors.packet_number && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.packet_number}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Course Code <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={formData.course_code}
              onChange={(e) => {
                setFormData({ ...formData, course_code: e.target.value.toUpperCase() });
                setFieldErrors((prev) => ({ ...prev, course_code: '' }));
              }}
              placeholder="Auto-filled from Packet (e.g. CS301)"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm uppercase outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.course_code && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.course_code}</p>
            )}
          </div>
        </form>
      </Modal>

      <ExcelBulkModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Upload Students (Excel)"
        subtitle="Validates foreign keys (Course Code & Packet Number), duplicates, and packet capacity."
        columns={EXCEL_COLUMNS}
        onDownloadTemplate={downloadStudentTemplate}
        onPreviewFile={previewStudentExcel}
        onImportFile={importStudentExcel}
        onImportSuccess={(res) => {
          setBanner({
            type: res.rejected_count > 0 ? 'warning' : 'success',
            message: `Student bulk import finished: ${res.imported_count} imported, ${res.rejected_count} rejected.`,
          });
          loadStudents();
          loadReferenceData();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        danger
        loading={deleting}
        title="Delete Student Record"
        message={
          deleteTarget
            ? `Are you sure you want to delete student '${deleteTarget.register_number}' from Packet '${deleteTarget.packet_number}'?`
            : ''
        }
        confirmLabel="Delete Student"
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        danger
        loading={deleting}
        title="Bulk Delete Student Records"
        message={`Delete ${selectedIds.length} selected student record(s)? Students with assigned or submitted scripts cannot be deleted.`}
        confirmLabel={`Delete ${selectedIds.length} Record(s)`}
      />
    </div>
  );
}
