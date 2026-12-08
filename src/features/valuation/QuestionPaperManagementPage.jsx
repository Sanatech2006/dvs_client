import { useCallback, useEffect, useRef, useState } from 'react';
import { extractApiError } from '../../api/client';
import {
  deleteCourseMaterial,
  deleteCourseMaterialFile,
  downloadCourseMaterialFile,
  listCourseMaterials,
  openCourseMaterialPdfInNewTab,
  uploadCourseMaterial,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import {
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  SearchIcon,
  TrashIcon,
  UploadCloudIcon,
} from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import SearchableSelect from '../../components/common/SearchableSelect';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

const MAX_PDF_BYTES = 25 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getUploadStatusBadge(status) {
  if (status === 'COMPLETE') return { label: 'Both Uploaded', tone: 'emerald' };
  if (status === 'PARTIAL') return { label: 'Partial', tone: 'teal' };
  return { label: 'Not Uploaded', tone: 'amber' };
}

function DocumentUploadCard({
  title,
  docType,
  existingDoc,
  stagedFile,
  onSelectFile,
  onClearStaged,
  onView,
  onDownload,
  onDelete,
  disabled,
}) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) onSelectFile(file);
  };

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
          <StatusBadge
            label={existingDoc ? 'Uploaded' : 'Not Uploaded'}
            tone={existingDoc ? 'emerald' : 'amber'}
          />
        </div>

        {existingDoc ? (
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900" title={existingDoc.filename}>
                  {existingDoc.filename}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {formatBytes(existingDoc.file_size_bytes)}
                  {existingDoc.uploaded_at ? ` • ${formatDateTime(existingDoc.uploaded_at)}` : ''}
                  {existingDoc.uploaded_by_username ? ` • by ${existingDoc.uploaded_by_username}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onView}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
                  View
                </button>
                <button
                  type="button"
                  onClick={onDownload}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <DownloadIcon className="h-3.5 w-3.5 text-[#0F766E]" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={disabled}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white/70 px-3 py-3 text-xs text-slate-500">
            No {title.toLowerCase()} PDF uploaded for this course yet.
          </div>
        )}
      </div>

      <div className="mt-3 space-y-2">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={handleDrop}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-3 text-center text-xs font-medium transition ${
            disabled
              ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
              : dragActive
              ? 'border-[#0F766E] bg-teal-50/75 text-[#0F766E]'
              : 'border-slate-300 bg-white text-slate-700 hover:border-[#0F766E] hover:bg-teal-50/30'
          }`}
        >
          <UploadCloudIcon className="h-4 w-4 shrink-0 text-[#0F766E]" />
          <span>
            {existingDoc ? `Replace ${title} (.pdf)` : `Select ${title} (.pdf)`}
          </span>
          <input
            type="file"
            accept=".pdf,application/pdf"
            disabled={disabled}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onSelectFile(file);
              e.target.value = '';
            }}
          />
        </label>

        {stagedFile && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs">
            <div className="min-w-0">
              <p className="truncate font-semibold text-[#0F766E]">
                Ready ({docType === 'question_paper' ? 'QP' : 'Answer Key'}): {stagedFile.name}
              </p>
              <p className="text-[11px] text-teal-800">{formatBytes(stagedFile.size)}</p>
            </div>
            <button
              type="button"
              onClick={onClearStaged}
              disabled={disabled}
              className="rounded-lg p-1 text-teal-700 hover:bg-teal-100"
              aria-label={`Remove selected ${title}`}
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QuestionPaperManagementPage() {
  const toast = useToast();
  const uploadCardRef = useRef(null);

  const [allCourseOptions, setAllCourseOptions] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');

  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [ordering, setOrdering] = useState('');
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [qpFile, setQpFile] = useState(null);
  const [keyFile, setKeyFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);

  const [banner, setBanner] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadAllCourseOptions = useCallback(async () => {
    try {
      const data = await listCourseMaterials({ all: 'true' });
      setAllCourseOptions(data?.results || []);
    } catch {
      // Secondary options refresh error handled by main table load
    }
  }, []);

  const loadTable = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listCourseMaterials({
        page,
        ordering: ordering || undefined,
        search: search.trim() || undefined,
        department_code: deptFilter || undefined,
        upload_status: statusFilter || undefined,
      });
      setRows(data?.results || []);
      setTotalCount(data?.count || 0);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load course question papers and answer keys.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, ordering, search, deptFilter, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadAllCourseOptions();
  }, [loadAllCourseOptions]);

  useEffect(() => {
    loadTable();
  }, [loadTable]);

  const selectedCourse =
    allCourseOptions.find((c) => String(c.course_id) === String(selectedCourseId)) ||
    rows.find((c) => String(c.course_id) === String(selectedCourseId)) ||
    null;

  const uniqueDepts = Array.from(
    new Set(allCourseOptions.map((c) => c.department_code).filter(Boolean))
  ).sort();

  const handleSelectCourse = (courseId) => {
    setSelectedCourseId(courseId);
    setQpFile(null);
    setKeyFile(null);
  };

  const validatePickedFile = (file, label) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      const msg = `Invalid ${label} file '${file.name}': only .pdf files are allowed.`;
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      return false;
    }
    if (file.size === 0) {
      const msg = `Invalid ${label} file '${file.name}': file is empty (0 bytes).`;
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      return false;
    }
    if (file.size > MAX_PDF_BYTES) {
      const msg = `${label} file '${file.name}' exceeds the 25 MB size limit.`;
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      return false;
    }
    return true;
  };

  const handleSaveUpload = async () => {
    if (!selectedCourse || (!qpFile && !keyFile)) return;
    setUploading(true);
    setUploadPercent(15);
    setBanner(null);

    try {
      const updated = await uploadCourseMaterial({
        courseId: selectedCourse.course_id,
        questionPaperFile: qpFile,
        answerKeyFile: keyFile,
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadPercent(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
      });
      setUploadPercent(100);

      const savedParts = [];
      if (qpFile) savedParts.push('Question Paper');
      if (keyFile) savedParts.push('Answer Key');
      const msg = `Saved ${savedParts.join(' and ')} for '${updated.course_code} — ${updated.course_title}'.`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setQpFile(null);
      setKeyFile(null);
      await Promise.all([loadTable(), loadAllCourseOptions()]);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to upload PDF document(s).');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setUploading(false);
      setUploadPercent(0);
    }
  };

  const openPreview = async (courseRow, docType) => {
    if (!courseRow?.material_id) return;
    const isQp = docType === 'question_paper';
    const docMeta = isQp ? courseRow.question_paper : courseRow.answer_key;
    if (!docMeta) return;
    const label = isQp ? 'Question Paper' : 'Answer Key';

    try {
      await openCourseMaterialPdfInNewTab(
        courseRow.material_id,
        docType,
        `${label}: ${courseRow.course_code} — ${docMeta.filename}`
      );
    } catch (err) {
      toast.error(extractApiError(err, `Unable to open ${label} PDF in a new tab.`));
    }
  };

  const handleDownload = async (courseRow, docType) => {
    if (!courseRow?.material_id) return;
    const docMeta = docType === 'question_paper' ? courseRow.question_paper : courseRow.answer_key;
    if (!docMeta) return;
    try {
      await downloadCourseMaterialFile(
        courseRow.material_id,
        docType,
        docMeta.filename || `${courseRow.course_code}_${docType}.pdf`
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to download PDF file.');
      toast.error(msg);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.docType === 'all') {
        await deleteCourseMaterial(deleteTarget.course.material_id);
        const msg = `Deleted Question Paper and Answer Key files for '${deleteTarget.course.course_code}'.`;
        setBanner({ type: 'success', message: msg });
        toast.success(msg);
      } else {
        await deleteCourseMaterialFile(deleteTarget.course.material_id, deleteTarget.docType);
        const label = deleteTarget.docType === 'question_paper' ? 'Question Paper' : 'Answer Key';
        const msg = `Deleted ${label} for '${deleteTarget.course.course_code}'.`;
        setBanner({ type: 'success', message: msg });
        toast.success(msg);
      }
      setDeleteTarget(null);
      await Promise.all([loadTable(), loadAllCourseOptions()]);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to delete uploaded document.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleManageRow = (courseRow) => {
    handleSelectCourse(String(courseRow.course_id));
    uploadCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderTableDocCell = (row, docType) => {
    const docMeta = docType === 'question_paper' ? row.question_paper : row.answer_key;
    const label = docType === 'question_paper' ? 'Question Paper' : 'Answer Key';

    if (!docMeta) {
      return <StatusBadge label="Not Uploaded" tone="amber" />;
    }

    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <StatusBadge label="Uploaded" tone="emerald" />
          <span className="text-[11px] text-slate-500 tabular-nums">
            {formatBytes(docMeta.file_size_bytes)}
          </span>
        </div>
        <p className="max-w-[200px] truncate text-xs font-medium text-slate-800" title={docMeta.filename}>
          {docMeta.filename}
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => openPreview(row, docType)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <EyeIcon className="h-3 w-3 text-slate-500" />
            View
          </button>
          <button
            type="button"
            onClick={() => handleDownload(row, docType)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
          >
            <DownloadIcon className="h-3 w-3 text-[#0F766E]" />
            Download
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget({ course: row, docType, label })}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
          >
            <TrashIcon className="h-3 w-3" />
            Delete
          </button>
        </div>
      </div>
    );
  };

  const columns = [
    {
      key: 'course_code',
      label: 'Course Code',
      sortable: true,
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.course_code}</p>
          {(r.year != null || r.semester != null) && (
            <p className="text-[11px] text-slate-500">
              {[r.year != null ? `Year ${r.year}` : null, r.semester != null ? `Sem ${r.semester}` : null]
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
        </div>
      ),
    },
    { key: 'course_title', label: 'Course Title', sortable: true },
    {
      key: 'department_code',
      label: 'Department',
      sortable: true,
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'question_paper',
      label: 'Question Paper',
      render: (r) => renderTableDocCell(r, 'question_paper'),
    },
    {
      key: 'answer_key',
      label: 'Answer Key',
      render: (r) => renderTableDocCell(r, 'answer_key'),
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
            onClick={() => handleManageRow(r)}
            className="inline-flex items-center gap-1 rounded-lg bg-[#182026] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <UploadCloudIcon className="h-3.5 w-3.5" />
            {r.upload_status === 'NOT_UPLOADED' ? 'Upload' : 'Manage / Replace'}
          </button>
          {r.material_id && (
            <button
              type="button"
              onClick={() =>
                setDeleteTarget({
                  course: r,
                  docType: 'all',
                  label: 'all uploaded files',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Delete All
            </button>
          )}
        </div>
      ),
    },
  ];

  const selectedBadge = selectedCourse ? getUploadStatusBadge(selectedCourse.upload_status) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Question Paper & Answer Key Management"
        subtitle="Select a course from Course Management to upload, view, replace, or delete its Question Paper and Answer Key PDFs."
      />

      {banner && (
        <AlertBanner
          type={banner.type}
          message={banner.message}
          onClose={() => setBanner(null)}
        />
      )}

      {/* Course Selection & Upload / Replace Card */}
      <div ref={uploadCardRef} className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <h2 className="text-sm font-bold tracking-wide text-slate-800 uppercase">
            1. Select Course & Manage PDFs
          </h2>
          {selectedBadge && (
            <StatusBadge label={selectedBadge.label} tone={selectedBadge.tone} />
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Course Code <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Course Code..."
              searchPlaceholder="Search course code, title, or dept..."
              value={selectedCourseId}
              onChange={handleSelectCourse}
              options={allCourseOptions.map((c) => {
                const statusBadge = getUploadStatusBadge(c.upload_status);
                const meta = [
                  c.course_title,
                  c.year != null ? `Year ${c.year}` : null,
                  c.semester != null ? `Sem ${c.semester}` : null,
                ]
                  .filter(Boolean)
                  .join(' • ');
                return {
                  value: String(c.course_id),
                  label: `${c.course_code} (${c.department_code})`,
                  sublabel: meta,
                  badge: statusBadge.label,
                };
              })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Course Title (Auto-filled)
            </label>
            <input
              type="text"
              readOnly
              value={selectedCourse?.course_title || ''}
              placeholder="Select a course code"
              className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Department (Auto-filled)
            </label>
            <input
              type="text"
              readOnly
              value={selectedCourse?.department_code || ''}
              placeholder="Auto-populated"
              className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Year / Semester (Auto-filled)
            </label>
            <input
              type="text"
              readOnly
              value={
                selectedCourse
                  ? [
                      selectedCourse.year != null ? `Year ${selectedCourse.year}` : null,
                      selectedCourse.semester != null ? `Sem ${selectedCourse.semester}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || '-'
                  : ''
              }
              placeholder="Auto-populated"
              className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none"
            />
          </div>
        </div>

        {selectedCourse ? (
          <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <DocumentUploadCard
                title="Question Paper"
                docType="question_paper"
                existingDoc={selectedCourse.question_paper}
                stagedFile={qpFile}
                disabled={uploading}
                onSelectFile={(file) => {
                  if (validatePickedFile(file, 'Question Paper')) setQpFile(file);
                }}
                onClearStaged={() => setQpFile(null)}
                onView={() => openPreview(selectedCourse, 'question_paper')}
                onDownload={() => handleDownload(selectedCourse, 'question_paper')}
                onDelete={() =>
                  setDeleteTarget({
                    course: selectedCourse,
                    docType: 'question_paper',
                    label: 'Question Paper',
                  })
                }
              />

              <DocumentUploadCard
                title="Answer Key"
                docType="answer_key"
                existingDoc={selectedCourse.answer_key}
                stagedFile={keyFile}
                disabled={uploading}
                onSelectFile={(file) => {
                  if (validatePickedFile(file, 'Answer Key')) setKeyFile(file);
                }}
                onClearStaged={() => setKeyFile(null)}
                onView={() => openPreview(selectedCourse, 'answer_key')}
                onDownload={() => handleDownload(selectedCourse, 'answer_key')}
                onDelete={() =>
                  setDeleteTarget({
                    course: selectedCourse,
                    docType: 'answer_key',
                    label: 'Answer Key',
                  })
                }
              />
            </div>

            {uploading && (
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Validating and saving PDF document(s)...</span>
                  <span className="tabular-nums">{uploadPercent}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                    style={{ width: `${uploadPercent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {(qpFile || keyFile) && (
                <button
                  type="button"
                  onClick={() => {
                    setQpFile(null);
                    setKeyFile(null);
                  }}
                  disabled={uploading}
                  className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear Staged Files
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveUpload}
                disabled={uploading || (!qpFile && !keyFile)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#182026] px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <UploadCloudIcon className="h-4 w-4" />
                {uploading
                  ? 'Uploading...'
                  : qpFile && keyFile
                  ? 'Upload Question Paper & Answer Key'
                  : qpFile
                  ? 'Upload Question Paper'
                  : keyFile
                  ? 'Upload Answer Key'
                  : 'Select a PDF to Upload'}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
            Select a Course Code above or click <strong>Upload / Manage</strong> on any course row below to manage its Question Paper and Answer Key PDFs.
          </div>
        )}
      </div>

      {/* Multi-Course Overview Filter Bar & Table */}
      <div className="space-y-4">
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
              placeholder="Search by Course Code, Course Title, or Department..."
              className="h-10 w-full rounded-xl border border-slate-300 pr-3.5 pl-10 text-sm outline-none focus:border-[#0F766E]"
            />
          </div>

          <SearchableSelect
            className="w-full sm:w-48"
            placeholder="All Departments"
            searchPlaceholder="Filter department..."
            value={deptFilter}
            onChange={(val) => {
              setPage(1);
              setDeptFilter(val);
            }}
            options={uniqueDepts.map((d) => ({ value: d, label: d }))}
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
          >
            <option value="">All Statuses</option>
            <option value="COMPLETE">Both Uploaded</option>
            <option value="PARTIAL">Partial</option>
            <option value="UPLOADED">Any Uploaded</option>
            <option value="NOT_UPLOADED">Not Uploaded</option>
          </select>

          {(search || deptFilter || statusFilter || ordering) && (
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setSearch('');
                setDeptFilter('');
                setStatusFilter('');
                setOrdering('');
              }}
              className="h-10 shrink-0 rounded-xl border border-slate-200 px-3.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset
            </button>
          )}
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          keyField="course_id"
          loading={loading}
          page={page}
          totalCount={totalCount}
          onPageChange={setPage}
          ordering={ordering}
          onSortChange={(next) => {
            setPage(1);
            setOrdering(next);
          }}
          emptyTitle="No courses match the current filter"
          emptyDescription="Add courses in Course Management first, then upload Question Papers and Answer Keys here."
        />
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        danger
        loading={deleting}
        title={
          deleteTarget?.docType === 'all'
            ? 'Delete All Course Materials'
            : `Delete ${deleteTarget?.label || 'Document'}`
        }
        message={
          deleteTarget
            ? `Permanently delete ${deleteTarget.label} for '${deleteTarget.course.course_code} — ${deleteTarget.course.course_title}'? Assigned examiners will no longer be able to access it.`
            : ''
        }
        confirmLabel="Delete"
      />
    </div>
  );
}
