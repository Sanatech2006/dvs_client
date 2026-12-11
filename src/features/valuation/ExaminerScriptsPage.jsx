import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import { listExaminerScripts } from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import DataTable from '../../components/common/DataTable';
import { EyeIcon, DocumentTextIcon, SearchIcon } from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { subscribeEvaluationUpdates } from './evaluationSync';

export default function ExaminerScriptsPage() {
  const toast = useToast();
  const [examiner, setExaminer] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  const loadAssignedScripts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listExaminerScripts({
        status: statusFilter || undefined,
      });
      setExaminer(data.examiner);
      setScripts(data.results || []);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load assigned answer scripts.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadAssignedScripts();
  }, [loadAssignedScripts]);

  useEffect(() => {
    return subscribeEvaluationUpdates((payload) => {
      if (payload?.registerNumber) {
        setBanner({
          type: 'success',
          message: payload.submit
            ? `Final evaluation submitted for Register Number '${payload.registerNumber}'.`
            : `Draft marks saved for Register Number '${payload.registerNumber}'.`,
        });
      }
      loadAssignedScripts();
    });
  }, [loadAssignedScripts]);

  const openEvaluationInNewTab = (scriptInfo) => {
    if (!scriptInfo?.answer_script_id) return;
    const evalPath = `/examiner/scripts/${scriptInfo.answer_script_id}/evaluate`;
    const newTab = window.open(evalPath, '_blank');
    if (!newTab) {
      toast.error(
        'Popup blocked by browser. Please allow popups for this site to open answer scripts in a new tab.'
      );
      return;
    }
    try {
      newTab.opener = null;
    } catch {
      // Ignore cross-window document restriction if browser enforces it
    }
  };

  const filteredScripts = scripts.filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      s.register_number.toLowerCase().includes(q) ||
      s.packet_number.toLowerCase().includes(q) ||
      s.course_code.toLowerCase().includes(q) ||
      s.course_title.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      key: 'register_number',
      label: 'Register Number',
      render: (r) => <span className="font-semibold text-[#12131A]">{r.register_number}</span>,
    },
    {
      key: 'packet_number',
      label: 'Packet Number',
      render: (r) => <span className="font-semibold text-[#3E38F5]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      render: (r) => (
        <div>
          <p className="font-medium text-[#12131A]">{r.course_code}</p>
          <p className="text-xs text-[#646A7B]">{r.course_title}</p>
        </div>
      ),
    },
    {
      key: 'department_code',
      label: 'Dept',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'evaluation_status',
      label: 'Status',
      render: (r) => (
        <StatusBadge
          label={r.evaluation_status}
          tone={
            r.evaluation_status === 'SUBMITTED'
              ? 'emerald'
              : r.evaluation_status === 'IN_PROGRESS'
              ? 'teal'
              : 'amber'
          }
        />
      ),
    },
    {
      key: 'grand_total',
      label: 'Total Marks',
      render: (r) => (
        <span className="font-semibold text-[#12131A] tabular-nums">
          {r.grand_total !== null ? `${r.grand_total} / ${r.total_marks}` : `— / ${r.total_marks}`}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      headerClassName: 'text-right',
      cellClassName: 'text-right whitespace-nowrap',
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openEvaluationInNewTab(r)}
            className="dvs-btn-secondary inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium"
          >
            <EyeIcon className="h-3.5 w-3.5 text-[#3E38F5]" />
            View PDF
          </button>
          <button
            type="button"
            onClick={() => openEvaluationInNewTab(r)}
            className="dvs-btn-primary rounded-full px-3.5 py-1.5 text-xs font-semibold"
          >
            {r.evaluation_status === 'SUBMITTED' ? 'View Marks' : 'Evaluate Script'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={DocumentTextIcon}
        title="My Assigned Answer Scripts"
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
          message="Your user account is not yet linked to a Staff Master record. An administrator can create a Staff Master entry with your username as Staff ID to assign scripts to you."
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Register Number, Packet, or Course..."
            className="dvs-input h-10 w-full rounded-xl pr-3.5 pl-10 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="dvs-input h-10 rounded-xl px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="SUBMITTED">Submitted</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={filteredScripts}
        keyField="answer_script_id"
        loading={loading}
        emptyTitle="No assigned answer scripts yet"
        emptyDescription="Answer scripts assigned to you by the Administrator will appear here."
      />
    </div>
  );
}
