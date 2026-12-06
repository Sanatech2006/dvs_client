import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import { fetchReportsOverview } from '../../api/reports';
import {
  ExaminerAllocationChart,
  PacketUploadsChart,
  ValuationProgressDonut,
} from '../../components/charts/DvsCharts';
import AlertBanner from '../../components/common/AlertBanner';
import {
  AcademicCapIcon,
  BookOpenIcon,
  ChartBarIcon,
  ClipboardCheckIcon,
  UploadCloudIcon,
  UsersIcon,
} from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';

function StatCard({ label, value, subtext, to, icon: Icon, tone = 'slate' }) {
  const iconTone = {
    teal: 'bg-teal-50 text-[#0F766E] ring-teal-200/70',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200/70',
    slate: 'bg-slate-100 text-slate-700 ring-slate-200/70',
  };

  const content = (
    <div className="group flex h-full flex-col justify-between rounded-2xl border border-[#E5EAE8] bg-white p-5 shadow-xs transition-all duration-150 hover:border-teal-300/80 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            {value ?? 0}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${
              iconTone[tone] || iconTone.slate
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtext && <p className="mt-3 text-xs text-slate-500">{subtext}</p>}
    </div>
  );

  return to ? <Link to={to}>{content}</Link> : content;
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchReportsOverview();
      setData(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const summary = data?.summary || {};
  const packets = data?.packet_status || [];
  const examiners = data?.examiner_allocation || [];
  const recentActivity = data?.recent_activity || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examination Dashboard"
        subtitle="Live operational overview across students, staff, courses, script uploads, and examiner valuation."
        actions={
          <>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link
              to="/upload-scripts"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#182026] px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              <UploadCloudIcon className="h-4 w-4" />
              Upload Scripts
            </Link>
          </>
        }
      />

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {/* 8 Summary KPI Cards */}
      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-2xl border border-[#E5EAE8] bg-white p-5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Students"
            value={summary.total_students}
            subtext="Registered in Student Master"
            to="/students"
            icon={AcademicCapIcon}
            tone="slate"
          />
          <StatCard
            label="Total Staff"
            value={summary.total_staff}
            subtext="Registered examiners in Staff Master"
            to="/staff"
            icon={UsersIcon}
            tone="teal"
          />
          <StatCard
            label="Total Courses"
            value={summary.total_courses}
            subtext="Configured academic courses"
            to="/courses"
            icon={BookOpenIcon}
            tone="slate"
          />
          <StatCard
            label="Total Packets"
            value={summary.total_packets}
            subtext={`${summary.total_expected_scripts ?? 0} expected script slots`}
            to="/courses?tab=packets"
            icon={ChartBarIcon}
            tone="teal"
          />
          <StatCard
            label="Uploaded Answer Scripts"
            value={summary.total_uploaded_scripts}
            subtext={`Out of ${summary.total_expected_scripts ?? 0} total expected`}
            to="/upload-scripts"
            icon={UploadCloudIcon}
            tone="emerald"
          />
          <StatCard
            label="Pending Uploads"
            value={summary.pending_script_uploads}
            subtext="Remaining scripts awaiting PDF upload"
            to="/upload-scripts"
            icon={UploadCloudIcon}
            tone="amber"
          />
          <StatCard
            label="Assigned Scripts"
            value={summary.assigned_scripts}
            subtext="Actively allocated to examiners"
            to="/assign-scripts"
            icon={ClipboardCheckIcon}
            tone="emerald"
          />
          <StatCard
            label="Unassigned Scripts"
            value={summary.unassigned_scripts}
            subtext="Uploaded scripts ready for assignment"
            to="/assign-scripts"
            icon={ClipboardCheckIcon}
            tone="amber"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Packet-wise Uploads & Allocation</h2>
              <p className="text-xs text-slate-500">
                Comparison of expected, uploaded, and assigned scripts per packet
              </p>
            </div>
            <Link to="/reports" className="text-xs font-semibold text-[#0F766E] hover:underline">
              Full Report →
            </Link>
          </div>
          <PacketUploadsChart packets={packets} />
        </div>

        <div className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Overall Valuation Progress</h2>
            <p className="text-xs text-slate-500">
              Evaluation lifecycle breakdown across uploaded answer scripts
            </p>
          </div>
          <ValuationProgressDonut summary={summary} />
        </div>
      </div>

      {/* Bottom Row: Examiner Allocation + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Examiner-wise Script Allocation</h2>
              <p className="text-xs text-slate-500">
                Active workload distribution by Staff Master examiner
              </p>
            </div>
            <Link to="/assign-scripts" className="text-xs font-semibold text-[#0F766E] hover:underline">
              Assign Scripts →
            </Link>
          </div>
          <ExaminerAllocationChart examiners={examiners} />
        </div>

        <div className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Audit Activity</h2>
            <p className="text-xs text-slate-500">
              Latest script upload, assignment, and valuation events from the database
            </p>
          </div>
          {recentActivity.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
              No script upload or assignment events recorded yet.
            </div>
          ) : (
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        label={item.action}
                        tone={
                          item.action === 'SUBMITTED'
                            ? 'emerald'
                            : item.action === 'ASSIGNED'
                            ? 'teal'
                            : 'slate'
                        }
                      />
                      <span className="font-semibold text-slate-900">
                        {item.register_number}
                      </span>
                      <span className="text-slate-400">• {item.packet_number}</span>
                    </div>
                    <p className="truncate text-slate-600">{item.remarks}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {item.performed_by}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
