import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { extractApiError } from '../../api/client';
import {
  fetchAnswerScriptPdfBlobUrl,
  getExaminerScriptDetail,
  submitExaminerMarks,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import { BrandSignalIcon, CloseIcon, DownloadIcon } from '../../components/common/Icons';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { broadcastEvaluationUpdated } from './evaluationSync';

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

function buildMarksMapFromDetail(detailRes) {
  const initialMarks = {};
  (detailRes?.questions || []).forEach((q) => {
    initialMarks[q.id] = '';
  });
  (detailRes?.marks || []).forEach((m) => {
    initialMarks[m.template_detail] =
      m.marks_obtained !== null && m.marks_obtained !== undefined
        ? String(Math.round(Number(m.marks_obtained)))
        : '';
  });
  return initialMarks;
}

export default function ExaminerScriptEvaluatePage() {
  const { scriptId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const marksInputRefs = useRef({});

  // PDF viewer state (Left 75%)
  const [pdfBlobUrl, setPdfBlobUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(true);
  const [pdfError, setPdfError] = useState('');
  const [pdfReloadKey, setPdfReloadKey] = useState(0);

  // Evaluation workspace state (Right 25%)
  const [evalDetail, setEvalDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailLoadError, setDetailLoadError] = useState('');
  const [marksMap, setMarksMap] = useState({});
  const [savedMarksMap, setSavedMarksMap] = useState({});
  const [remarks, setRemarks] = useState('');
  const [evalError, setEvalError] = useState('');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');
  const [submittingMarks, setSubmittingMarks] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  const isValidScriptId = /^\d+$/.test(String(scriptId || ''));

  const loadEvaluationDetail = useCallback(async () => {
    if (!isValidScriptId) {
      setDetailLoadError('Invalid answer script identifier.');
      setDetailLoading(false);
      return;
    }

    setDetailLoading(true);
    setDetailLoadError('');
    try {
      const detailRes = await getExaminerScriptDetail(scriptId);
      setEvalDetail(detailRes);
      const initialMarks = buildMarksMapFromDetail(detailRes);
      setMarksMap(initialMarks);
      setSavedMarksMap(initialMarks);
    } catch (err) {
      const msg = extractApiError(err, 'Unable to load evaluation workspace.');
      setDetailLoadError(msg);
      toast.error(msg);
    } finally {
      setDetailLoading(false);
    }
  }, [scriptId, isValidScriptId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadEvaluationDetail();
  }, [loadEvaluationDetail]);

  useEffect(() => {
    if (!isValidScriptId) {
      setPdfBlobUrl('');
      setPdfError('Invalid answer script identifier.');
      setPdfLoading(false);
      return undefined;
    }

    let active = true;
    let createdUrl = '';

    setPdfLoading(true);
    setPdfError('');

    fetchAnswerScriptPdfBlobUrl(scriptId)
      .then((url) => {
        if (!active) {
          window.URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setPdfBlobUrl(url);
      })
      .catch((err) => {
        if (active) {
          setPdfBlobUrl('');
          setPdfError(extractApiError(err, 'Unable to load answer script PDF.'));
        }
      })
      .finally(() => {
        if (active) {
          setPdfLoading(false);
        }
      });

    return () => {
      active = false;
      if (createdUrl) {
        window.URL.revokeObjectURL(createdUrl);
      }
    };
  }, [scriptId, isValidScriptId, pdfReloadKey]);

  useEffect(() => {
    if (evalDetail) {
      document.title = `Answer Script: ${evalDetail.register_number} (${evalDetail.packet_number}) — DVS`;
    } else {
      document.title = 'Answer Script Evaluation — Digital Valuation System';
    }
    return () => {
      document.title = 'Digital Valuation System';
    };
  }, [evalDetail]);

  const isLocked = evalDetail?.evaluation_status === 'SUBMITTED';

  const hasUnsavedChanges = useMemo(() => {
    if (!evalDetail || isLocked) return false;
    if (remarks.trim() !== '') return true;
    return (evalDetail.questions || []).some(
      (q) => String(marksMap[q.id] ?? '') !== String(savedMarksMap[q.id] ?? '')
    );
  }, [evalDetail, isLocked, marksMap, savedMarksMap, remarks]);

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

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
    setSaveSuccessMsg('');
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
    setSaveSuccessMsg('');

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

      setSavedMarksMap({ ...marksMap });
      setRemarks('');
      setSaveSuccessMsg(msg);
      toast.success(msg);
      await loadEvaluationDetail();
      broadcastEvaluationUpdated({
        scriptId: evalDetail.answer_script_id,
        registerNumber: evalDetail.register_number,
        submit: isFinalSubmit,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save marks.');
      setEvalError(msg);
      toast.error(msg);
    } finally {
      setSubmittingMarks(false);
    }
  };

  const performCloseTab = () => {
    setConfirmCloseOpen(false);
    window.close();
    window.setTimeout(() => {
      if (!window.closed) {
        navigate('/examiner/scripts');
      }
    }, 150);
  };

  const handleCloseTab = () => {
    if (submittingMarks) return;
    if (hasUnsavedChanges) {
      setConfirmCloseOpen(true);
      return;
    }
    performCloseTab();
  };

  const handleDownloadPdf = () => {
    if (!pdfBlobUrl) return;
    const filename = evalDetail?.register_number
      ? `${evalDetail.register_number}.pdf`
      : `answer_script_${scriptId}.pdf`;
    const link = document.createElement('a');
    link.href = pdfBlobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const liveTotals = computeLiveTotals();
  const questions = evalDetail?.questions || [];
  const statusTone =
    evalDetail?.evaluation_status === 'SUBMITTED'
      ? 'emerald'
      : evalDetail?.evaluation_status === 'IN_PROGRESS'
      ? 'teal'
      : 'amber';

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F5F6FB] text-[#12131A] md:h-screen md:flex-row md:overflow-hidden">
      {/* Left 75%: Answer Script PDF Viewer with vertical scrolling */}
      <section
        aria-label="Answer Script PDF Viewer"
        className="flex h-[58vh] min-h-0 w-full min-w-0 flex-col border-b border-[#EAECEF] bg-[#EFF1F7] md:h-full md:w-3/4 md:shrink-0 md:border-r md:border-b-0"
      >
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#EAECEF] bg-white px-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="dvs-brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_4px_10px_-2px_rgba(62,56,245,0.4)]">
              <BrandSignalIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#12131A] sm:text-sm">
                {evalDetail
                  ? `Answer Script: ${evalDetail.register_number}`
                  : `Answer Script #${scriptId || ''}`}
              </p>
              {evalDetail && (
                <p className="truncate text-[11px] text-[#646A7B]">
                  Packet {evalDetail.packet_number} • {evalDetail.course_code} — {evalDetail.course_title}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pdfBlobUrl && !pdfLoading && !pdfError && (
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="dvs-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                title="Download Answer Script PDF"
              >
                <DownloadIcon className="h-3.5 w-3.5 text-[#3E38F5]" />
                <span className="hidden sm:inline">Download PDF</span>
              </button>
            )}
          </div>
        </header>

        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#EFF1F7]">
          {pdfLoading && (
            <div className="flex h-full items-center justify-center overflow-y-auto p-6 text-sm font-medium text-[#646A7B]">
              Loading answer script PDF...
            </div>
          )}

          {!pdfLoading && pdfError && (
            <div className="flex h-full items-center justify-center overflow-y-auto p-6">
              <div className="dvs-card w-full max-w-md space-y-3 rounded-2xl border border-[#FECDD3] bg-white p-5">
                <AlertBanner type="error" title="Unable to Load PDF" message={pdfError} />
                <button
                  type="button"
                  onClick={() => setPdfReloadKey((k) => k + 1)}
                  className="dvs-btn-primary rounded-full px-4 py-2 text-xs font-semibold"
                >
                  Retry PDF
                </button>
              </div>
            </div>
          )}

          {!pdfLoading && !pdfError && pdfBlobUrl && (
            <iframe
              title={
                evalDetail
                  ? `Answer Script: ${evalDetail.register_number} (${evalDetail.packet_number})`
                  : 'Answer Script PDF'
              }
              src={pdfBlobUrl}
              className="block h-full w-full border-0 bg-[#EFF1F7]"
            />
          )}
        </div>
      </section>

      {/* Right 25%: Persistent Mark Entry Panel */}
      <aside
        aria-label="Mark Entry Panel"
        className="flex min-h-0 w-full min-w-0 flex-col bg-[#F7F8FC] md:h-full md:w-1/4 md:shrink-0"
      >
        {/* Top Metadata Header */}
        <div className="shrink-0 border-b border-[#EAECEF] bg-white px-4 py-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="text-sm font-bold text-[#12131A]">
                  {evalDetail ? `Evaluating ${evalDetail.register_number}` : 'Answer Script Evaluation'}
                </h1>
                {evalDetail?.evaluation_status && (
                  <StatusBadge label={evalDetail.evaluation_status} tone={statusTone} />
                )}
              </div>
              {evalDetail && (
                <p className="mt-1 text-[11px] leading-snug text-[#646A7B]">
                  {evalDetail.packet_number} • {evalDetail.course_code} • {evalDetail.template_name} (
                  {evalDetail.total_marks} marks)
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleCloseTab}
              disabled={submittingMarks}
              className="shrink-0 rounded-full p-1 text-[#7A8194] transition hover:bg-[#EFF1F7] hover:text-[#12131A] disabled:opacity-50"
              aria-label="Close evaluation tab"
              title="Close evaluation tab"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {detailLoading && !evalDetail ? (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-xs font-medium text-[#646A7B]">
            Loading question template and marks workspace...
          </div>
        ) : detailLoadError && !evalDetail ? (
          <div className="flex flex-1 flex-col justify-center gap-3 p-4">
            <AlertBanner type="error" message={detailLoadError} />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={loadEvaluationDetail}
                className="dvs-btn-primary rounded-full px-4 py-2 text-xs font-semibold"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={performCloseTab}
                className="dvs-btn-secondary rounded-full px-4 py-2 text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Live Totals & Status Notices (always visible) */}
            <div className="shrink-0 space-y-2.5 border-b border-[#EAECEF] bg-white px-3.5 py-3">
              <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[#EAECEF] bg-[#F7F8FC] p-1.5 text-center">
                <div className="min-w-0 rounded-xl bg-white py-1.5 shadow-2xs">
                  <p className="text-[10px] font-semibold text-[#646A7B]">LOT</p>
                  <p className="text-xs font-bold text-[#12131A] tabular-nums sm:text-sm">
                    {liveTotals.LOT}
                  </p>
                </div>
                <div className="min-w-0 rounded-xl bg-white py-1.5 shadow-2xs">
                  <p className="text-[10px] font-semibold text-[#646A7B]">MOT</p>
                  <p className="text-xs font-bold text-[#12131A] tabular-nums sm:text-sm">
                    {liveTotals.MOT}
                  </p>
                </div>
                <div className="min-w-0 rounded-xl bg-white py-1.5 shadow-2xs">
                  <p className="text-[10px] font-semibold text-[#646A7B]">HOT</p>
                  <p className="text-xs font-bold text-[#12131A] tabular-nums sm:text-sm">
                    {liveTotals.HOT}
                  </p>
                </div>
                <div className="min-w-0 rounded-xl border border-[#DCE3FF] bg-[#EEF2FF] py-1.5">
                  <p className="text-[10px] font-semibold text-[#3E38F5]">TOTAL</p>
                  <p
                    className={`text-xs font-bold tabular-nums sm:text-sm ${
                      evalDetail?.total_marks != null &&
                      liveTotals.grand > Number(evalDetail.total_marks)
                        ? 'text-[#E11D48]'
                        : 'text-[#3E38F5]'
                    }`}
                  >
                    {liveTotals.grand} / {evalDetail?.total_marks}
                  </p>
                </div>
              </div>

              {isLocked && (
                <AlertBanner
                  type="info"
                  message="Final evaluation has been submitted and locked."
                />
              )}

              {evalError && (
                <AlertBanner
                  type="error"
                  message={evalError}
                  onClose={() => setEvalError('')}
                />
              )}

              {saveSuccessMsg && (
                <AlertBanner
                  type="success"
                  message={saveSuccessMsg}
                  onClose={() => setSaveSuccessMsg('')}
                />
              )}
            </div>

            {/* Scrollable Question Mark Entry Table, Remarks, and Audit Logs */}
            <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-3.5 py-3">
              <div className="dvs-card overflow-x-auto rounded-2xl border border-[#EAECEF] bg-white">
                <table className="min-w-full divide-y divide-[#ECEEF4] text-xs">
                  <thead className="bg-[#F7F8FC]">
                    <tr>
                      <th className="px-2.5 py-2.5 text-left font-semibold text-[#646A7B]">Q.No</th>
                      <th className="px-1.5 py-2.5 text-left font-semibold text-[#646A7B]">Cat</th>
                      <th className="px-1.5 py-2.5 text-left font-semibold text-[#646A7B]">Max</th>
                      <th className="px-2.5 py-2.5 text-left font-semibold text-[#646A7B]">Marks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F3F8] bg-white">
                    {questions.map((q, idx) => {
                      const markStatus = getQuestionMarkStatus(marksMap[q.id], q);
                      return (
                        <tr key={q.id} className="transition-colors hover:bg-[#F9FAFD]">
                          <td className="px-2.5 py-2 font-semibold whitespace-nowrap text-[#12131A]">
                            {q.question_number}
                            {q.is_compulsory && <span className="ml-0.5 text-[#E11D48]">*</span>}
                          </td>
                          <td className="px-1.5 py-2">
                            <span className="inline-flex items-center rounded-full border border-[#E2E6F0] bg-[#F4F6FA] px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-[#475569]">
                              {q.category}
                            </span>
                          </td>
                          <td className="px-1.5 py-2 whitespace-nowrap text-[#646A7B] tabular-nums">
                            {q.marks_per_question}
                          </td>
                          <td className="px-2.5 py-2">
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
                              aria-label={`Marks for ${q.question_number}`}
                              aria-invalid={markStatus.isInvalid}
                              value={marksMap[q.id] ?? ''}
                              onChange={(e) => {
                                const nextVal = e.target.value;
                                if (evalError) setEvalError('');
                                if (saveSuccessMsg) setSaveSuccessMsg('');
                                setMarksMap((prev) => ({ ...prev, [q.id]: nextVal }));
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && idx + 1 < questions.length) {
                                  e.preventDefault();
                                  const nextQuestion = questions[idx + 1];
                                  marksInputRefs.current[nextQuestion.id]?.focus();
                                }
                              }}
                              className={`h-8 w-full min-w-[54px] max-w-[88px] rounded-xl border px-2.5 text-xs tabular-nums transition-colors outline-none disabled:border-[#E5E8F0] disabled:bg-[#F4F5FA] disabled:text-[#9298AA] ${
                                markStatus.isInvalid
                                  ? 'border-[#F43F5E] bg-[#FFF1F2] text-[#BE123C] ring-2 ring-[#F43F5E]/20 focus:border-[#E11D48]'
                                  : 'border-[#DFE3EE] bg-white text-[#12131A] focus:border-[#3E38F5] focus:ring-3 focus:ring-[#3E38F5]/14'
                              }`}
                            />
                            {markStatus.isInvalid && (
                              <p className="mt-1 text-[11px] leading-tight font-medium text-[#BE123C]">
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
                <div className="dvs-card rounded-2xl border border-[#EAECEF] bg-white p-3">
                  <label
                    htmlFor="evaluation-remarks"
                    className="mb-1.5 block text-xs font-semibold text-[#12131A]"
                  >
                    Remarks (Optional)
                  </label>
                  <input
                    id="evaluation-remarks"
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional valuation notes"
                    className="dvs-input h-9 w-full rounded-xl px-3 text-xs"
                  />
                </div>
              )}

              {evalDetail?.audit_logs?.length > 0 && (
                <div className="dvs-card rounded-2xl border border-[#EAECEF] bg-white p-3">
                  <p className="mb-2 text-[11px] font-semibold tracking-wide text-[#646A7B] uppercase">
                    Recent Audit Trail
                  </p>
                  <div className="max-h-32 space-y-1.5 overflow-y-auto text-[11px] text-[#4A5060]">
                    {evalDetail.audit_logs.map((log) => (
                      <div key={log.id} className="flex items-start justify-between gap-2 border-b border-[#F1F3F8] pb-1 last:border-b-0 last:pb-0">
                        <span className="min-w-0 break-words">
                          <strong className="text-[#12131A]">{log.action}</strong> — {log.remarks}
                        </span>
                        <span className="shrink-0 text-[#646A7B]">
                          {log.performed_by_username || 'system'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Valuation Controls Footer */}
            <div className="shrink-0 border-t border-[#EAECEF] bg-white px-3.5 py-3">
              {evalDetail && !isLocked ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCloseTab}
                      disabled={submittingMarks}
                      className="dvs-btn-secondary rounded-full px-3 py-2 text-xs font-medium"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMarks(false)}
                      disabled={submittingMarks}
                      className="dvs-btn-secondary rounded-full px-3 py-2 text-xs font-semibold"
                    >
                      {submittingMarks ? 'Saving...' : 'Save Draft'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenSubmitConfirm}
                    disabled={submittingMarks}
                    className="dvs-btn-primary w-full rounded-full px-4 py-2.5 text-xs font-semibold sm:text-sm"
                  >
                    Submit Final Evaluation
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleCloseTab}
                  className="dvs-btn-secondary w-full rounded-full px-4 py-2.5 text-xs font-semibold sm:text-sm"
                >
                  Close
                </button>
              )}
            </div>
          </>
        )}
      </aside>

      <ConfirmModal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        onConfirm={() => handleSaveMarks(true)}
        loading={submittingMarks}
        title="Submit Final Evaluation"
        message={`Once submitted, marks for '${evalDetail?.register_number}' (Total: ${liveTotals.grand}) will be locked. Proceed?`}
        confirmLabel="Submit Final Marks"
      />

      <ConfirmModal
        open={confirmCloseOpen}
        onClose={() => setConfirmCloseOpen(false)}
        onConfirm={performCloseTab}
        warning
        title="Discard Unsaved Marks"
        message="You have unsaved mark entries. Close this evaluation workspace without saving?"
        confirmLabel="Discard & Close"
      />
    </div>
  );
}
