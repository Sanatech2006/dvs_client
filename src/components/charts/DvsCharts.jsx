import { useState } from 'react';

export function PacketUploadsChart({ packets = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const items = packets.slice(0, 10);

  if (items.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#DFE3EE] bg-[#F7F8FC] text-xs text-[#646A7B]">
        No packet records available yet to plot upload status.
      </div>
    );
  }

  const maxVal = Math.max(
    ...items.map((p) => Math.max(p.expected_scripts || 0, p.uploaded_scripts || 0, 1))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E6472]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DCE2F0]" />
            Total Scripts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3E38F5]" />
            Uploaded
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
            Assigned
          </span>
        </div>
        {packets.length > 10 && (
          <span className="text-[11px] font-medium text-[#9298AA]">Showing top 10 packets</span>
        )}
      </div>

      <div className="relative h-56 overflow-x-auto pt-6">
        {/* Clean horizontal dashed reference lines */}
        <div className="pointer-events-none absolute inset-x-0 top-6 bottom-7 flex flex-col justify-between">
          <div className="border-b border-dashed border-[#ECEEF4]" />
          <div className="border-b border-dashed border-[#ECEEF4]" />
          <div className="border-b border-dashed border-[#ECEEF4]" />
          <div className="border-b border-[#EAECEF]" />
        </div>

        <div className="relative flex h-full min-w-[280px] items-end justify-around gap-3 pb-7">
          {items.map((pkt, idx) => {
            const expH = Math.round(((pkt.expected_scripts || 0) / maxVal) * 136);
            const upH = Math.round(((pkt.uploaded_scripts || 0) / maxVal) * 136);
            const asgH = Math.round(((pkt.assigned_scripts || 0) / maxVal) * 136);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={pkt.id}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative flex flex-1 flex-col items-center"
              >
                {isHovered && (
                  <div className="pointer-events-none absolute -top-12 z-20 whitespace-nowrap rounded-xl bg-[#12131A] px-3 py-1.5 text-[11px] text-white shadow-lg">
                    <p className="font-semibold">
                      {pkt.packet_number} ({pkt.course_code})
                    </p>
                    <p className="text-[#CBD1E0]">
                      Total: {pkt.expected_scripts} • Up: {pkt.uploaded_scripts} • Asg:{' '}
                      {pkt.assigned_scripts}
                    </p>
                  </div>
                )}

                <div className="flex items-end gap-1.5">
                  <div
                    style={{ height: `${Math.max(expH, 4)}px` }}
                    className="w-2.5 rounded-full bg-[#DCE2F0] transition-all duration-300"
                  />
                  <div
                    style={{ height: `${Math.max(upH, pkt.uploaded_scripts > 0 ? 6 : 3)}px` }}
                    className="w-2.5 rounded-full bg-[#3E38F5] transition-all duration-300"
                  />
                  <div
                    style={{ height: `${Math.max(asgH, pkt.assigned_scripts > 0 ? 6 : 3)}px` }}
                    className="w-2.5 rounded-full bg-[#F43F5E] transition-all duration-300"
                  />
                </div>
                <span className="mt-2 max-w-[76px] truncate text-[11px] font-medium text-[#646A7B]">
                  {pkt.packet_number}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ExaminerAllocationChart({ examiners = [] }) {
  const items = examiners.filter((e) => (e.total_assigned || 0) > 0).slice(0, 8);
  if (items.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#DFE3EE] bg-[#F7F8FC] text-xs text-[#646A7B]">
        No examiners have actively allocated scripts yet.
      </div>
    );
  }

  const maxTotal = Math.max(...items.map((e) => e.total_assigned || 0), 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-[#5E6472]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
          Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
          In Progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
          Pending
        </span>
      </div>

      <div className="space-y-3.5">
        {items.map((ex) => {
          const total = ex.total_assigned || 0;
          const subPct = (ex.submitted_count / maxTotal) * 100;
          const progPct = (ex.in_progress_count / maxTotal) * 100;
          const pendPct = (ex.pending_count / maxTotal) * 100;

          return (
            <div key={ex.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 truncate">
                  <span className="font-semibold text-[#12131A]">{ex.staff_id}</span>
                  <span className="ml-1.5 text-[#646A7B]">
                    {ex.staff_name} ({ex.department_code})
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-[#12131A] tabular-nums">
                  {total} script{total === 1 ? '' : 's'}
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#EFF1F8]">
                {subPct > 0 && (
                  <div
                    style={{ width: `${subPct}%` }}
                    title={`Completed: ${ex.submitted_count}`}
                    className="bg-[#16A34A] transition-all duration-300"
                  />
                )}
                {progPct > 0 && (
                  <div
                    style={{ width: `${progPct}%` }}
                    title={`In Progress: ${ex.in_progress_count}`}
                    className="bg-[#2563EB] transition-all duration-300"
                  />
                )}
                {pendPct > 0 && (
                  <div
                    style={{ width: `${pendPct}%` }}
                    title={`Pending: ${ex.pending_count}`}
                    className="bg-[#DC2626] transition-all duration-300"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ValuationProgressDonut({ summary = {}, stacked = false }) {
  const submitted = summary.submitted_evaluation || 0;
  const inProgress = summary.in_progress_evaluation || 0;
  const pending = summary.pending_evaluation || 0;
  const total = submitted + inProgress + pending;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  const subLen = total > 0 ? (submitted / total) * circumference : 0;
  const progLen = total > 0 ? (inProgress / total) * circumference : 0;
  const pendLen = total > 0 ? (pending / total) * circumference : 0;

  const completionPct = total > 0 ? Math.round((submitted / total) * 100) : 0;

  return (
    <div className={`flex w-full flex-col items-center gap-6 ${stacked ? '' : 'sm:flex-row sm:gap-8'}`}>
      <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 130 130">
          <circle
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke="#EFF1F8"
            strokeWidth="15"
          />
          {total > 0 && (
            <>
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="#16A34A"
                strokeWidth="15"
                strokeDasharray={`${subLen} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="#2563EB"
                strokeWidth="15"
                strokeDasharray={`${progLen} ${circumference}`}
                strokeDashoffset={-subLen}
              />
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="#DC2626"
                strokeWidth="15"
                strokeDasharray={`${pendLen} ${circumference}`}
                strokeDashoffset={-(subLen + progLen)}
              />
            </>
          )}
        </svg>
        <div className="absolute text-center">
          <p className="text-2xl font-bold text-[#12131A] tabular-nums">{completionPct}%</p>
          <p className="text-[11px] font-medium text-[#646A7B]">Completed</p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#3E38F5] tabular-nums">
            {total} Total
          </p>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5 text-xs">
        <div className="flex items-center justify-between rounded-xl border border-[#DCE3FF] bg-[#EEF2FF] px-4 py-2.5">
          <span className="flex items-center gap-2 font-semibold text-[#12131A]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3E38F5]" />
            Total Scripts
          </span>
          <span className="text-sm font-bold text-[#3E38F5] tabular-nums">{total}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5">
          <span className="flex items-center gap-2 font-semibold text-[#15803D]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
            Completed
          </span>
          <span className="font-bold text-[#15803D] tabular-nums">{submitted}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5">
          <span className="flex items-center gap-2 font-semibold text-[#1D4ED8]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            In Progress
          </span>
          <span className="font-bold text-[#1D4ED8] tabular-nums">{inProgress}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5">
          <span className="flex items-center gap-2 font-semibold text-[#B91C1C]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            Pending
          </span>
          <span className="font-bold text-[#B91C1C] tabular-nums">{pending}</span>
        </div>
      </div>
    </div>
  );
}
