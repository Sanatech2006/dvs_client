import { useCallback, useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import {
  bulkDeleteAnswerScripts,
  deleteAnswerScript,
  getPacketDetail,
  listAnswerScripts,
  listPackets,
  openAnswerScriptPdfInNewTab,
  previewAnswerScripts,
  uploadAnswerScripts,
} from '../../api/valuation';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import DataTable from '../../components/common/DataTable';
import {
  DocumentTextIcon,
  EyeIcon,
  TrashIcon,
  UploadCloudIcon,
} from '../../components/common/Icons';
import PageHeader from '../../components/common/PageHeader';
import SearchableSelect from '../../components/common/SearchableSelect';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../context/ToastContext';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function UploadAnswerScriptsPage() {
  const toast = useToast();
  const [packets, setPackets] = useState([]);
  const [selectedPacketId, setSelectedPacketId] = useState('');
  const [packetDetail, setPacketDetail] = useState(null);
  const [loadingPacket, setLoadingPacket] = useState(false);

  const [uploadMode, setUploadMode] = useState('BULK'); // 'BULK' | 'INDIVIDUAL'
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const [previewFilter, setPreviewFilter] = useState('ALL'); // 'ALL' | 'VALID' | 'INVALID'
  const [previewData, setPreviewData] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [confirmIncompleteOpen, setConfirmIncompleteOpen] = useState(false);

  const [banner, setBanner] = useState(null);
  const [uploadedScripts, setUploadedScripts] = useState([]);
  const [scriptsOrdering, setScriptsOrdering] = useState('');
  const [scriptsLoading, setScriptsLoading] = useState(false);
  const [selectedScriptIds, setSelectedScriptIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadPacketsList = useCallback(async () => {
    try {
      const data = await listPackets({ all: 'true' });
      setPackets(data?.results || []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load packets.'));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadSelectedPacketData = useCallback(
    async (pktId) => {
      if (!pktId) {
        setPacketDetail(null);
        setUploadedScripts([]);
        return;
      }
      setLoadingPacket(true);
      setScriptsLoading(true);
      try {
        const [detailRes, scriptsRes] = await Promise.all([
          getPacketDetail(pktId),
          listAnswerScripts({
            packet_id: pktId,
            ordering: scriptsOrdering || undefined,
            all: 'true',
          }),
        ]);
        setPacketDetail(detailRes);
        setUploadedScripts(scriptsRes?.results || []);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load packet details.'));
      } finally {
        setLoadingPacket(false);
        setScriptsLoading(false);
      }
    },
    [scriptsOrdering] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    loadPacketsList();
  }, [loadPacketsList]);

  useEffect(() => {
    setSelectedFiles([]);
    setPreviewData(null);
    setSelectedStudentId('');
    setSelectedScriptIds([]);
    loadSelectedPacketData(selectedPacketId);
  }, [selectedPacketId, loadSelectedPacketData]);

  const handleFilesSelected = async (fileList) => {
    const arr = Array.from(fileList || []);
    if (!arr.length || !selectedPacketId) return;

    setSelectedFiles(arr);
    setPreviewData(null);
    setPreviewFilter('ALL');
    setBanner(null);
    setUploadPercent(10);
    setPreviewing(true);
    try {
      const res = await previewAnswerScripts({
        packetId: selectedPacketId,
        mode: uploadMode,
        studentId: uploadMode === 'INDIVIDUAL' ? selectedStudentId : '',
        files: arr,
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadPercent(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
      });
      setUploadPercent(100);
      setPreviewData(res);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to validate selected PDF files.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
    } finally {
      setPreviewing(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (!selectedPacketId) return;
    const files = e.dataTransfer?.files;
    if (files?.length) {
      handleFilesSelected(uploadMode === 'INDIVIDUAL' ? [files[0]] : files);
    }
  };

  useEffect(() => {
    if (selectedPacketId && selectedFiles.length > 0 && uploadMode === 'INDIVIDUAL') {
      handleFilesSelected(selectedFiles);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStudentId, uploadMode]);

  const executeUpload = async () => {
    if (!selectedPacketId || selectedFiles.length === 0) return;
    setConfirmIncompleteOpen(false);
    setUploading(true);
    setUploadPercent(15);
    setBanner(null);

    try {
      const res = await uploadAnswerScripts({
        packetId: selectedPacketId,
        mode: uploadMode,
        studentId: uploadMode === 'INDIVIDUAL' ? selectedStudentId : '',
        files: selectedFiles,
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadPercent(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
      });
      setUploadPercent(100);

      const rejectedMsgs = (res.rejected_files || []).map(
        (r) => `${r.filename}: ${r.error_message}`
      );
      const missingCount = res.packet_summary?.missing_scripts?.length || 0;
      const summaryMsg =
        missingCount > 0
          ? `Remaining missing scripts for Packet ${res.packet_summary.packet_number}: ${res.packet_summary.missing_scripts.join(', ')}`
          : `All uploaded valid scripts were saved for Packet ${res.packet_summary?.packet_number}.`;

      setBanner({
        type: res.rejected_count > 0 || missingCount > 0 ? 'warning' : 'success',
        title: `Upload Summary: ${res.uploaded_count} uploaded, ${res.rejected_count} rejected`,
        message: summaryMsg,
        items: rejectedMsgs,
      });

      if (res.rejected_count > 0) {
        toast.warning(`${res.uploaded_count} script(s) saved, ${res.rejected_count} invalid file(s) rejected.`);
      } else {
        toast.success(`Successfully uploaded ${res.uploaded_count} answer script(s).`);
      }

      setSelectedFiles([]);
      setPreviewData(null);
      setSelectedStudentId('');
      await Promise.all([loadSelectedPacketData(selectedPacketId), loadPacketsList()]);
    } catch (err) {
      const rejected = err?.response?.data?.rejected_files || [];
      const msg = extractApiError(err, 'No valid answer script PDFs could be uploaded.');
      setBanner({
        type: 'error',
        title: 'Answer Script Upload Rejected',
        message: msg,
        items: rejected.map((r) => `${r.filename}: ${r.error_message}`),
      });
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmClick = () => {
    if (!previewData || previewData.valid_count === 0) return;
    if (previewData.invalid_count > 0 || (uploadMode === 'BULK' && previewData.count_mismatch)) {
      setConfirmIncompleteOpen(true);
    } else {
      executeUpload();
    }
  };

  const handleDeleteScript = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAnswerScript(deleteTarget.id);
      const msg = `Removed answer script '${deleteTarget.register_number}' from Packet ${deleteTarget.packet_number}.`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setDeleteTarget(null);
      setSelectedScriptIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      await Promise.all([loadSelectedPacketData(selectedPacketId), loadPacketsList()]);
    } catch (err) {
      const msg = extractApiError(err, 'Unable to delete answer script.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDeleteScripts = async () => {
    setDeleting(true);
    try {
      const res = await bulkDeleteAnswerScripts(selectedScriptIds);
      const msg = `Deleted ${res.deleted_count} unassigned answer script(s).`;
      setBanner({ type: 'success', message: msg });
      toast.success(msg);
      setSelectedScriptIds([]);
      setBulkDeleteOpen(false);
      await Promise.all([loadSelectedPacketData(selectedPacketId), loadPacketsList()]);
    } catch (err) {
      const msg = extractApiError(err, 'Bulk script delete failed.');
      setBanner({ type: 'error', message: msg });
      toast.error(msg);
      setBulkDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const missingStudents = packetDetail?.missing_students || [];
  const filteredPreviewRows = (previewData?.rows || []).filter((r) => {
    if (previewFilter === 'VALID') return r.is_valid;
    if (previewFilter === 'INVALID') return !r.is_valid;
    return true;
  });

  const progressPct = packetDetail?.number_of_answer_scripts
    ? Math.min(
        100,
        Math.round((packetDetail.uploaded_count / packetDetail.number_of_answer_scripts) * 100)
      )
    : 0;

  const uploadedColumns = [
    {
      key: 'register_number',
      label: 'Register Number',
      sortable: true,
      sortKey: 'student__register_number',
      render: (r) => <span className="font-semibold text-slate-900">{r.register_number}</span>,
    },
    { key: 'filename', label: 'Filename' },
    {
      key: 'file_size_bytes',
      label: 'Size',
      render: (r) => <span className="text-xs text-slate-500">{formatBytes(r.file_size_bytes)}</span>,
    },
    {
      key: 'is_assigned',
      label: 'Assignment',
      render: (r) =>
        r.is_assigned ? (
          <StatusBadge label={`Assigned (${r.active_assignment?.staff_id})`} tone="emerald" />
        ) : (
          <StatusBadge label="Unassigned" tone="amber" />
        ),
    },
    {
      key: 'evaluation_status',
      label: 'Evaluation',
      sortable: true,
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
          {!r.is_assigned && r.evaluation_status !== 'SUBMITTED' && (
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Answer Scripts"
        subtitle="Select a packet to auto-populate course details, validate PDFs in memory, and upload individually or in bulk."
      />

      {banner && (
        <AlertBanner
          type={banner.type}
          title={banner.title}
          message={banner.message}
          items={banner.items}
          onClose={() => setBanner(null)}
        />
      )}

      {/* Packet Selection & Auto-Populated Read-Only Details */}
      <div className="rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <h2 className="text-sm font-bold tracking-wide text-slate-800 uppercase">
            1. Packet Selection & Details
          </h2>
          {packetDetail && (
            <span className="text-xs font-semibold text-[#0F766E] tabular-nums">
              {packetDetail.uploaded_count} of {packetDetail.number_of_answer_scripts} uploaded ({progressPct}%)
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Packet Number <span className="text-rose-600">*</span>
            </label>
            <SearchableSelect
              placeholder="Select Packet Number..."
              searchPlaceholder="Search packet or course..."
              value={selectedPacketId}
              onChange={(val) => setSelectedPacketId(val)}
              options={packets.map((p) => ({
                value: String(p.id),
                label: p.packet_number,
                sublabel: `${p.course_code} — ${p.course_title}`,
                badge: `${p.uploaded_count}/${p.number_of_answer_scripts}`,
              }))}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Course Code (Auto-filled)
            </label>
            <input
              type="text"
              readOnly
              value={loadingPacket ? 'Loading...' : packetDetail?.course_code || ''}
              placeholder="Auto-populated"
              className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Course Title (Auto-filled)
            </label>
            <input
              type="text"
              readOnly
              value={loadingPacket ? 'Loading...' : packetDetail?.course_title || ''}
              placeholder="Auto-populated"
              className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Number of Scripts to Upload (Auto-filled)
            </label>
            <input
              type="text"
              readOnly
              value={
                loadingPacket
                  ? 'Loading...'
                  : packetDetail
                  ? `${packetDetail.number_of_answer_scripts} (${packetDetail.remaining_count} remaining)`
                  : ''
              }
              placeholder="Auto-populated"
              className="h-10 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 outline-none"
            />
          </div>
        </div>

        {packetDetail && (
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <StatusBadge label={`Department: ${packetDetail.department_code}`} tone="teal" />
              <StatusBadge
                label={`Registered Students: ${packetDetail.registered_students_count}/${packetDetail.number_of_answer_scripts}`}
                tone="slate"
              />
              <StatusBadge
                label={`Uploaded: ${packetDetail.uploaded_count}/${packetDetail.number_of_answer_scripts}`}
                tone={
                  packetDetail.uploaded_count >= packetDetail.number_of_answer_scripts
                    ? 'emerald'
                    : 'amber'
                }
              />
              {missingStudents.length > 0 && (
                <span className="text-amber-800">
                  Missing scripts ({missingStudents.length}):{' '}
                  <span className="font-semibold">
                    {missingStudents.map((s) => s.register_number).join(', ')}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Interactive PDF Drag & Drop + Validation Preview */}
      {packetDetail && (
        <div className="space-y-5 rounded-2xl border border-[#E5EAE8] bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">2. Upload Answer Script PDFs</h2>
              <p className="text-xs text-slate-500">
                Each PDF filename must match the student&apos;s Register Number (e.g.{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">24CS001.pdf</code>).
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {[
                { key: 'BULK', label: 'Bulk Upload (All PDFs)' },
                { key: 'INDIVIDUAL', label: 'Individual Student Upload' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setUploadMode(m.key);
                    setSelectedFiles([]);
                    setPreviewData(null);
                    setSelectedStudentId('');
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    uploadMode === m.key
                      ? 'bg-[#0F766E] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {uploadMode === 'INDIVIDUAL' && (
            <div className="max-w-md">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Target Student (Optional — enforces exact filename match)
              </label>
              <SearchableSelect
                placeholder="Auto-detect from PDF filename"
                searchPlaceholder="Search pending student..."
                value={selectedStudentId}
                onChange={(val) => setSelectedStudentId(val)}
                options={missingStudents.map((s) => ({
                  value: String(s.id),
                  label: s.register_number,
                  sublabel: `Course ${s.course_code}`,
                  badge: 'Pending',
                }))}
              />
            </div>
          )}

          {/* Drag-and-Drop PDF Area */}
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-all ${
              dragActive
                ? 'border-[#0F766E] bg-teal-50/75 ring-4 ring-teal-500/10'
                : 'border-slate-300 bg-slate-50/70 hover:border-[#0F766E] hover:bg-teal-50/30'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100/80 text-[#0F766E]">
              <UploadCloudIcon className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              {selectedFiles.length > 0
                ? `${selectedFiles.length} PDF file(s) selected for preview`
                : uploadMode === 'BULK'
                ? 'Drag & drop all PDF answer scripts here, or click to browse'
                : 'Drag & drop student PDF script here, or click to browse'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Files are validated in memory before any database or storage write occurs.
            </p>
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple={uploadMode === 'BULK'}
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
          </label>

          {/* Progress Bar */}
          {(previewing || uploading) && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>
                  {previewing
                    ? 'Validating PDF headers, register numbers, and packet membership...'
                    : 'Uploading validated PDF answer scripts to secure storage...'}
                </span>
                <span className="tabular-nums">{uploadPercent}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                  style={{ width: `${uploadPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Upload Preview Table */}
          {previewData && (
            <div className="space-y-4">
              {previewData.packet_warnings?.length > 0 && (
                <AlertBanner
                  type="warning"
                  title="Packet Validation Notice"
                  items={previewData.packet_warnings}
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
                  {[
                    { key: 'ALL', label: `All (${previewData.total_files})` },
                    { key: 'VALID', label: `Valid (${previewData.valid_count})` },
                    { key: 'INVALID', label: `Invalid (${previewData.invalid_count})` },
                  ].map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setPreviewFilter(pill.key)}
                      className={`rounded-lg px-3 py-1 font-semibold transition ${
                        previewFilter === pill.key
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFiles([]);
                      setPreviewData(null);
                    }}
                    disabled={uploading}
                    className="h-10 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Clear Selection
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmClick}
                    disabled={uploading || previewData.valid_count === 0}
                    className="h-10 rounded-xl bg-[#182026] px-5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {uploading
                      ? 'Uploading...'
                      : `Confirm Upload (${previewData.valid_count} Valid)`}
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">
                        Register Number
                      </th>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">Filename</th>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">
                        Packet Number
                      </th>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">
                        Course Code
                      </th>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">
                        Course Title
                      </th>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">
                        Validation Status
                      </th>
                      <th className="px-4 py-3 font-semibold text-slate-600 uppercase">
                        Error Message
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredPreviewRows.map((row) => (
                      <tr
                        key={`${row.file_index}-${row.filename}`}
                        className={row.is_valid ? 'bg-white' : 'bg-rose-50/55'}
                      >
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {row.register_number}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-slate-700">{row.filename}</td>
                        <td className="px-4 py-2.5 text-slate-700">{row.packet_number}</td>
                        <td className="px-4 py-2.5 text-slate-700">{row.course_code}</td>
                        <td className="px-4 py-2.5 text-slate-700">{row.course_title}</td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            label={row.validation_status}
                            tone={row.is_valid ? 'emerald' : 'rose'}
                          />
                        </td>
                        <td className="px-4 py-2.5 text-rose-700">
                          {row.error_message || 'Ready to upload'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Existing Uploaded Scripts Table */}
      {selectedPacketId && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <DocumentTextIcon className="h-5 w-5 text-[#0F766E]" />
            <h2 className="text-base font-bold text-slate-900">
              Uploaded Answer Scripts ({uploadedScripts.length})
            </h2>
          </div>

          <DataTable
            columns={uploadedColumns}
            rows={uploadedScripts}
            loading={scriptsLoading}
            ordering={scriptsOrdering}
            onSortChange={setScriptsOrdering}
            selectable
            selectedIds={selectedScriptIds}
            onSelectionChange={setSelectedScriptIds}
            isRowSelectable={(r) => !r.is_assigned && r.evaluation_status !== 'SUBMITTED'}
            bulkActions={
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
              >
                <TrashIcon className="h-3.5 w-3.5" />
                Delete Selected
              </button>
            }
            emptyTitle="No answer scripts uploaded for this packet yet"
            emptyDescription="Use Bulk Upload or Individual Upload above to attach verified PDF scripts."
          />
        </div>
      )}

      <ConfirmModal
        open={confirmIncompleteOpen}
        onClose={() => setConfirmIncompleteOpen(false)}
        onConfirm={executeUpload}
        title="Confirm Partial / Filtered Script Upload"
        message={
          previewData
            ? `${previewData.invalid_count} invalid file(s) will NOT be saved${
                previewData.count_mismatch ? ' and packet script count is incomplete' : ''
              }. Proceed with saving ONLY the ${previewData.valid_count} valid PDF script(s)?`
            : ''
        }
        confirmLabel="Upload Valid Scripts"
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteScript}
        danger
        loading={deleting}
        title="Delete Uploaded Script"
        message={
          deleteTarget
            ? `Delete uploaded PDF for '${deleteTarget.register_number}' from Packet '${deleteTarget.packet_number}'?`
            : ''
        }
        confirmLabel="Delete Script"
      />

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteScripts}
        danger
        loading={deleting}
        title="Bulk Delete Uploaded Scripts"
        message={`Delete ${selectedScriptIds.length} selected unassigned answer script(s) and their stored PDFs?`}
        confirmLabel={`Delete ${selectedScriptIds.length} Script(s)`}
      />
    </div>
  );
}
