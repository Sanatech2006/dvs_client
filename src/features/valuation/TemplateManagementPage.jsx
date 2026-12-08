import { useCallback, useEffect, useState } from 'react';
import { extractApiError, extractFieldErrors } from '../../api/client';
import {
  createQuestionTemplate,
  deleteQuestionTemplate,
  listQuestionTemplates,
  updateQuestionTemplate,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import DetailModal from '../../components/common/DetailModal';
import {
  EyeIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../../components/common/Icons';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

const EMPTY_TEMPLATE_FORM = {
  template_name: '',
  description: '',
  total_marks: '75',
  is_active: true,
  details: [
    { question_number: 'Q1', category: 'LOT', marks_per_question: '15', is_compulsory: true },
    { question_number: 'Q2', category: 'MOT', marks_per_question: '30', is_compulsory: true },
    { question_number: 'Q3', category: 'HOT', marks_per_question: '30', is_compulsory: true },
  ],
};

function preventDecimalKeyDown(e) {
  if (['.', ',', 'e', 'E', '-', '+'].includes(e.key)) {
    e.preventDefault();
  }
}

function formatWholeMark(value) {
  if (value === null || value === undefined || value === '') return '';
  const num = Number(value);
  return Number.isFinite(num) ? String(Math.round(num)) : String(value);
}

export default function TemplateManagementPage() {
  const toast = useToast();

  const [templates, setTemplates] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [ordering, setOrdering] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [banner, setBanner] = useState(null);
  const [viewRecord, setViewRecord] = useState(null);
  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [templateForm, setTemplateForm] = useState(EMPTY_TEMPLATE_FORM);

  const [fieldErrors, setFieldErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listQuestionTemplates({
        page,
        ordering: ordering || undefined,
        search: search.trim() || undefined,
        is_active: statusFilter || undefined,
      });
      setTemplates(data?.results || []);
      setTotalCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load question templates.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, ordering, search, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      ...EMPTY_TEMPLATE_FORM,
      details: EMPTY_TEMPLATE_FORM.details.map((d) => ({ ...d })),
    });
    setFieldErrors({});
    setModalError('');
    setTemplateFormOpen(true);
  };

  const openEditTemplate = (t) => {
    setEditingTemplate(t);
    setTemplateForm({
      template_name: t.template_name,
      description: t.description || '',
      total_marks: formatWholeMark(t.total_marks),
      is_active: t.is_active,
      details: (t.details || []).map((d) => ({
        question_number: d.question_number,
        category: d.category,
        marks_per_question: formatWholeMark(d.marks_per_question),
        is_compulsory: d.is_compulsory,
      })),
    });
    setFieldErrors({});
    setModalError('');
    setTemplateFormOpen(true);
  };

  const addQuestionRow = () => {
    setTemplateForm((prev) => ({
      ...prev,
      details: [
        ...prev.details,
        {
          question_number: `Q${prev.details.length + 1}`,
          category: 'LOT',
          marks_per_question: '10',
          is_compulsory: true,
        },
      ],
    }));
  };

  const updateQuestionRow = (idx, key, val) => {
    setTemplateForm((prev) => {
      const next = [...prev.details];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, details: next };
    });
  };

  const removeQuestionRow = (idx) => {
    setTemplateForm((prev) => ({
      ...prev,
      details: prev.details.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    const errs = {};

    const name = templateForm.template_name.trim();
    if (!name) {
      errs.template_name = 'Template Name is required.';
    }

    const totalText = String(templateForm.total_marks ?? '').trim();
    if (!/^\d+$/.test(totalText) || parseInt(totalText, 10) < 1) {
      errs.total_marks = 'Total Marks must be a whole number (>= 1).';
    }

    if (!templateForm.details || templateForm.details.length === 0) {
      errs.details = 'Add at least one question pattern row.';
    } else {
      const seenQ = new Set();
      for (const row of templateForm.details) {
        const qNum = String(row.question_number || '').trim();
        if (!qNum) {
          errs.details = 'Question number cannot be blank.';
          break;
        }
        if (seenQ.has(qNum.toLowerCase())) {
          errs.details = `Duplicate question number '${qNum}'.`;
          break;
        }
        seenQ.add(qNum.toLowerCase());
        const qMarksText = String(row.marks_per_question ?? '').trim();
        if (!/^\d+$/.test(qMarksText) || parseInt(qMarksText, 10) < 1) {
          errs.details = `Marks for ${qNum} must be a whole number (>= 1).`;
          break;
        }
      }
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
        template_name: name,
        description: templateForm.description.trim(),
        total_marks: parseInt(totalText, 10),
        is_active: Boolean(templateForm.is_active),
        details: templateForm.details.map((d, idx) => ({
          question_number: d.question_number.trim(),
          category: d.category,
          marks_per_question: parseInt(String(d.marks_per_question).trim(), 10),
          display_order: idx + 1,
          is_compulsory: Boolean(d.is_compulsory),
        })),
      };
      if (editingTemplate) {
        await updateQuestionTemplate(editingTemplate.id, payload);
        const msg = `Question Template '${payload.template_name}' updated.`;
        toast.success(msg);
        setBanner({ type: 'success', message: msg });
      } else {
        await createQuestionTemplate(payload);
        const msg = `Question Template '${payload.template_name}' created.`;
        toast.success(msg);
        setBanner({ type: 'success', message: msg });
      }
      setTemplateFormOpen(false);
      await loadTemplates();
    } catch (err) {
      const mapped = extractFieldErrors(err);
      setFieldErrors(mapped);
      const msg = extractApiError(err, 'Failed to save question template.');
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
      await deleteQuestionTemplate(deleteConfirm.id);
      const msg = `Template '${deleteConfirm.template_name}' deleted successfully.`;
      toast.success(msg);
      setBanner({ type: 'success', message: msg });
      await loadTemplates();
    } catch (err) {
      const msg = extractApiError(err, 'Delete operation failed.');
      toast.error(msg);
      setBanner({ type: 'error', message: msg });
    } finally {
      setDeleting(false);
      setDeleteConfirm(null);
    }
  };

  const questionMarksTotal = (templateForm.details || []).reduce((sum, row) => {
    const raw = String(row.marks_per_question ?? '').trim();
    return /^\d+$/.test(raw) ? sum + parseInt(raw, 10) : sum;
  }, 0);

  const templateColumns = [
    {
      key: 'template_name',
      label: 'Template Name',
      sortable: true,
      render: (r) => <span className="font-semibold text-slate-900">{r.template_name}</span>,
    },
    {
      key: 'total_marks',
      label: 'Total Marks',
      sortable: true,
      render: (r) => (
        <span className="font-semibold text-slate-800 tabular-nums">
          {formatWholeMark(r.total_marks)}
        </span>
      ),
    },
    {
      key: 'details',
      label: 'Questions',
      render: (r) => <span>{r.details?.length || 0} question slot(s)</span>,
    },
    {
      key: 'packets_count',
      label: 'Packets',
      sortable: true,
      sortKey: 'annotated_packets_count',
      render: (r) => (
        <span className="font-semibold text-slate-700 tabular-nums">{r.packets_count ?? 0}</span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      sortable: true,
      render: (r) => (
        <StatusBadge label={r.is_active ? 'Active' : 'Inactive'} tone={r.is_active ? 'emerald' : 'slate'} />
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
                title: r.template_name,
                subtitle: `Total Marks: ${formatWholeMark(r.total_marks)}`,
                fields: [
                  { label: 'Template Name', value: r.template_name },
                  { label: 'Status', value: r.is_active ? 'Active' : 'Inactive' },
                  { label: 'Total Marks', value: formatWholeMark(r.total_marks) },
                  { label: 'Linked Packets', value: String(r.packets_count ?? 0) },
                  { label: 'Description', value: r.description || '—', fullWidth: true },
                  {
                    label: 'Question Pattern',
                    value:
                      (r.details || [])
                        .map(
                          (d) =>
                            `${d.question_number} (${d.category}: ${formatWholeMark(d.marks_per_question)})`
                        )
                        .join(', ') || '—',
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
            onClick={() => openEditTemplate(r)}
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
        title="Template Management"
        subtitle="Create, edit, and manage question marking templates and LOT / MOT / HOT question distributions."
        actions={
          <button
            type="button"
            onClick={openCreateTemplate}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-slate-800"
          >
            <PlusIcon className="h-4 w-4 shrink-0" />
            Add Question Template
          </button>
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
            placeholder="Search by Template Name or Description..."
            className="h-10 w-full rounded-xl border border-slate-300 pr-3.5 pl-10 text-sm outline-none focus:border-[#0F766E]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
        >
          <option value="">All Statuses</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>
        {(search || statusFilter || ordering) && (
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setSearch('');
              setStatusFilter('');
              setOrdering('');
            }}
            className="h-10 shrink-0 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Reset
          </button>
        )}
      </div>

      <DataTable
        columns={templateColumns}
        rows={templates}
        loading={loading}
        page={page}
        totalCount={totalCount}
        onPageChange={setPage}
        ordering={ordering}
        onSortChange={(next) => {
          setPage(1);
          setOrdering(next);
        }}
        emptyTitle="No question templates yet"
        emptyDescription="Define a marking pattern (LOT / MOT / HOT question distribution) for packets."
      />

      <DetailModal
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title={viewRecord?.title || 'Template Details'}
        subtitle={viewRecord?.subtitle}
        fields={viewRecord?.fields || []}
      />

      {/* Question Template Add/Edit Modal */}
      <Modal
        open={templateFormOpen}
        onClose={saving ? undefined : () => setTemplateFormOpen(false)}
        title={editingTemplate ? 'Edit Question Template' : 'Create Question Template'}
        maxWidth="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTemplateFormOpen(false)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="template-form"
              disabled={saving}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          </>
        }
      >
        <form id="template-form" onSubmit={handleSaveTemplate} className="space-y-4">
          {modalError && <AlertBanner type="error" message={modalError} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Template Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={templateForm.template_name}
                onChange={(e) => {
                  setTemplateForm({ ...templateForm, template_name: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, template_name: '' }));
                }}
                placeholder="e.g. UG 75 Marks Pattern"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.template_name && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.template_name}</p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Total Marks <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={templateForm.total_marks}
                onKeyDown={preventDecimalKeyDown}
                onChange={(e) => {
                  setTemplateForm({ ...templateForm, total_marks: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, total_marks: '' }));
                }}
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
              {fieldErrors.total_marks && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.total_marks}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-8">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <input
                type="text"
                value={templateForm.description}
                onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })}
                placeholder="Optional description"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
              />
            </div>
            <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-xs font-semibold text-slate-700 sm:col-span-4">
              <input
                type="checkbox"
                checked={Boolean(templateForm.is_active)}
                onChange={(e) => setTemplateForm({ ...templateForm, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#0F766E]"
              />
              Active Template
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-700 uppercase">
                  Question Pattern Rows
                </label>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                  Sum: {questionMarksTotal}
                </span>
              </div>
              <button
                type="button"
                onClick={addQuestionRow}
                className="inline-flex items-center gap-1 rounded-lg border border-[#0F766E] px-2.5 py-1 text-xs font-semibold text-[#0F766E] hover:bg-teal-50"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                Add Question
              </button>
            </div>
            {fieldErrors.details && (
              <p className="text-xs text-rose-600">{fieldErrors.details}</p>
            )}

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              {templateForm.details.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    value={row.question_number}
                    onChange={(e) => {
                      updateQuestionRow(idx, 'question_number', e.target.value);
                      setFieldErrors((prev) => ({ ...prev, details: '' }));
                    }}
                    placeholder="Q1"
                    className="col-span-3 h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs outline-none"
                  />
                  <select
                    value={row.category}
                    onChange={(e) => updateQuestionRow(idx, 'category', e.target.value)}
                    className="col-span-3 h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none"
                  >
                    <option value="LOT">LOT</option>
                    <option value="MOT">MOT</option>
                    <option value="HOT">HOT</option>
                  </select>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={row.marks_per_question}
                    onKeyDown={preventDecimalKeyDown}
                    onChange={(e) => {
                      updateQuestionRow(idx, 'marks_per_question', e.target.value);
                      setFieldErrors((prev) => ({ ...prev, details: '' }));
                    }}
                    placeholder="Marks"
                    className="col-span-3 h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs outline-none"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-xs text-slate-600">
                    <input
                      type="checkbox"
                      checked={row.is_compulsory}
                      onChange={(e) => updateQuestionRow(idx, 'is_compulsory', e.target.checked)}
                    />
                    Req
                  </label>
                  <button
                    type="button"
                    onClick={() => removeQuestionRow(idx)}
                    disabled={templateForm.details.length <= 1}
                    className="col-span-1 text-xs font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-30"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleConfirmDelete}
        danger
        loading={deleting}
        title="Delete Question Template"
        message={
          deleteConfirm
            ? `Are you sure you want to delete Template '${deleteConfirm.template_name}'?`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
