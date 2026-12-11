import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import {
  downloadCourseMaterialFile,
  listExaminerCourseMaterials,
  openCourseMaterialPdfInNewTab,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import DataTable from '../../components/common/DataTable';
import { BookOpenIcon, DownloadIcon, EyeIcon, SearchIcon } from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ExaminerQuestionPapersPage() {
  const toast = useToast();
  const [examiner, setExaminer] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [banner, setBanner] = useState(null);

  const loadAssignedMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listExaminerCourseMaterials({
        availability: availabilityFilter || undefined,
      });
      setExaminer(data.examiner || null);
      setCourses(data.results || []);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load question papers and answer keys.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [availabilityFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadAssignedMaterials();
  }, [loadAssignedMaterials]);

  const openPreview = async (row, docType) => {
    if (!row?.material_id) return;
    const isQp = docType === 'question_paper';
    const docMeta = isQp ? row.question_paper : row.answer_key;
    if (!docMeta) return;
    const label = isQp ? 'Question Paper' : 'Answer Key';

    try {
      await openCourseMaterialPdfInNewTab(
        row.material_id,
        docType,
        `${label}: ${row.course_code} — ${docMeta.filename}`
      );
    } catch (err) {
      toast.error(extractApiError(err, `Unable to open ${label} PDF in a new tab.`));
    }
  };

  const handleDownload = async (row, docType) => {
    if (!row?.material_id) return;
    const docMeta = docType === 'question_paper' ? row.question_paper : row.answer_key;
    if (!docMeta) return;
    try {
      await downloadCourseMaterialFile(
        row.material_id,
        docType,
        docMeta.filename || `${row.course_code}_${docType}.pdf`
      );
    } catch (err) {
      const msg = extractApiError(err, 'Failed to download PDF file.');
      toast.error(msg);
    }
  };

  const filteredCourses = courses.filter((c) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      c.course_code.toLowerCase().includes(q) ||
      c.course_title.toLowerCase().includes(q) ||
      c.department_code.toLowerCase().includes(q)
    );
  });

  const renderDocumentCell = (row, docType) => {
    const docMeta = docType === 'question_paper' ? row.question_paper : row.answer_key;
    if (!docMeta) {
      return (
        <div className="space-y-1">
          <StatusBadge label="Not Uploaded" tone="amber" />
          <p className="text-[11px] text-[#646A7B]">Not uploaded by admin yet</p>
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <StatusBadge label="Available" tone="emerald" />
          <span className="text-[11px] text-[#646A7B] tabular-nums">
            {formatBytes(docMeta.file_size_bytes)}
          </span>
        </div>
        <p className="max-w-[220px] truncate text-xs font-medium text-[#12131A]" title={docMeta.filename}>
          {docMeta.filename}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => openPreview(row, docType)}
            className="dvs-btn-primary inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
          >
            <EyeIcon className="h-3.5 w-3.5" />
            View
          </button>
          <button
            type="button"
            onClick={() => handleDownload(row, docType)}
            className="dvs-btn-secondary inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
          >
            <DownloadIcon className="h-3.5 w-3.5 text-[#3E38F5]" />
            Download
          </button>
        </div>
      </div>
    );
  };

  const columns = [
    {
      key: 'course_code',
      label: 'Course Code',
      render: (r) => (
        <div>
          <p className="font-semibold text-[#12131A]">{r.course_code}</p>
          {(r.year != null || r.semester != null) && (
            <p className="text-[11px] text-[#646A7B]">
              {[r.year != null ? `Year ${r.year}` : null, r.semester != null ? `Sem ${r.semester}` : null]
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
        </div>
      ),
    },
    { key: 'course_title', label: 'Course Title' },
    {
      key: 'department_code',
      label: 'Department',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'assigned_scripts_count',
      label: 'Assigned Scripts',
      render: (r) => (
        <div>
          <span className="font-semibold text-[#12131A] tabular-nums">
            {r.assigned_scripts_count ?? 0}
          </span>
          {r.packet_numbers?.length > 0 && (
            <p className="text-[11px] text-[#646A7B]">{r.packet_numbers.join(', ')}</p>
          )}
        </div>
      ),
    },
    {
      key: 'question_paper',
      label: 'Question Paper',
      render: (r) => renderDocumentCell(r, 'question_paper'),
    },
    {
      key: 'answer_key',
      label: 'Answer Key',
      render: (r) => renderDocumentCell(r, 'answer_key'),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BookOpenIcon}
        title="Question Papers & Answer Keys"
        subtitle={
          examiner?.staff_id
            ? `Logged in as ${examiner.staff_id} — ${examiner.staff_name} (${examiner.department_code})`
            : `Signed in as ${examiner?.username || 'Examiner'}`
        }
      />

      {examiner && !examiner.staff_id && (
        <AlertBanner
          type="info"
          title="Examiner Test Account Notice"
          message="Your user account is not yet linked to a Staff Master record. An administrator can create a Staff Master entry with your username as Staff ID to assign scripts and courses to you."
        />
      )}

      {banner && (
        <AlertBanner
          type={banner.type}
          message={banner.message}
          onClose={() => setBanner(null)}
        />
      )}

      {/* Search & Availability Filter Bar */}
      <div className="dvs-card flex flex-col gap-3 rounded-[20px] border border-[#EAECEF] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A8194]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Course Code, Course Title, or Department..."
            className="dvs-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm"
          />
        </div>
        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          className="dvs-input h-10 rounded-xl px-3 py-2 text-sm"
        >
          <option value="">All Assigned Courses</option>
          <option value="READY">Both Files Available</option>
          <option value="PARTIAL">Partial Upload</option>
          <option value="NOT_UPLOADED">Not Uploaded Yet</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={filteredCourses}
        keyField="course_id"
        loading={loading}
        emptyTitle="No assigned courses yet"
        emptyDescription="Question papers and answer keys for courses with answer scripts assigned to you will appear here."
      />
    </div>
  );
}
