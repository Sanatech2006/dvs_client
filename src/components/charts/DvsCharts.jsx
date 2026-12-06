import { useState } from 'react';

export function PacketUploadsChart({ packets = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const items = packets.slice(0, 10);

  if (items.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
        No packet records available yet to plot upload status.
      </div>
    );
  }

  const maxVal = Math.max(
    ...items.map((p) => Math.max(p.expected_scripts || 0, p.uploaded_scripts || 0, 1))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
            Expected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" />
            Uploaded
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            Assigned
          </span>
        </div>
        {packets.length > 10 && (
          <span className="text-[11px] text-slate-400">Showing top 10 packets</span>
        )}
      </div>

      <div className="relative h-56 overflow-x-auto pt-4">
        <div className="flex h-full min-w-[280px] items-end justify-around gap-2.5 border-b border-slate-200 pb-7">
          {items.map((pkt, idx) => {
            const expH = Math.round(((pkt.expected_scripts || 0) / maxVal) * 140);
            const upH = Math.round(((pkt.uploaded_scripts || 0) / maxVal) * 140);
            const asgH = Math.round(((pkt.assigned_scripts || 0) / maxVal) * 140);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={pkt.id}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative flex flex-1 flex-col items-center"
              >
                {isHovered && (
                  <div className="pointer-events-none absolute -top-12 z-20 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-[11px] text-white shadow-lg">
                    <p className="font-semibold">
                      {pkt.packet_number} ({pkt.course_code})
                    </p>
                    <p className="text-slate-300">
                      Exp: {pkt.expected_scripts} • Up: {pkt.uploaded_scripts} • Asg:{' '}
                      {pkt.assigned_scripts}
                    </p>
                  </div>
                )}

                <div className="flex items-end gap-1">
                  <div
                    style={{ height: `${Math.max(expH, 4)}px` }}
                    className="w-3 rounded-t-md bg-slate-200 transition-all duration-300"
                  />
                  <div
                    style={{ height: `${Math.max(upH, pkt.uploaded_scripts > 0 ? 6 : 2)}px` }}
                    className="w-3 rounded-t-md bg-[#0F766E] transition-all duration-300"
                  />
                  <div
                    style={{ height: `${Math.max(asgH, pkt.assigned_scripts > 0 ? 6 : 2)}px` }}
                    className="w-3 rounded-t-md bg-emerald-400 transition-all duration-300"
                  />
                </div>
                <span className="mt-2 max-w-[74px] truncate text-[11px] font-medium text-slate-600">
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
  const items = examiners.slice(0, 8);
  if (items.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
        No examiners in Staff Master yet.
      </div>
    );
  }

  const maxTotal = Math.max(...items.map((e) => e.total_assigned || 0), 1);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#0F766E]" />
          Submitted
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-teal-400" />
          In Progress
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-300" />
          Pending
        </span>
      </div>

      <div className="space-y-3">
        {items.map((ex) => {
          const total = ex.total_assigned || 0;
          const subPct = (ex.submitted_count / maxTotal) * 100;
          const progPct = (ex.in_progress_count / maxTotal) * 100;
          const pendPct = (ex.pending_count / maxTotal) * 100;

          return (
            <div key={ex.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="min-w-0 truncate">
                  <span className="font-semibold text-slate-800">{ex.staff_id}</span>
                  <span className="ml-1.5 text-slate-500">
                    {ex.staff_name} ({ex.department_code})
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-slate-700 tabular-nums">
                  {total} script{total === 1 ? '' : 's'}
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                {subPct > 0 && (
                  <div
                    style={{ width: `${subPct}%` }}
                    title={`Submitted: ${ex.submitted_count}`}
                    className="bg-[#0F766E] transition-all duration-300"
                  />
                )}
                {progPct > 0 && (
                  <div
                    style={{ width: `${progPct}%` }}
                    title={`In Progress: ${ex.in_progress_count}`}
                    className="bg-teal-400 transition-all duration-300"
                  />
                )}
                {pendPct > 0 && (
                  <div
                    style={{ width: `${pendPct}%` }}
                    title={`Pending: ${ex.pending_count}`}
                    className="bg-amber-300 transition-all duration-300"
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

  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const subLen = total > 0 ? (submitted / total) * circumference : 0;
  const progLen = total > 0 ? (inProgress / total) * circumference : 0;
  const pendLen = total > 0 ? (pending / total) * circumference : 0;

  const completionPct = total > 0 ? Math.round((submitted / total) * 100) : 0;

  return (
    <div className={`flex flex-col items-center gap-5 ${stacked ? '' : 'sm:flex-row'}`}>
      <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 130 130">
          <circle
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke="#EEF2F1"
            strokeWidth="14"
          />
          {total > 0 && (
            <>
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="#0F766E"
                strokeWidth="14"
                strokeDasharray={`${subLen} ${circumference}`}
                strokeDashoffset={0}
              />
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="#2DD4BF"
                strokeWidth="14"
                strokeDasharray={`${progLen} ${circumference}`}
                strokeDashoffset={-subLen}
              />
              <circle
                cx="65"
                cy="65"
                r={radius}
                fill="none"
                stroke="#FCD34D"
                strokeWidth="14"
                strokeDasharray={`${pendLen} ${circumference}`}
                strokeDashoffset={-(subLen + progLen)}
              />
            </>
          )}
        </svg>
        <div className="absolute text-center">
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{completionPct}%</p>
          <p className="text-[11px] font-medium text-slate-500">Evaluated</p>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2.5 text-xs">
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <span className="flex items-center gap-2 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0F766E]" />
            Submitted
          </span>
          <span className="font-bold text-slate-900 tabular-nums">{submitted}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <span className="flex items-center gap-2 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
            In Progress
          </span>
          <span className="font-bold text-slate-900 tabular-nums">{inProgress}</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2">
          <span className="flex items-center gap-2 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
            Pending Evaluation
          </span>
          <span className="font-bold text-slate-900 tabular-nums">{pending}</span>
        </div>
      </div>
    </div>
  );
}
