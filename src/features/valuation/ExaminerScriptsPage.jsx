import { useCallback, useEffect, useRef, useState } from 'react';
import { extractApiError } from '../../api/client';
import {
  getExaminerScriptDetail,
  listExaminerScripts,
  openAnswerScriptPdfInNewTab,
  submitExaminerMarks,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import { EyeIcon, SearchIcon } from '../../components/common/Icons';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

function getQuestionMarkStatus(rawValue, question) {
  const raw = String(rawValue ?? '').trim();
  if (raw === '') {
    return {
      isInvalid: false,
      shortMessage: '',
      fullMessage: '',
      numericValue: null,
    };
  }
  if (!/^\d+$/.test(raw)) {
    return {
      isInvalid: true,
      shortMessage: 'Whole numbers only',
      fullMessage: `Marks for ${question.question_number} must be a whole number without decimal places.`,
      numericValue: null,
    };
  }
  const num = parseInt(raw, 10);
  const maxMarks = Number(question.marks_per_question);
  if (num < 0 || num > maxMarks) {
    return {
      isInvalid: true,
      shortMessage: `Exceeds max (${maxMarks})`,
      fullMessage: `Marks for ${question.question_number} (${num}) cannot exceed maximum (${maxMarks}).`,
      numericValue: num,
    };
  }
  return {
    isInvalid: false,
    shortMessage: '',
    fullMessage: '',
    numericValue: num,
  };
}

export default function ExaminerScriptsPage() {
  const toast = useToast();
  const marksInputRefs = useRef({});
  const [examiner, setExaminer] = useState(null);
  const [scripts, setScripts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState(null);

  // Evaluation Modal State
  const [evalOpen, setEvalOpen] = useState(false);
  const [evalDetail, setEvalDetail] = useState(null);
  const [evalLoading, setEvalLoading] = useState(false);
  const [marksMap, setMarksMap] = useState({});
  const [remarks, setRemarks] = useState('');
  const [evalError, setEvalError] = useState('');
  const [submittingMarks, setSubmittingMarks] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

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

  const handleOpenScriptPdf = async (scriptInfo) => {
    if (!scriptInfo?.answer_script_id) return;
    try {
      await openAnswerScriptPdfInNewTab(
        scriptInfo.answer_script_id,
        `Answer Script: ${scriptInfo.register_number} (${scriptInfo.packet_number})`
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to open answer script PDF in a new tab.'));
    }
  };

  const openEvaluationWorkspace = async (row) => {
    setEvalOpen(true);
    setEvalLoading(true);
    setEvalError('');
    setRemarks('');

    // Trigger new-tab PDF synchronously inside the click stack while loading mark-entry details
    const pdfPromise = handleOpenScriptPdf(row);

    try {
      const detailRes = await getExaminerScriptDetail(row.answer_script_id);
      setEvalDetail(detailRes);

      const initialMarks = {};
      (detailRes.questions || []).forEach((q) => {
        initialMarks[q.id] = '';
      });
      (detailRes.marks || []).forEach((m) => {
        initialMarks[m.template_detail] =
          m.marks_obtained !== null && m.marks_obtained !== undefined
            ? String(Math.round(Number(m.marks_obtained)))
            : '';
      });
      setMarksMap(initialMarks);
    } catch (err) {
      const msg = extractApiError(err, 'Unable to open evaluation workspace.');
      setEvalError(msg);
      toast.error(msg);
    } finally {
      await pdfPromise;
      setEvalLoading(false);
    }
  };

  const closeEvalModal = () => {
    setEvalOpen(false);
    setEvalDetail(null);
  };

  const computeLiveTotals = () => {
    const totals = { LOT: 0, MOT: 0, HOT: 0, grand: 0 };
    if (!evalDetail?.questions) return totals;
    evalDetail.questions.forEach((q) => {
      const { numericValue } = getQuestionMarkStatus(marksMap[q.id], q);
      if (numericValue !== null && numericValue >= 0) {
        totals[q.category] = (totals[q.category] || 0) + numericValue;
        totals.grand += numericValue;
      }
    });
    return totals;
  };

  const validateEnteredMarks = () => {
    for (const q of evalDetail?.questions || []) {
      const status = getQuestionMarkStatus(marksMap[q.id], q);
      if (status.isInvalid) {
        return { valid: false, question: q, message: status.fullMessage };
      }
    }
    return { valid: true, question: null, message: '' };
  };

  const focusInvalidInput = (questionId) => {
    const inputEl = marksInputRefs.current[questionId];
    if (inputEl) {
      inputEl.scrollIntoView?.({ block: 'nearest' });
      inputEl.focus();
    }
  };

  const handleOpenSubmitConfirm = () => {
    const validation = validateEnteredMarks();
    if (!validation.valid) {
      setEvalError(validation.message);
      toast.error(validation.message);
      focusInvalidInput(validation.question.id);
      return;
    }
    setConfirmSubmitOpen(true);
  };

  const handleSaveMarks = async (isFinalSubmit) => {
    if (!evalDetail) return;
    setConfirmSubmitOpen(false);
    setEvalError('');

    const validation = validateEnteredMarks();
    if (!validation.valid) {
      setEvalError(validation.message);
      toast.error(validation.message);
      focusInvalidInput(validation.question.id);
      return;
    }

    setSubmittingMarks(true);
    try {
      const marksPayload = (evalDetail.questions || []).map((q) => {
        const raw = String(marksMap[q.id] ?? '').trim();
        return {
          template_detail_id: q.id,
          marks_obtained: raw === '' ? null : parseInt(raw, 10),
        };
      });
      await submitExaminerMarks(evalDetail.answer_script_id, {
        marks: marksPayload,
        submit: isFinalSubmit,
        remarks,
      });
      const msg = isFinalSubmit
        ? `Final evaluation submitted for Register Number '${evalDetail.register_number}'.`
        : `Draft marks saved for Register Number '${evalDetail.register_number}'.`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      closeEvalModal();
      await loadAssignedScripts();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save marks.');
      setEvalError(msg);
      toast.error(msg);
    } finally {
      setSubmittingMarks(false);
    }
  };

  const liveTotals = computeLiveTotals();
  const isLocked = evalDetail?.evaluation_status === 'SUBMITTED';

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
        <span className="font-semibold text-slate-800 tabular-nums">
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
            onClick={() => handleOpenScriptPdf(r)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <EyeIcon className="h-3.5 w-3.5 text-slate-500" />
            View PDF
          </button>
          <button
            type="button"
            onClick={() => openEvaluationWorkspace(r)}
            className="rounded-xl bg-[#182026] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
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
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAE8] bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Register Number, Packet, or Course..."
            className="h-10 w-full rounded-xl border border-slate-300 bg-white pr-3.5 pl-10 text-sm outline-none focus:border-[#0F766E]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#0F766E]"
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

      {/* Mark-Entry Modal (Answer Script PDF opens in a new browser tab) */}
      <Modal
        open={evalOpen}
        onClose={submittingMarks ? undefined : closeEvalModal}
        title={
          evalDetail
            ? `Evaluating ${evalDetail.register_number} (${evalDetail.packet_number})`
            : 'Answer Script Evaluation'
        }
        subtitle={
          evalDetail
            ? `${evalDetail.course_code} — ${evalDetail.course_title} • Template: ${evalDetail.template_name} (${evalDetail.total_marks} marks)`
            : ''
        }
        maxWidth="max-w-3xl"
        footer={
          evalDetail && !isLocked ? (
            <>
              <button
                type="button"
                onClick={closeEvalModal}
                disabled={submittingMarks}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleSaveMarks(false)}
                disabled={submittingMarks}
                className="rounded-xl border border-[#0F766E] bg-teal-50 px-4 py-2 text-sm font-semibold text-[#0F766E] hover:bg-teal-100 disabled:opacity-50"
              >
                {submittingMarks ? 'Saving...' : 'Save Draft'}
              </button>
              <button
                type="button"
                onClick={handleOpenSubmitConfirm}
                disabled={submittingMarks}
                className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                Submit Final Evaluation
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={closeEvalModal}
              className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white"
            >
              Close
            </button>
          )
        }
      >
        {evalLoading ? (
          <div className="py-12 text-center text-sm text-slate-600">
            Loading question template and marks workspace...
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {evalDetail && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
                <p className="text-xs text-slate-600">
                  Answer script PDF opened in a new browser tab. Enter marks below while referring to the script.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenScriptPdf(evalDetail)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <EyeIcon className="h-3.5 w-3.5 text-[#0F766E]" />
                  Open PDF in New Tab
                </button>
              </div>
            )}

            {evalError && <AlertBanner type="error" message={evalError} />}

            <div className="grid grid-cols-4 gap-2 rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-center">
              <div>
                <p className="text-[11px] font-semibold text-teal-800">LOT</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {liveTotals.LOT}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-teal-800">MOT</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {liveTotals.MOT}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-teal-800">HOT</p>
                <p className="text-sm font-bold text-slate-900 tabular-nums">
                  {liveTotals.HOT}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-teal-900">TOTAL</p>
                <p
                  className={`text-sm font-bold tabular-nums ${
                    evalDetail?.total_marks != null && liveTotals.grand > Number(evalDetail.total_marks)
                      ? 'text-rose-600'
                      : 'text-[#0F766E]'
                  }`}
                >
                  {liveTotals.grand} / {evalDetail?.total_marks}
                </p>
              </div>
            </div>

            <div className="max-h-[44vh] overflow-y-auto rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-slate-600">Q.No</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-600">Cat</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-600">Max</th>
                    <th className="px-3 py-2 text-left font-semibold text-slate-600">Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(evalDetail?.questions || []).map((q) => {
                    const markStatus = getQuestionMarkStatus(marksMap[q.id], q);
                    return (
                      <tr key={q.id}>
                        <td className="px-3 py-2 font-semibold text-slate-900">
                          {q.question_number}
                          {q.is_compulsory && <span className="ml-1 text-rose-500">*</span>}
                        </td>
                        <td className="px-3 py-2">
                          <StatusBadge label={q.category} tone="slate" />
                        </td>
                        <td className="px-3 py-2 text-slate-600 tabular-nums">
                          {q.marks_per_question}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            ref={(el) => {
                              if (el) {
                                marksInputRefs.current[q.id] = el;
                              } else {
                                delete marksInputRefs.current[q.id];
                              }
                            }}
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            disabled={isLocked}
                            aria-invalid={markStatus.isInvalid}
                            value={marksMap[q.id] ?? ''}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              if (evalError) setEvalError('');
                              setMarksMap((prev) => ({ ...prev, [q.id]: nextVal }));
                            }}
                            className={`h-8 w-24 rounded-lg border px-2 text-xs tabular-nums transition-colors outline-none disabled:bg-slate-100 ${
                              markStatus.isInvalid
                                ? 'border-rose-500 bg-rose-50 text-rose-700 ring-2 ring-rose-500/20 focus:border-rose-600 focus:ring-rose-500/25'
                                : 'border-slate-300 bg-white text-slate-900 focus:border-[#0F766E] focus:ring-2 focus:ring-teal-500/15'
                            }`}
                          />
                          {markStatus.isInvalid && (
                            <p className="mt-1 text-[11px] font-medium text-rose-600">
                              {markStatus.shortMessage}
                            </p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {!isLocked && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Remarks (Optional)
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Optional valuation notes"
                  className="h-9 w-full rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-[#0F766E]"
                />
              </div>
            )}

            {evalDetail?.audit_logs?.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  Recent Audit Trail
                </p>
                <div className="max-h-28 space-y-1 overflow-y-auto text-[11px] text-slate-600">
                  {evalDetail.audit_logs.map((log) => (
                    <div key={log.id} className="flex justify-between gap-2">
                      <span>
                        <strong>{log.action}</strong> — {log.remarks}
                      </span>
                      <span className="shrink-0 text-slate-400">
                        {log.performed_by_username || 'system'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        onConfirm={() => handleSaveMarks(true)}
        loading={submittingMarks}
        title="Submit Final Evaluation"
        message={`Once submitted, marks for '${evalDetail?.register_number}' (Total: ${liveTotals.grand}) will be locked. Proceed?`}
        confirmLabel="Submit Final Marks"
      />
    </div>
  );
}
