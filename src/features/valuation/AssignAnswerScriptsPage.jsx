import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import { listStaff } from '../../api/staff';
import {
  assignScripts,
  getEligibleForExaminer,
  listAssignmentHistory,
  openAnswerScriptPdfInNewTab,
  unassignScript,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import {
  ClipboardCheckIcon,
  EyeIcon,
  SearchIcon,
} from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import SearchableSelect from '../../components/common/SearchableSelect';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

export default function AssignAnswerScriptsPage() {
  const toast = useToast();
  const [viewTab, setViewTab] = useState('assign'); // 'assign' | 'history'
  const [staffList, setStaffList] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');

  const [examinerInfo, setExaminerInfo] = useState(null);
  const [deptPackets, setDeptPackets] = useState([]);
  const [eligibleScripts, setEligibleScripts] = useState([]);
  const [loadingEligible, setLoadingEligible] = useState(false);

  const [assignOption, setAssignOption] = useState('PACKET'); // 'PACKET' | 'SELECTED'
  const [selectedPacketId, setSelectedPacketId] = useState('');
  const [scriptSearch, setScriptSearch] = useState('');
  const [scriptAvailabilityFilter, setScriptAvailabilityFilter] = useState('ALL'); // 'ALL' | 'UNASSIGNED' | 'ASSIGNED' | 'UNAVAILABLE'
  const [selectedScriptIds, setSelectedScriptIds] = useState([]);
  const [remarks, setRemarks] = useState('');

  const [confirmAssignOpen, setConfirmAssignOpen] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [banner, setBanner] = useState(null);

  const [unassignTarget, setUnassignTarget] = useState(null);
  const [unassigning, setUnassigning] = useState(false);

  const [historyRows, setHistoryRows] = useState([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyActiveFilter, setHistoryActiveFilter] = useState('');
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadStaffOptions = useCallback(async () => {
    try {
      const data = await listStaff({ all: 'true' });
      setStaffList(data?.results || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load Staff Master list.'));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadEligibleData = useCallback(async (staffIdentifier, packetId = '') => {
    if (!staffIdentifier) {
      setExaminerInfo(null);
      setDeptPackets([]);
      setEligibleScripts([]);
      return;
    }
    setLoadingEligible(true);
    try {
      const data = await getEligibleForExaminer(staffIdentifier, packetId);
      setExaminerInfo(data.examiner);
      setDeptPackets(data.packets || []);
      setEligibleScripts(data.scripts || []);
    } catch (err) {
      setExaminerInfo(null);
      setDeptPackets([]);
      setEligibleScripts([]);
      toast.error(extractApiError(err, 'Failed to load eligible scripts for selected examiner.'));
    } finally {
      setLoadingEligible(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await listAssignmentHistory({
        page: historyPage,
        is_active: historyActiveFilter || undefined,
      });
      setHistoryRows(data?.results || []);
      setHistoryCount(data?.count || 0);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load assignment history.'));
    } finally {
      setHistoryLoading(false);
    }
  }, [historyPage, historyActiveFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadStaffOptions();
  }, [loadStaffOptions]);

  useEffect(() => {
    setSelectedPacketId('');
    setSelectedScriptIds([]);
    if (selectedStaffId) {
      loadEligibleData(selectedStaffId, '');
    } else {
      setExaminerInfo(null);
      setDeptPackets([]);
      setEligibleScripts([]);
    }
  }, [selectedStaffId, loadEligibleData]);

  useEffect(() => {
    setSelectedScriptIds([]);
    if (selectedStaffId) {
      loadEligibleData(selectedStaffId, selectedPacketId);
    }
  }, [selectedPacketId, selectedStaffId, loadEligibleData]);

  useEffect(() => {
    if (viewTab === 'history') {
      loadHistory();
    }
  }, [viewTab, loadHistory]);

  const selectedPacketObj = deptPackets.find((p) => String(p.id) === String(selectedPacketId));

  // Filter scripts cleanly by search and availability state
  const filteredScripts = eligibleScripts.filter((s) => {
    const q = scriptSearch.trim().toLowerCase();
    if (q) {
      const matches =
        s.register_number.toLowerCase().includes(q) ||
        s.packet_number.toLowerCase().includes(q) ||
        s.course_code.toLowerCase().includes(q) ||
        (s.active_assignment?.staff_name || '').toLowerCase().includes(q);
      if (!matches) return false;
    }

    const isUnavailable = s.evaluation_status === 'SUBMITTED';
    if (scriptAvailabilityFilter === 'UNASSIGNED') return !s.is_assigned && !isUnavailable;
    if (scriptAvailabilityFilter === 'ASSIGNED') return s.is_assigned && !isUnavailable;
    if (scriptAvailabilityFilter === 'UNAVAILABLE') return isUnavailable;
    return true;
  });

  const selectableScripts = filteredScripts.filter(
    (s) => !s.is_assigned && s.evaluation_status !== 'SUBMITTED'
  );

  const handleAssignConfirmed = async () => {
    if (!examinerInfo || !selectedPacketId) return;
    setConfirmAssignOpen(false);
    setAssigning(true);
    setBanner(null);

    try {
      const payload = {
        staff_id: examinerInfo.id,
        packet_id: Number(selectedPacketId),
        mode: assignOption,
        script_ids: assignOption === 'SELECTED' ? selectedScriptIds : [],
        remarks,
      };
      const res = await assignScripts(payload);
      setBanner({
        type: 'success',
        title: `Assignment Confirmed (${res.assigned_count} script${res.assigned_count === 1 ? '' : 's'} assigned)`,
        message: res.message,
      });
      toast.success(res.message, 'Scripts Assigned');
      setRemarks('');
      setSelectedScriptIds([]);
      await Promise.all([
        loadEligibleData(selectedStaffId, selectedPacketId),
        loadStaffOptions(),
      ]);
    } catch (err) {
      const msg = extractApiError(err, 'Unable to assign answer scripts.');
      setBanner({ type: 'error', title: 'Assignment Failed', message: msg });
      toast.error(msg);
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassign = async () => {
    if (!unassignTarget) return;
    setUnassigning(true);
    try {
      await unassignScript(unassignTarget.assignmentId, 'Unassigned by administrator');
      const msg = `Unassigned script '${unassignTarget.registerNumber}' (assignment history preserved).`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setUnassignTarget(null);
      if (viewTab === 'history') {
        await loadHistory();
      } else if (selectedStaffId) {
        await Promise.all([
          loadEligibleData(selectedStaffId, selectedPacketId),
          loadStaffOptions(),
        ]);
      }
    } catch (err) {
      const msg = extractApiError(err, 'Unable to unassign script.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setUnassignTarget(null);
    } finally {
      setUnassigning(false);
    }
  };

  const scriptColumns = [
    {
      key: 'register_number',
      label: 'Register Number',
      render: (r) => <span className="font-semibold text-slate-900">{r.register_number}</span>,
    },
    {
      key: 'packet_number',
      label: 'Packet Number',
      render: (r) => <span className="font-semibold text-[#0F766E]">{r.packet_number}</span>,
    },
    {
      key: 'course_code',
      label: 'Course',
      render: (r) => (
        <span>
          {r.course_code} <span className="text-xs text-slate-500">({r.department_code})</span>
        </span>
      ),
    },
    {
      key: 'availability',
      label: 'Script Status',
      render: (r) => {
        if (r.evaluation_status === 'SUBMITTED') {
          return <StatusBadge label="Unavailable (Submitted)" tone="slate" />;
        }
        if (r.is_assigned) {
          return (
            <div className="space-y-0.5">
              <StatusBadge
                label={`Assigned: ${r.active_assignment?.staff_id}`}
                tone="emerald"
              />
              <p className="text-[11px] text-slate-500">{r.active_assignment?.staff_name}</p>
            </div>
          );
        }
        return <StatusBadge label="Unassigned (Available)" tone="amber" />;
      },
    },
    {
      key: 'evaluation_status',
      label: 'Evaluation',
      render: (r) => (
        <StatusBadge
          label={r.evaluation_status}
          tone={
            r.evaluation_status === 'SUBMITTED'
              ? 'emerald'
              : r.evaluation_status === 'IN_PROGRESS'
              ? 'teal'
              : 'slate'
          }
        />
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
            onClick={async () => {
              try {
                await openAnswerScriptPdfInNewTab(
                  r.id,
                  `Answer Script: ${r.register_number} (${r.packet_number})`
                );
              } catch (err) {
                toast.error(extractApiError(err, 'Unable to open answer script PDF in a new tab.'));
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
            View PDF
          </button>
          {r.is_assigned && r.evaluation_status !== 'SUBMITTED' && (
            <button
              type="button"
              onClick={() =>
                setUnassignTarget({
                  assignmentId: r.active_assignment.id,
                  registerNumber: r.register_number,
                })
              }
              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              Unassign
            </button>
          )}
        </div>
      ),
    },
  ];

  const historyColumns = [
    {
      key: 'register_number',
      label: 'Register Number',
      render: (r) => <span className="font-semibold text-slate-900">{r.register_number}</span>,
    },
    { key: 'packet_number', label: 'Packet' },
    { key: 'course_code', label: 'Course' },
    {
      key: 'staff_id',
      label: 'Examiner',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">
            {r.staff_id} — {r.staff_name}
          </p>
          <p className="text-xs text-slate-500">{r.department_code}</p>
        </div>
      ),
    },
    {
      key: 'assignment_mode',
      label: 'Mode',
      render: (r) => <StatusBadge label={r.assignment_mode} tone="slate" />,
    },
    {
      key: 'is_active',
      label: 'State',
      render: (r) => (
        <StatusBadge
          label={r.is_active ? 'Active' : 'Unassigned'}
          tone={r.is_active ? 'emerald' : 'slate'}
        />
      ),
    },
    {
      key: 'assigned_date',
      label: 'Assigned',
      render: (r) => (
        <div className="text-xs text-slate-600">
          <p>{r.assigned_date}</p>
          {r.assigned_by_username && <p>by {r.assigned_by_username}</p>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (r) =>
        r.is_active && r.evaluation_status !== 'SUBMITTED' ? (
          <button
            type="button"
            onClick={() =>
              setUnassignTarget({
                assignmentId: r.id,
                registerNumber: r.register_number,
              })
            }
            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
          >
            Unassign
          </button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  const pendingAssignCount =
    assignOption === 'PACKET' ? selectedPacketObj?.unassigned_count || 0 : selectedScriptIds.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assign Answer Scripts"
        subtitle="Select an examiner from Staff Master to view department-matched scripts and allocate whole packets or selected scripts."
        actions={
          <div className="inline-flex rounded-xl border border-[#E5EAE8] bg-white p-1 shadow-xs">
            {[
              { key: 'assign', label: 'Assign Scripts' },
              { key: 'history', label: 'Assignment History' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setViewTab(t.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  viewTab === t.key
                    ? 'bg-[#0F766E] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {banner && (
        <AlertBanner
          type={banner.type}
          title={banner.title}
          message={banner.message}
          onClose={() => setBanner(null)}
        />
      )}

      {viewTab === 'assign' ? (
        <>
          {/* Step 1: Examiner Staff ID Filter */}
          <div className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs">
            <h2 className="text-sm font-bold tracking-wide text-slate-800 uppercase">
              1. Select Examiner (Staff Master)
            </h2>

            <div className="mt-4 max-w-2xl">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Examiner Staff ID <span className="text-rose-600">*</span>
              </label>
              <SearchableSelect
                placeholder="Search and select Staff ID from Staff Master..."
                searchPlaceholder="Search Staff ID, Name, or Department..."
                value={selectedStaffId}
                onChange={(val) => setSelectedStaffId(val)}
                options={staffList.map((st) => ({
                  value: String(st.id),
                  label: `${st.staff_id} — ${st.staff_name}`,
                  sublabel: `${st.assigned_scripts_count ?? 0} currently assigned`,
                  badge: st.department_code,
                }))}
              />
            </div>

            {examinerInfo && (
              <div className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-teal-200 bg-teal-50/50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-medium text-teal-800">Staff ID</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">{examinerInfo.staff_id}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-teal-800">Examiner Name</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">{examinerInfo.staff_name}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-teal-800">Department Scope</p>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge label={examinerInfo.department_code} tone="emerald" />
                    <span className="text-xs text-teal-900">
                      Only {examinerInfo.department_code} scripts shown
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Assignment Mode & Eligible Department Scripts */}
          {examinerInfo && (
            <div className="space-y-5 rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    2. Choose Assignment Mode & Packet
                  </h2>
                  <p className="text-xs text-slate-500">
                    Assign an entire packet or divide specific scripts among multiple examiners.
                  </p>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                  {[
                    { key: 'PACKET', label: 'Option A: Assign Entire Packet' },
                    { key: 'SELECTED', label: 'Option B: Assign Selected Scripts' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setAssignOption(opt.key);
                        setSelectedScriptIds([]);
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        assignOption === opt.key
                          ? 'bg-[#0F766E] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Packet ({examinerInfo.department_code} Department){' '}
                    <span className="text-rose-600">*</span>
                  </label>
                  <SearchableSelect
                    placeholder={
                      deptPackets.length === 0
                        ? `No uploaded scripts in ${examinerInfo.department_code}`
                        : 'Select Packet Number...'
                    }
                    searchPlaceholder="Search packet number..."
                    value={selectedPacketId}
                    onChange={(val) => setSelectedPacketId(val)}
                    options={deptPackets.map((p) => ({
                      value: String(p.id),
                      label: `${p.packet_number} — ${p.course_code}`,
                      sublabel: `${p.unassigned_count} unassigned / ${p.uploaded_count} uploaded`,
                      badge: p.department_code,
                    }))}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Assignment Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional notes for assignment audit history"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#0F766E]"
                  />
                </div>
              </div>

              {/* Filter & Search Bar for Department Scripts */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={scriptSearch}
                    onChange={(e) => setScriptSearch(e.target.value)}
                    placeholder="Filter scripts by Register Number, Packet, or Examiner..."
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-xs outline-none focus:border-[#0F766E]"
                  />
                </div>

                <select
                  value={scriptAvailabilityFilter}
                  onChange={(e) => setScriptAvailabilityFilter(e.target.value)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#0F766E]"
                >
                  <option value="ALL">All Scripts ({eligibleScripts.length})</option>
                  <option value="UNASSIGNED">Unassigned (Available)</option>
                  <option value="ASSIGNED">Already Assigned</option>
                  <option value="UNAVAILABLE">Unavailable (Submitted)</option>
                </select>

                {assignOption === 'SELECTED' && selectedPacketId && (
                  <button
                    type="button"
                    disabled={selectableScripts.length === 0}
                    onClick={() => {
                      const allSel =
                        selectableScripts.length > 0 &&
                        selectableScripts.every((s) => selectedScriptIds.includes(s.id));
                      setSelectedScriptIds(allSel ? [] : selectableScripts.map((s) => s.id));
                    }}
                    className="h-9 shrink-0 rounded-lg border border-[#0F766E] bg-white px-3 text-xs font-semibold text-[#0F766E] hover:bg-teal-50 disabled:opacity-40"
                  >
                    {selectableScripts.length > 0 &&
                    selectableScripts.every((s) => selectedScriptIds.includes(s.id))
                      ? 'Unselect All Available'
                      : `Select All Available (${selectableScripts.length})`}
                  </button>
                )}
              </div>

              {/* Action Bar */}
              {selectedPacketObj && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge label={`Packet: ${selectedPacketObj.packet_number}`} tone="slate" />
                    <StatusBadge
                      label={`Uploaded: ${selectedPacketObj.uploaded_count}`}
                      tone="teal"
                    />
                    <StatusBadge
                      label={`Assigned: ${selectedPacketObj.assigned_count}`}
                      tone="emerald"
                    />
                    <StatusBadge
                      label={`Unassigned: ${selectedPacketObj.unassigned_count}`}
                      tone="amber"
                    />
                    {assignOption === 'SELECTED' && (
                      <StatusBadge
                        label={`Selected: ${selectedScriptIds.length}`}
                        tone="teal"
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={assigning || pendingAssignCount === 0}
                    onClick={() => setConfirmAssignOpen(true)}
                    className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#182026] px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ClipboardCheckIcon className="h-4 w-4" />
                    {assignOption === 'PACKET'
                      ? `Assign Entire Packet (${pendingAssignCount})`
                      : `Assign Selected Scripts (${selectedScriptIds.length})`}
                  </button>
                </div>
              )}

              {assignOption === 'SELECTED' && !selectedPacketId && deptPackets.length > 0 && (
                <AlertBanner
                  type="info"
                  message="Select a packet above to enable checkbox selection and assign individual scripts."
                />
              )}

              <DataTable
                columns={scriptColumns}
                rows={filteredScripts}
                loading={loadingEligible}
                selectable={assignOption === 'SELECTED' && Boolean(selectedPacketId)}
                selectedIds={selectedScriptIds}
                onSelectionChange={setSelectedScriptIds}
                isRowSelectable={(r) => !r.is_assigned && r.evaluation_status !== 'SUBMITTED'}
                emptyTitle={`No matching scripts in ${examinerInfo.department_code}`}
                emptyDescription="Upload answer script PDFs for a packet in this department or adjust filters."
              />
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-[#E5EAE8] bg-white p-4 shadow-xs">
            <span className="text-sm font-semibold text-slate-800">
              Script Assignment Audit History
            </span>
            <select
              value={historyActiveFilter}
              onChange={(e) => {
                setHistoryPage(1);
                setHistoryActiveFilter(e.target.value);
              }}
              className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
            >
              <option value="">All Assignments</option>
              <option value="true">Active Only</option>
              <option value="false">Unassigned / Historical</option>
            </select>
          </div>

          <DataTable
            columns={historyColumns}
            rows={historyRows}
            loading={historyLoading}
            page={historyPage}
            totalCount={historyCount}
            onPageChange={setHistoryPage}
            emptyTitle="No assignment history yet"
            emptyDescription="Assigned and unassigned script allocations will appear here."
          />
        </div>
      )}

      <ConfirmModal
        open={confirmAssignOpen}
        onClose={() => setConfirmAssignOpen(false)}
        onConfirm={handleAssignConfirmed}
        loading={assigning}
        title="Confirm Answer Script Assignment"
        message={
          examinerInfo && selectedPacketObj
            ? `Assign ${pendingAssignCount} answer script(s) from Packet '${selectedPacketObj.packet_number}' (${selectedPacketObj.course_code}) to Examiner '${examinerInfo.staff_id} - ${examinerInfo.staff_name}' (${examinerInfo.department_code})?`
            : ''
        }
        confirmLabel="Confirm Assignment"
      />

      <ConfirmModal
        open={Boolean(unassignTarget)}
        onClose={() => setUnassignTarget(null)}
        onConfirm={handleUnassign}
        danger
        loading={unassigning}
        title="Unassign Answer Script"
        message={
          unassignTarget
            ? `Unassign script '${unassignTarget.registerNumber}' from its current examiner? History will be preserved so it can be reassigned.`
            : ''
        }
        confirmLabel="Unassign Script"
      />
    </div>
  );
}
