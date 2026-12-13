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
  HomeIcon,
  UploadCloudIcon,
  UsersIcon,
} from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';

const SPARKLINE_PATHS = {
  indigo: 'M2 24 C 14 22, 20 12, 32 15 C 44 18, 52 7, 66 10 C 76 12, 84 4, 94 5',
  emerald: 'M2 25 C 16 20, 26 16, 38 14 C 50 12, 60 15, 72 8 C 82 4, 88 7, 94 4',
  amber: 'M2 16 C 14 14, 24 22, 36 18 C 48 14, 58 10, 70 15 C 82 20, 88 12, 94 11',
  slate: 'M2 21 C 14 17, 24 21, 36 14 C 48 8, 60 17, 72 12 C 82 8, 88 11, 94 9',
};

function StatCard({ label, value, subtext, to, icon: Icon, tone = 'slate', featured = false }) {
  const iconTone = {
    indigo: 'bg-[#EEF2FF] text-[#3E38F5] border-[#DCE3FF]',
    emerald: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    amber: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    slate: 'bg-[#F5F6FB] text-[#333747] border-[#E6E9F2]',
  };

  const sparkStroke = {
    indigo: '#3E38F5',
    emerald: '#10B981',
    amber: '#F59E0B',
    slate: '#8B5CF6',
  };

  const content = (
    <div
      className={`group flex h-full flex-col justify-between rounded-[20px] p-5 transition-all duration-150 ${
        featured
          ? 'dvs-brand-gradient text-white shadow-[0_18px_36px_-12px_rgba(62,56,245,0.42)] hover:brightness-105'
          : 'dvs-card border border-[#EAECEF] bg-white hover:border-[#CFD7F5] hover:shadow-[0_12px_28px_-8px_rgba(62,56,245,0.12)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`text-[11px] font-semibold tracking-wider uppercase ${
              featured ? 'text-white/80' : 'text-[#646A7B]'
            }`}
          >
            {label}
          </p>
          <p
            className={`mt-2 text-3xl font-bold tracking-tight tabular-nums ${
              featured ? 'text-white' : 'text-[#12131A]'
            }`}
          >
            {value ?? 0}
          </p>
        </div>

        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
              featured
                ? 'border-white/25 bg-white/15 text-white'
                : iconTone[tone] || iconTone.slate
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        {subtext ? (
          <p className={`text-xs leading-snug ${featured ? 'text-white/85' : 'text-[#646A7B]'}`}>
            {subtext}
          </p>
        ) : (
          <span />
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 96 28"
          className="h-7 w-20 shrink-0 opacity-85"
          fill="none"
        >
          <path
            d={SPARKLINE_PATHS[tone] || SPARKLINE_PATHS.slate}
            stroke={featured ? '#FFFFFF' : sparkStroke[tone] || sparkStroke.slate}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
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
  const examiners = (data?.examiner_allocation || []).filter((e) => (e.total_assigned || 0) > 0);
  const recentActivity = data?.recent_activity || [];

  const totalScripts = summary.total_expected_scripts ?? 0;
  const uploadedScripts = summary.total_uploaded_scripts ?? 0;
  const pendingUploads =
    summary.pending_script_uploads ?? Math.max(0, totalScripts - uploadedScripts);
  const assignedScripts = summary.assigned_scripts ?? 0;
  const unassignedScripts =
    summary.unassigned_scripts ?? Math.max(0, uploadedScripts - assignedScripts);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={HomeIcon}
        title="Examination Dashboard"
        subtitle="Live operational overview across students, staff, courses, script uploads, and examiner valuation."
        actions={
          <>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="dvs-btn-secondary h-10 rounded-full px-4 text-sm font-medium"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
            <Link
              to="/upload-scripts"
              className="dvs-btn-primary inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold"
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
            <div
              key={idx}
              className="dvs-card h-32 animate-pulse rounded-[20px] border border-[#EAECEF] bg-white p-5"
            />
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
            tone="indigo"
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
            subtext={`${totalScripts} Total Scripts`}
            to="/packets"
            icon={ChartBarIcon}
            tone="indigo"
          />
          <StatCard
            label="Uploaded Answer Scripts"
            value={uploadedScripts}
            subtext={`${uploadedScripts}/${totalScripts} Uploaded`}
            to="/upload-scripts"
            icon={UploadCloudIcon}
            tone="emerald"
            featured
          />
          <StatCard
            label="Pending Uploads"
            value={pendingUploads}
            subtext={`${pendingUploads}/${totalScripts} Pending`}
            to="/upload-scripts"
            icon={UploadCloudIcon}
            tone="amber"
          />
          <StatCard
            label="Assigned Scripts"
            value={assignedScripts}
            subtext={`${assignedScripts}/${uploadedScripts} Assigned`}
            to="/assign-scripts"
            icon={ClipboardCheckIcon}
            tone="emerald"
          />
          <StatCard
            label="Unassigned Scripts"
            value={unassignedScripts}
            subtext={`${unassignedScripts}/${uploadedScripts} Unassigned`}
            to="/assign-scripts"
            icon={ClipboardCheckIcon}
            tone="amber"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="dvs-card flex flex-col rounded-[24px] border border-[#EAECEF] bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#12131A]">Overall Valuation Progress</h2>
              <p className="text-xs text-[#646A7B]">
                Evaluation lifecycle breakdown across uploaded answer scripts
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#3E38F5] tabular-nums">
              Total Scripts: {(summary.submitted_evaluation || 0) + (summary.in_progress_evaluation || 0) + (summary.pending_evaluation || 0)}
            </span>
          </div>
          <div className="flex flex-1 items-center">
            <ValuationProgressDonut summary={summary} />
          </div>
        </div>

        <div className="dvs-card flex flex-col rounded-[24px] border border-[#EAECEF] bg-white p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#12131A]">Packet-wise Uploads & Allocation</h2>
              <p className="text-xs text-[#646A7B]">
                Comparison of total, uploaded, and assigned scripts per packet
              </p>
            </div>
            <Link
              to="/reports"
              className="shrink-0 rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#3E38F5] transition hover:bg-[#E0E7FF]"
            >
              Full Report →
            </Link>
          </div>
          <div className="flex-1">
            <PacketUploadsChart packets={packets} />
          </div>
        </div>
      </div>

      {/* Bottom Row: Examiner Allocation + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="dvs-card rounded-[24px] border border-[#EAECEF] bg-white p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#12131A]">Examiner-wise Script Allocation</h2>
              <p className="text-xs text-[#646A7B]">
                Active workload distribution by Staff Master examiner
              </p>
            </div>
            <Link
              to="/assign-scripts"
              className="rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-3 py-1 text-xs font-semibold text-[#3E38F5] transition hover:bg-[#E0E7FF]"
            >
              Assign Scripts →
            </Link>
          </div>
          <ExaminerAllocationChart examiners={examiners} />
        </div>

        <div className="dvs-card rounded-[24px] border border-[#EAECEF] bg-white p-6 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#12131A]">Recent Audit Activity</h2>
            <p className="text-xs text-[#646A7B]">
              Latest script upload, assignment, and valuation events from the database
            </p>
          </div>
          {recentActivity.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-2xl border border-dashed border-[#DFE3EE] bg-[#F7F8FC] text-xs text-[#646A7B]">
              No script upload or assignment events recorded yet.
            </div>
          ) : (
            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#EAECEF] bg-[#F7F8FC] p-3 text-xs"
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
                      <span className="font-semibold text-[#12131A]">
                        {item.register_number}
                      </span>
                      <span className="text-[#646A7B]">• {item.packet_number}</span>
                    </div>
                    <p className="truncate text-[#4A5060]">{item.remarks}</p>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[#646A7B]">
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
