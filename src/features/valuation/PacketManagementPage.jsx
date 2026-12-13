import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listCourses, listExaminations } from '../../api/academics';
import { extractApiError, extractFieldErrors } from '../../api/client';
import {
  createPacket,
  deletePacket,
  downloadPacketTemplate,
  importPacketExcel,
  listPackets,
  previewPacketExcel,
  updatePacket,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import DetailModal from '../../components/common/DetailModal';
import ExcelBulkModal from '../../components/common/ExcelBulkModal';
import {
  ArchiveBoxIcon,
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

const PACKET_EXCEL_COLUMNS = [
  { key: 'packet_number', label: 'Packet Number' },
  { key: 'course_code', label: 'Course Code' },
  { key: 'department_code', label: 'Department' },
  { key: 'number_of_answer_scripts', label: 'Scripts Count' },
  { key: 'examination_name', label: 'Examination' },
];

const EMPTY_PACKET_FORM = {
  packet_number: '',
  course: '',
  examination: '',
  number_of_answer_scripts: '25',
};

export default function PacketManagementPage() {
  const toast = useToast();

  const [packets, setPackets] = useState([]);
  const [packetsCount, setPacketsCount] = useState(0);
  const [packetsPage, setPacketsPage] = useState(1);
  const [packetsOrdering, setPacketsOrdering] = useState('');
  const [packetsLoading, setPacketsLoading] = useState(true);
  const [packetSearch, setPacketSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const [allCourses, setAllCourses] = useState([]);
  const [exams, setExams] = useState([]);
  const [refsLoaded, setRefsLoaded] = useState(false);

  const [banner, setBanner] = useState(null);
  const [viewRecord, setViewRecord] = useState(null);
  const [packetFormOpen, setPacketFormOpen] = useState(false);
  const [editingPacket, setEditingPacket] = useState(null);
  const [packetForm, setPacketForm] = useState(EMPTY_PACKET_FORM);
  const [packetBulkOpen, setPacketBulkOpen] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReferences = useCallback(async () => {
    try {
      const [crsAll, exmAll] = await Promise.all([
        listCourses({ all: 'true' }),
        listExaminations({ all: 'true' }),
      ]);
      setAllCourses(crsAll?.results || []);
      setExams(exmAll?.results || []);
    } catch {
      // Ignore secondary reference refresh error
    } finally {
      setRefsLoaded(true);
    }
  }, []);

  const loadPackets = useCallback(async () => {
    setPacketsLoading(true);
    try {
      const data = await listPackets({
        page: packetsPage,
        ordering: packetsOrdering || undefined,
        search: packetSearch.trim() || undefined,
        department_code: deptFilter || undefined,
      });
      setPackets(data?.results || []);
      setPacketsCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load packets.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setPacketsLoading(false);
    }
  }, [packetsPage, packetsOrdering, packetSearch, deptFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadReferences();
  }, [loadReferences]);

  useEffect(() => {
    loadPackets();
  }, [loadPackets]);

  const openCreatePacket = () => {
    setEditingPacket(null);
    setPacketForm({
      ...EMPTY_PACKET_FORM,
      course: allCourses[0]?.id ? String(allCourses[0].id) : '',
    });
    setFieldErrors({});
    setModalError('');
    setPacketFormOpen(true);
  };

  const openEditPacket = (p) => {
    setEditingPacket(p);
    setPacketForm({
      packet_number: p.packet_number,
      course: String(p.course),
      examination: p.examination ? String(p.examination) : '',
      number_of_answer_scripts: String(p.number_of_answer_scripts),
    });
    setFieldErrors({});
    setModalError('');
    setPacketFormOpen(true);
  };

  const handleSavePacket = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!packetForm.packet_number.trim()) errs.packet_number = 'Packet Number is required.';
    if (!packetForm.course) errs.course = 'Course is required.';
    const countText = String(packetForm.number_of_answer_scripts ?? '').trim();
    if (!/^\d+$/.test(countText) || parseInt(countText, 10) < 1) {
      errs.number_of_answer_scripts = 'Number of answer scripts must be a whole integer (>= 1).';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setModalError('');
    setSaving(true);
    try {
      const payload = {
        packet_number: packetForm.packet_number.trim(),
        course: Number(packetForm.course),
        examination: packetForm.examination ? Number(packetForm.examination) : null,
        number_of_answer_scripts: parseInt(countText, 10),
      };
      if (editingPacket) {
        await updatePacket(editingPacket.id, payload);
        toast.success(`Packet '${payload.packet_number}' updated.`);
        setBanner({ type: 'success', message: `Packet '${payload.packet_number}' updated.` });
      } else {
        await createPacket(payload);
        toast.success(`Packet '${payload.packet_number}' created.`);
        setBanner({ type: 'success', message: `Packet '${payload.packet_number}' created.` });
      }
      setPacketFormOpen(false);
      await loadPackets();
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Failed to save packet.');
      if (Object.keys(mapped).length === 0) setModalError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await deletePacket(deleteConfirm.id);
      const msg = `Packet '${deleteConfirm.packet_number}' deleted successfully.`;
      toast.success(msg);
      setBanner({ type: 'success', message: msg });
      await loadPackets();
    } catch (err) {
      const msg = extractApiError(err, 'Delete operation failed.');
      toast.error(msg);
      setBanner({ type: 'error', message: msg });
    } finally {
      setDeleting(false);
      setDeleteConfirm(null);
    }
  };

  const uniqueDepts = Array.from(new Set(allCourses.map((c) => c.department_code))).sort();
  const selectedCourseForPacket = allCourses.find(
    (c) => String(c.id) === String(packetForm.course)
  );

  const packetColumns = [
    {
      key: 'packet_number',
      label: 'Packet Number',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#3E38F5]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      sortable: true,
      sortKey: 'course__course_code',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#12131A]">{r.course_code}</p>
          <p className="text-xs text-[#646A7B]">{r.course_title}</p>
        </div>
      ),
    },
    {
      key: 'department_code',
      label: 'Department',
      sortable: true,
      sortKey: 'course__department_code',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    { key: 'template_name', label: 'Question Template' },
    {
      key: 'uploaded_count',
      label: 'Uploaded',
      sortable: true,
      sortKey: 'annotated_uploaded_count',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-semibold text-[#12131A] tabular-nums whitespace-nowrap',
      render: (r) => Number(r.uploaded_count ?? 0),
    },
    {
      key: 'remaining_count',
      label: 'Pending',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-medium text-[#12131A] tabular-nums whitespace-nowrap',
      render: (r) => {
        const uploaded = Number(r.uploaded_count ?? 0);
        return Number(
          r.remaining_count ?? Math.max(0, (r.number_of_answer_scripts ?? 0) - uploaded)
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (r) => {
        const uploaded = Number(r.uploaded_count ?? 0);
        const pending = Number(
          r.remaining_count ?? Math.max(0, (r.number_of_answer_scripts ?? 0) - uploaded)
        );
        return (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setViewRecord({
                  title: r.packet_number,
                  subtitle: 'Packet Master Overview',
                  fields: [
                    { label: 'Packet Number', value: r.packet_number },
                    { label: 'Department', value: r.department_code },
                    { label: 'Course', value: `${r.course_code} — ${r.course_title}`, fullWidth: true },
                    { label: 'Question Template', value: r.template_name || 'Not Configured' },
                    { label: 'Examination', value: r.examination_name || 'Not Linked' },
                    { label: 'Total Scripts', value: String(r.number_of_answer_scripts ?? 0) },
                    { label: 'Registered Students', value: String(r.registered_students_count ?? 0) },
                    { label: 'Uploaded', value: String(uploaded) },
                    { label: 'Pending', value: String(pending) },
                    { label: 'Assigned', value: String(r.assigned_count ?? 0) },
                    { label: 'Unassigned', value: String(r.unassigned_count ?? 0) },
                  ],
                })
              }
              className="dvs-btn-secondary inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
            >
              <EyeIcon className="h-3.5 w-3.5 text-[#3E38F5]" />
              View
            </button>
            <button
              type="button"
              onClick={() => openEditPacket(r)}
              className="dvs-btn-edit inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
            >
              <PencilIcon className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setDeleteConfirm(r)}
              className="dvs-btn-delete inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ArchiveBoxIcon}
        title="Packet Management"
        subtitle="Create, edit, view, and bulk-import answer script packets linked to courses."
        actions={
          <>
            <button
              type="button"
              onClick={downloadPacketTemplate}
              className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap"
            >
              <DownloadIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
              Template
            </button>
            <button
              type="button"
              onClick={() => setPacketBulkOpen(true)}
              className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
            >
              <UploadCloudIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
              Bulk Upload Packets
            </button>
            <button
              type="button"
              onClick={openCreatePacket}
              className="dvs-btn-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap"
            >
              <PlusIcon className="h-4 w-4 shrink-0" />
              Add Packet
            </button>
          </>
        }
      />

      {refsLoaded && allCourses.length === 0 && (
        <AlertBanner
          type="info"
          message={
            <>
              Ensure at least one Course (
              <Link to="/courses" className="font-semibold text-[#3E38F5] underline hover:text-[#312CD6]">
                Course Management
              </Link>
              ) exists before creating a Packet.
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
      <div className="dvs-card flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A8194]" />
          <input
            type="text"
            value={packetSearch}
            onChange={(e) => {
              setPacketsPage(1);
              setPacketSearch(e.target.value);
            }}
            placeholder="Search by Packet Number or Course..."
            className="dvs-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm"
          />
        </div>
        <SearchableSelect
          className="w-full sm:w-56"
          placeholder="All Departments"
          searchPlaceholder="Filter department..."
          value={deptFilter}
          onChange={(val) => {
            setPacketsPage(1);
            setDeptFilter(val);
          }}
          options={uniqueDepts.map((d) => ({ value: d, label: d }))}
        />
        {(packetSearch || deptFilter || packetsOrdering) && (
          <button
            type="button"
            onClick={() => {
              setPacketsPage(1);
              setPacketSearch('');
              setDeptFilter('');
              setPacketsOrdering('');
            }}
            className="dvs-btn-secondary h-10 shrink-0 rounded-full px-4 text-sm font-medium"
          >
            Reset
          </button>
        )}
      </div>

      <DataTable
        columns={packetColumns}
        rows={packets}
        loading={packetsLoading}
        page={packetsPage}
        totalCount={packetsCount}
        onPageChange={setPacketsPage}
        ordering={packetsOrdering}
        onSortChange={(next) => {
          setPacketsPage(1);
          setPacketsOrdering(next);
        }}
        emptyTitle="No packets configured"
        emptyDescription="Create packets linking a Course and script count before adding students or uploading scripts."
      />

      <DetailModal
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title={viewRecord?.title || 'Packet Details'}
        subtitle={viewRecord?.subtitle}
        fields={viewRecord?.fields || []}
      />

      {/* Packet Add/Edit Modal */}
      <Modal
        open={packetFormOpen}
        onClose={saving ? undefined : () => setPacketFormOpen(false)}
        title={editingPacket ? `Edit Packet (${editingPacket.packet_number})` : 'Create Packet'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setPacketFormOpen(false)}
              className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="packet-form"
              disabled={saving}
              className="dvs-btn-primary rounded-full px-5 py-2 text-sm font-semibold"
            >
              {saving ? 'Saving...' : editingPacket ? 'Save Changes' : 'Create Packet'}
            </button>
          </>
        }
      >
        <form id="packet-form" onSubmit={handleSavePacket} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Packet Number <span className="text-[#E11D48]">*</span>
            </label>
            <input
              type="text"
              value={packetForm.packet_number}
              onChange={(e) => {
                setPacketForm({ ...packetForm, packet_number: e.target.value });
                setFieldErrors((prev) => ({ ...prev, packet_number: '' }));
              }}
              placeholder="e.g. PKT-CS301-01"
              className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
            />
            {fieldErrors.packet_number && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.packet_number}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#333747]">
              Course <span className="text-[#E11D48]">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Course..."
              searchPlaceholder="Search course code or title..."
              value={packetForm.course}
              onChange={(val) => {
                setPacketForm({ ...packetForm, course: val });
                setFieldErrors((prev) => ({ ...prev, course: '' }));
              }}
              options={allCourses.map((c) => {
                const metaParts = [];
                if (c.template_name) metaParts.push(c.template_name);
                if (c.year != null) metaParts.push(`Year ${c.year}`);
                if (c.semester != null) metaParts.push(`Sem ${c.semester}`);
                return {
                  value: String(c.id),
                  label: `${c.course_code} — ${c.course_title}`,
                  sublabel: metaParts.length > 0 ? metaParts.join(' • ') : undefined,
                  badge: c.department_code,
                };
              })}
            />
            {selectedCourseForPacket && (
              <p className="mt-1.5 text-xs text-[#646A7B]">
                QP Template (from Course Master):{' '}
                <span className="font-semibold text-[#12131A]">
                  {selectedCourseForPacket.template_name || 'Not configured'}
                </span>
              </p>
            )}
            {fieldErrors.course && (
              <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.course}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Number of Answer Scripts <span className="text-[#E11D48]">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={packetForm.number_of_answer_scripts}
                onChange={(e) => {
                  setPacketForm({ ...packetForm, number_of_answer_scripts: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, number_of_answer_scripts: '' }));
                }}
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
              />
              {fieldErrors.number_of_answer_scripts && (
                <p className="mt-1 text-xs text-[#E11D48]">{fieldErrors.number_of_answer_scripts}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#333747]">
                Examination (Optional)
              </label>
              <select
                value={packetForm.examination}
                onChange={(e) => setPacketForm({ ...packetForm, examination: e.target.value })}
                className="dvs-input h-10 w-full rounded-xl px-3 text-sm"
              >
                <option value="">None</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.examination_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>

      <ExcelBulkModal
        open={packetBulkOpen}
        onClose={() => setPacketBulkOpen(false)}
        title="Bulk Upload Packets (Excel)"
        subtitle="Import Packet Master records referencing existing Courses."
        columns={PACKET_EXCEL_COLUMNS}
        onDownloadTemplate={downloadPacketTemplate}
        onPreviewFile={previewPacketExcel}
        onImportFile={importPacketExcel}
        onImportSuccess={(res) => {
          setBanner({
            type: res.rejected_count > 0 ? 'warning' : 'success',
            message: `Packet bulk import finished: ${res.imported_count} imported, ${res.rejected_count} rejected.`,
          });
          loadPackets();
        }}
      />

      <ConfirmModal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        danger
        loading={deleting}
        title="Delete Packet"
        message={
          deleteConfirm
            ? `Are you sure you want to delete Packet '${deleteConfirm.packet_number}'?`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
