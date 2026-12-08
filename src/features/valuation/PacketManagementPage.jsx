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
  listQuestionTemplates,
  previewPacketExcel,
  updatePacket,
} from '../../api/valuation';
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

const PACKET_EXCEL_COLUMNS = [
  { key: 'packet_number', label: 'Packet Number' },
  { key: 'course_code', label: 'Course Code' },
  { key: 'department_code', label: 'Department' },
  { key: 'template_name', label: 'Template Name' },
  { key: 'number_of_answer_scripts', label: 'Scripts Count' },
  { key: 'examination_name', label: 'Examination' },
];

const EMPTY_PACKET_FORM = {
  packet_number: '',
  course: '',
  template: '',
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
  const [templates, setTemplates] = useState([]);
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
      const [crsAll, tplAll, exmAll] = await Promise.all([
        listCourses({ all: 'true' }),
        listQuestionTemplates({ all: 'true' }),
        listExaminations({ all: 'true' }),
      ]);
      setAllCourses(crsAll?.results || []);
      setTemplates(tplAll?.results || []);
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
    const activeTemplates = templates.filter((t) => t.is_active);
    const defaultTemplate = activeTemplates[0] || templates[0];
    setPacketForm({
      ...EMPTY_PACKET_FORM,
      course: allCourses[0]?.id ? String(allCourses[0].id) : '',
      template: defaultTemplate?.id ? String(defaultTemplate.id) : '',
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
      template: String(p.template),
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
    if (!packetForm.template) errs.template = 'Question Template is required.';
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
        template: Number(packetForm.template),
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

  const packetColumns = [
    {
      key: 'packet_number',
      label: 'Packet Number',
      sortable: true,
      render: (r) => <span className="font-semibold text-[#0F766E]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      sortable: true,
      sortKey: 'course__course_code',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.course_code}</p>
          <p className="text-xs text-slate-500">{r.course_title}</p>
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
      key: 'number_of_answer_scripts',
      label: 'Scripts / Students',
      sortable: true,
      render: (r) => (
        <span className="text-xs text-slate-700 tabular-nums">
          <strong>{r.uploaded_count}</strong> / {r.number_of_answer_scripts} uploaded •{' '}
          {r.registered_students_count} students
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (r) => (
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
                  { label: 'Question Template', value: r.template_name },
                  { label: 'Examination', value: r.examination_name || 'Not Linked' },
                  { label: 'Expected Scripts', value: String(r.number_of_answer_scripts) },
                  { label: 'Registered Students', value: String(r.registered_students_count ?? 0) },
                  {
                    label: 'Uploaded / Assigned',
                    value: `${r.uploaded_count} uploaded / ${r.assigned_count} assigned`,
                    fullWidth: true,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
            View
          </button>
          <button
            type="button"
            onClick={() => openEditPacket(r)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <PencilIcon className="h-3.5 w-3.5 text-slate-500" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setDeleteConfirm(r)}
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
        title="Packet Management"
        subtitle="Create, edit, view, and bulk-import answer script packets linked to courses and marking templates."
        actions={
          <>
            <button
              type="button"
              onClick={downloadPacketTemplate}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium whitespace-nowrap text-slate-700 transition hover:bg-slate-50"
            >
              <DownloadIcon className="h-4 w-4 shrink-0 text-[#0F766E]" />
              Template
            </button>
            <button
              type="button"
              onClick={() => setPacketBulkOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#0F766E] bg-teal-50/70 px-3.5 text-sm font-semibold whitespace-nowrap text-[#0F766E] transition hover:bg-teal-100"
            >
              <UploadCloudIcon className="h-4 w-4 shrink-0" />
              Bulk Upload Packets
            </button>
            <button
              type="button"
              onClick={openCreatePacket}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-slate-800"
            >
              <PlusIcon className="h-4 w-4 shrink-0" />
              Add Packet
            </button>
          </>
        }
      />

      {refsLoaded && (allCourses.length === 0 || templates.length === 0) && (
        <AlertBanner
          type="info"
          message={
            <>
              Ensure at least one Course (
              <Link to="/courses" className="font-semibold underline">
                Course Management
              </Link>
              ) and one Question Template (
              <Link to="/templates" className="font-semibold underline">
                Template Management
              </Link>
              ) exist before creating a Packet.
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
            value={packetSearch}
            onChange={(e) => {
              setPacketsPage(1);
              setPacketSearch(e.target.value);
            }}
            placeholder="Search by Packet Number or Course..."
            className="h-10 w-full rounded-xl border border-slate-300 pr-3.5 pl-10 text-sm outline-none focus:border-[#0F766E]"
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
            className="h-10 shrink-0 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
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
        emptyDescription="Create packets linking a Course, Question Template, and script count before adding students or uploading scripts."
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
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="packet-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingPacket ? 'Save Changes' : 'Create Packet'}
            </button>
          </>
        }
      >
        <form id="packet-form" onSubmit={handleSavePacket} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Packet Number <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={packetForm.packet_number}
              onChange={(e) => {
                setPacketForm({ ...packetForm, packet_number: e.target.value });
                setFieldErrors((prev) => ({ ...prev, packet_number: '' }));
              }}
              placeholder="e.g. PKT-CS301-01"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
            />
            {fieldErrors.packet_number && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.packet_number}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Course <span className="text-rose-600">*</span>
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
            {fieldErrors.course && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.course}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Question Template <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Question Template..."
              searchPlaceholder="Search template..."
              value={packetForm.template}
              onChange={(val) => {
                setPacketForm({ ...packetForm, template: val });
                setFieldErrors((prev) => ({ ...prev, template: '' }));
              }}
              options={templates.map((t) => ({
                value: String(t.id),
                label: t.template_name,
                badge: `${t.total_marks} Marks`,
              }))}
            />
            {fieldErrors.template && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.template}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Number of Answer Scripts <span className="text-rose-600">*</span>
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
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.number_of_answer_scripts && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.number_of_answer_scripts}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Examination (Optional)
              </label>
              <select
                value={packetForm.examination}
                onChange={(e) => setPacketForm({ ...packetForm, examination: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-[#0F766E]"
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
        subtitle="Import Packet Master records referencing existing Courses and Question Templates."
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
