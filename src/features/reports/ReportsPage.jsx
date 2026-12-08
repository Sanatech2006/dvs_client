import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import {
  exportReportsExcel,
  exportReportsPdf,
  fetchReportsOverview,
} from '../../api/reports';
import AlertBanner from '../../components/common/AlertBanner';
import DataTable from '../../components/common/DataTable';
import { DownloadIcon } from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import SearchableSelect from '../../components/common/SearchableSelect';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function ReportsPage() {
  const toast = useToast();
  const [reportTab, setReportTab] = useState('packets');
  const [filters, setFilters] = useState({
    department_code: '',
    course_code: '',
    packet_number: '',
    staff_id: '',
    assignment_status: '',
    start_date: '',
    end_date: '',
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportingType, setExportingType] = useState(''); // '' | 'excel' | 'pdf'
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => Boolean(v))
      );
      const res = await fetchReportsOverview(cleanParams);
      setData(res);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to load reports from database.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filters]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleExport = async (kind) => {
    setExportingType(kind);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => Boolean(v))
      );
      if (kind === 'excel') {
        await exportReportsExcel(cleanParams);
        toast.success('Excel report downloaded.');
      } else {
        await exportReportsPdf(cleanParams);
        toast.success('PDF report downloaded.');
      }
    } catch (err) {
      const msg = extractApiError(err, `Failed to export ${kind.toUpperCase()} report.`);
      setError(msg);
      toast.error(msg);
    } finally {
      setExportingType('');
    }
  };

  const filterOptions = data?.filter_options || {};

  const packetColumns = [
    {
      key: 'packet_number',
      label: 'Packet Number',
      render: (r) => <span className="font-semibold text-[#0F766E]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.course_code}</p>
          <p className="text-xs text-slate-500">{r.course_title}</p>
        </div>
      ),
    },
    {
      key: 'department_code',
      label: 'Dept',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    { key: 'registered_students', label: 'Students' },
    {
      key: 'uploaded_scripts',
      label: 'Uploaded / Expected',
      render: (r) => (
        <span className="tabular-nums">
          <strong>{r.uploaded_scripts}</strong> / {r.expected_scripts}
        </span>
      ),
    },
    { key: 'pending_uploads', label: 'Pending' },
    { key: 'assigned_scripts', label: 'Assigned' },
    { key: 'unassigned_scripts', label: 'Unassigned' },
    { key: 'submitted_scripts', label: 'Evaluated' },
    {
      key: 'upload_status',
      label: 'Status',
      render: (r) => (
        <StatusBadge
          label={r.upload_status}
          tone={
            r.upload_status === 'Complete'
              ? 'emerald'
              : r.upload_status === 'Partial'
              ? 'amber'
              : 'slate'
          }
        />
      ),
    },
  ];

  const examinerColumns = [
    {
      key: 'staff_id',
      label: 'Staff ID',
      render: (r) => <span className="font-semibold text-slate-900">{r.staff_id}</span>,
    },
    { key: 'staff_name', label: 'Examiner Name' },
    {
      key: 'department_code',
      label: 'Department',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'total_assigned',
      label: 'Total Assigned',
      render: (r) => <span className="font-bold text-slate-900 tabular-nums">{r.total_assigned}</span>,
    },
    { key: 'pending_count', label: 'Pending' },
    { key: 'in_progress_count', label: 'In Progress' },
    {
      key: 'submitted_count',
      label: 'Submitted',
      render: (r) => <StatusBadge label={String(r.submitted_count)} tone="emerald" />,
    },
    {
      key: 'packet_numbers',
      label: 'Packets Covered',
      render: (r) => (
        <span className="text-xs text-slate-600">
          {r.packet_numbers?.length ? r.packet_numbers.join(', ') : '—'}
        </span>
      ),
    },
  ];

  const courseColumns = [
    {
      key: 'course_code',
      label: 'Course Code',
      render: (r) => <span className="font-semibold text-slate-900">{r.course_code}</span>,
    },
    { key: 'course_title', label: 'Course Title' },
    {
      key: 'department_code',
      label: 'Dept',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'year_sem',
      label: 'Year / Sem',
      render: (r) => {
        const parts = [];
        if (r.year != null) parts.push(`Y${r.year}`);
        if (r.semester != null) parts.push(`S${r.semester}`);
        return parts.length > 0 ? parts.join(' / ') : '-';
      },
    },
    { key: 'packets_count', label: 'Packets' },
    { key: 'registered_students', label: 'Students' },
    {
      key: 'uploaded_scripts',
      label: 'Uploaded / Expected',
      render: (r) => `${r.uploaded_scripts} / ${r.expected_scripts}`,
    },
    { key: 'pending_uploads', label: 'Pending' },
    { key: 'assigned_scripts', label: 'Assigned' },
    { key: 'unassigned_scripts', label: 'Unassigned' },
    { key: 'submitted_scripts', label: 'Evaluated' },
  ];

  const scriptColumns = [
    {
      key: 'register_number',
      label: 'Register Number',
      render: (r) => <span className="font-semibold text-slate-900">{r.register_number}</span>,
    },
    { key: 'packet_number', label: 'Packet' },
    { key: 'course_code', label: 'Course' },
    { key: 'department_code', label: 'Dept' },
    { key: 'filename', label: 'Filename' },
    {
      key: 'is_assigned',
      label: 'Assignment',
      render: (r) =>
        r.is_assigned ? (
          <StatusBadge
            label={`${r.assigned_staff_id} (${r.assigned_staff_name})`}
            tone="emerald"
          />
        ) : (
          <StatusBadge label="Unassigned" tone="amber" />
        ),
    },
    {
      key: 'evaluation_status',
      label: 'Evaluation Status',
      render: (r) => (
        <StatusBadge
          label={r.evaluation_status}
          tone={r.evaluation_status === 'SUBMITTED' ? 'emerald' : 'slate'}
        />
      ),
    },
    {
      key: 'grand_total',
      label: 'Marks',
      render: (r) => <span className="font-medium tabular-nums">{r.grand_total ?? '—'}</span>,
    },
  ];

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Filter live valuation records and export Excel or PDF reports."
        actions={
          <>
            <button
              type="button"
              onClick={loadReports}
              disabled={loading}
              className="h-10 shrink-0 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={Boolean(exportingType) || loading}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#0F766E] bg-teal-50/70 px-3.5 text-sm font-semibold whitespace-nowrap text-[#0F766E] hover:bg-teal-100 disabled:opacity-50"
            >
              <DownloadIcon className="h-4 w-4 shrink-0" />
              {exportingType === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}
            </button>
            <button
              type="button"
              onClick={() => handleExport('excel')}
              disabled={Boolean(exportingType) || loading}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold whitespace-nowrap text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <DownloadIcon className="h-4 w-4 shrink-0" />
              {exportingType === 'excel' ? 'Exporting Excel...' : 'Export Excel'}
            </button>
          </>
        }
      />

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* Filter Bar (including Date Range) */}
      <div className="space-y-3 rounded-2xl border border-[#E5EAE8] bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SearchableSelect
            placeholder="All Departments"
            searchPlaceholder="Search department..."
            value={filters.department_code}
            onChange={(val) => setFilters({ ...filters, department_code: val })}
            options={[
              { value: '', label: 'All Departments' },
              ...(filterOptions.departments || []).map((d) => ({ value: d, label: d })),
            ]}
          />
          <SearchableSelect
            placeholder="All Courses"
            searchPlaceholder="Search course..."
            value={filters.course_code}
            onChange={(val) => setFilters({ ...filters, course_code: val })}
            options={(filterOptions.courses || []).map((c) => ({
              value: c.course_code,
              label: `${c.course_code} — ${c.course_title}`,
              badge: c.department_code,
            }))}
          />
          <SearchableSelect
            placeholder="All Packets"
            searchPlaceholder="Search packet..."
            value={filters.packet_number}
            onChange={(val) => setFilters({ ...filters, packet_number: val })}
            options={(filterOptions.packets || []).map((p) => ({
              value: p.packet_number,
              label: p.packet_number,
              badge: p.course__course_code,
            }))}
          />
          <SearchableSelect
            placeholder="All Examiners"
            searchPlaceholder="Search examiner..."
            value={filters.staff_id}
            onChange={(val) => setFilters({ ...filters, staff_id: val })}
            options={(filterOptions.staff || []).map((s) => ({
              value: s.staff_id,
              label: `${s.staff_id} — ${s.staff_name}`,
              badge: s.department_code,
            }))}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filters.assignment_status}
            onChange={(e) => setFilters({ ...filters, assignment_status: e.target.value })}
            className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
          >
            <option value="">All Assignment States</option>
            <option value="assigned">Assigned Only</option>
            <option value="unassigned">Unassigned Only</option>
          </select>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">From</span>
            <input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">To</span>
            <input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
            />
          </div>

          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={() =>
              setFilters({
                department_code: '',
                course_code: '',
                packet_number: '',
                staff_id: '',
                assignment_status: '',
                start_date: '',
                end_date: '',
              })
            }
            className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E5EAE8] bg-white p-1.5 shadow-xs">
        {[
          { key: 'packets', label: 'Packet-wise Upload Status' },
          { key: 'examiners', label: 'Examiner-wise Allocation' },
          { key: 'courses', label: 'Course-wise Script Details' },
          { key: 'scripts', label: 'Assigned & Unassigned Scripts' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setReportTab(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              reportTab === t.key
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {reportTab === 'packets' && (
        <DataTable
          columns={packetColumns}
          rows={data?.packet_status || []}
          loading={loading}
          emptyTitle="No packet records match current filters"
          emptyDescription="Create packets and upload scripts to view packet-wise statistics."
        />
      )}

      {reportTab === 'examiners' && (
        <DataTable
          columns={examinerColumns}
          rows={data?.examiner_allocation || []}
          loading={loading}
          emptyTitle="No examiner records match current filters"
          emptyDescription="Add staff in Staff Management and assign answer scripts to view examiner workload."
        />
      )}

      {reportTab === 'courses' && (
        <DataTable
          columns={courseColumns}
          rows={data?.course_details || []}
          loading={loading}
          emptyTitle="No course records match current filters"
          emptyDescription="Add courses and packets to inspect course-level script progress."
        />
      )}

      {reportTab === 'scripts' && (
        <DataTable
          columns={scriptColumns}
          rows={data?.script_allocations || []}
          loading={loading}
          emptyTitle="No uploaded scripts match current filters"
          emptyDescription="Upload answer script PDFs to track assigned and unassigned scripts."
        />
      )}
    </div>
  );
}
