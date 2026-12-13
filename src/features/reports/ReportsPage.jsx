import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import {
  exportReportsExcel,
  exportReportsPdf,
  fetchReportsOverview,
} from '../../api/reports';
import AlertBanner from '../../components/common/AlertBanner';
import DataTable from '../../components/common/DataTable';
import { ChartBarIcon, DownloadIcon } from '../../components/common/Icons';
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
      cellClassName: 'whitespace-nowrap',
      render: (r) => <span className="font-semibold text-[#3E38F5]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      cellClassName: 'min-w-[160px]',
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
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'expected_scripts',
      label: 'Script Counts',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-semibold text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'uploaded_scripts',
      label: 'Uploaded',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-semibold text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'pending_uploads',
      label: 'Pending',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-medium text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'assigned_scripts',
      label: 'Assigned',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-medium text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'unassigned_scripts',
      label: 'Unassigned',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-medium text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'staff_assigned',
      label: 'Staff Assigned',
      cellClassName: 'min-w-[140px]',
      render: (r) => {
        const names = Array.isArray(r.assigned_staff_names)
          ? r.assigned_staff_names.filter(Boolean)
          : [];
        if (names.length > 0) {
          return (
            <span className="font-medium text-[#12131A]">
              {names.join(', ')}
            </span>
          );
        }
        if (r.staff_assigned && r.staff_assigned !== 'Not Assigned') {
          return (
            <span className="font-medium text-[#12131A]">
              {r.staff_assigned}
            </span>
          );
        }
        return <StatusBadge label="Not Assigned" tone="slate" />;
      },
    },
    {
      key: 'upload_status',
      label: 'Status',
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (r) => (
        <StatusBadge
          label={r.upload_status}
          tone={
            r.upload_status === 'Complete'
              ? 'green'
              : r.upload_status === 'In Progress'
              ? 'blue'
              : 'red'
          }
        />
      ),
    },
  ];

  const examinerColumns = [
    {
      key: 'staff_id',
      label: 'Staff ID',
      cellClassName: 'whitespace-nowrap',
      render: (r) => <span className="font-semibold text-[#12131A]">{r.staff_id}</span>,
    },
    { key: 'staff_name', label: 'Examiner Name' },
    {
      key: 'department_code',
      label: 'Department',
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'total_assigned',
      label: 'Total Assigned',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-bold text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'pending_count',
      label: 'Pending',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
    {
      key: 'in_progress_count',
      label: 'In Progress',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
    {
      key: 'submitted_count',
      label: 'Submitted',
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (r) => <StatusBadge label={String(r.submitted_count)} tone="green" />,
    },
    {
      key: 'packet_numbers',
      label: 'Packets Covered',
      render: (r) => (
        <span className="text-xs text-[#646A7B]">
          {r.packet_numbers?.length ? r.packet_numbers.join(', ') : '—'}
        </span>
      ),
    },
  ];

  const courseColumns = [
    {
      key: 'course_code',
      label: 'Course Code',
      cellClassName: 'whitespace-nowrap',
      render: (r) => <span className="font-semibold text-[#12131A]">{r.course_code}</span>,
    },
    { key: 'course_title', label: 'Course Title' },
    {
      key: 'department_code',
      label: 'Dept',
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (r) => <StatusBadge label={r.department_code} tone="teal" />,
    },
    {
      key: 'packets_count',
      label: 'Packets',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
    {
      key: 'expected_scripts',
      label: 'Script Counts',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-semibold text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'uploaded_scripts',
      label: 'Uploaded',
      headerClassName: 'text-center',
      cellClassName: 'text-center font-semibold text-[#12131A] tabular-nums whitespace-nowrap',
    },
    {
      key: 'pending_uploads',
      label: 'Pending',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
    {
      key: 'assigned_scripts',
      label: 'Assigned',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
    {
      key: 'unassigned_scripts',
      label: 'Unassigned',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
    {
      key: 'submitted_scripts',
      label: 'Evaluated',
      headerClassName: 'text-center',
      cellClassName: 'text-center tabular-nums whitespace-nowrap',
    },
  ];

  const scriptColumns = [
    {
      key: 'register_number',
      label: 'Register Number',
      render: (r) => <span className="font-semibold text-[#12131A]">{r.register_number}</span>,
    },
    { key: 'packet_number', label: 'Packet' },
    { key: 'course_code', label: 'Course' },
    { key: 'department_code', label: 'Dept' },
    // { key: 'filename', label: 'Filename' },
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
      headerClassName: 'text-center',
      cellClassName: 'text-center whitespace-nowrap',
      render: (r) => (
        <StatusBadge
          label={r.evaluation_status}
          tone={
            r.evaluation_status === 'SUBMITTED'
              ? 'green'
              : r.evaluation_status === 'IN_PROGRESS'
              ? 'blue'
              : 'red'
          }
        />
      ),
    },
    {
      key: 'grand_total',
      label: 'Marks',
      render: (r) => <span className="font-medium text-[#12131A] tabular-nums">{r.grand_total ?? '—'}</span>,
    },
  ];

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ChartBarIcon}
        title="Reports"
        subtitle="Filter live valuation records and export Excel or PDF reports."
        actions={
          <>
            <button
              type="button"
              onClick={loadReports}
              disabled={loading}
              className="dvs-btn-secondary h-10 shrink-0 rounded-full px-4 text-sm font-medium whitespace-nowrap"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={Boolean(exportingType) || loading}
              className="dvs-btn-secondary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap"
            >
              <DownloadIcon className="h-4 w-4 shrink-0 text-[#3E38F5]" />
              {exportingType === 'pdf' ? 'Exporting PDF...' : 'Export PDF'}
            </button>
            <button
              type="button"
              onClick={() => handleExport('excel')}
              disabled={Boolean(exportingType) || loading}
              className="dvs-btn-primary inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap"
            >
              <DownloadIcon className="h-4 w-4 shrink-0" />
              {exportingType === 'excel' ? 'Exporting Excel...' : 'Export Excel'}
            </button>
          </>
        }
      />

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* Filter Bar (including Date Range) */}
      <div className="dvs-card space-y-3 rounded-[20px] border border-[#EAECEF] bg-white p-4">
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
            className="dvs-input h-10 rounded-xl px-3 text-sm"
          >
            <option value="">All Assignment States</option>
            <option value="assigned">Assigned Only</option>
            <option value="unassigned">Unassigned Only</option>
          </select>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#646A7B]">From</span>
            <input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
              className="dvs-input h-10 flex-1 rounded-xl px-3 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#646A7B]">To</span>
            <input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
              className="dvs-input h-10 flex-1 rounded-xl px-3 text-sm"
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
            className="dvs-btn-secondary h-10 rounded-full px-4 text-sm font-medium"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="dvs-card inline-flex flex-wrap gap-1 rounded-full border border-[#EAECEF] bg-white p-1">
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
            className={`rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              reportTab === t.key
                ? 'dvs-btn-primary'
                : 'text-[#5E6472] hover:bg-[#F5F6FB] hover:text-[#12131A]'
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
          rows={(data?.examiner_allocation || []).filter((e) => (e.total_assigned || 0) > 0)}
          loading={loading}
          emptyTitle="No examiners with allocated scripts"
          emptyDescription="Assign uploaded answer scripts to examiners to view allocation workload."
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
