import { useEffect, useState } from 'react';
import { extractApiError } from '../../api/client';
import { fetchAnswerScriptPdfBlobUrl } from '../../api/valuation';
import AlertBanner from './AlertBanner';
import Modal from './Modal';

export default function PdfPreviewModal({ open, onClose, script }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    let createdUrl = '';

    if (open && script?.id) {
      setLoading(true);
      setError('');
      fetchAnswerScriptPdfBlobUrl(script.id)
        .then((url) => {
          if (!active) {
            window.URL.revokeObjectURL(url);
            return;
          }
          createdUrl = url;
          setBlobUrl(url);
        })
        .catch((err) => {
          if (active) setError(extractApiError(err, 'Unable to load answer script PDF.'));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setBlobUrl('');
    }

    return () => {
      active = false;
      if (createdUrl) {
        window.URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, script?.id]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={script ? `Answer Script: ${script.register_number}` : 'Answer Script PDF'}
      subtitle={
        script
          ? `Packet ${script.packet_number} • ${script.course_code} • ${script.filename || ''}`
          : ''
      }
      maxWidth="max-w-5xl"
    >
      {error && <AlertBanner type="error" message={error} />}
      {loading && (
        <div className="flex h-[65vh] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600">
          Loading PDF document...
        </div>
      )}
      {!loading && !error && blobUrl && (
        <iframe
          title="Answer Script PDF Preview"
          src={blobUrl}
          className="h-[70vh] w-full rounded-xl border border-slate-200 bg-slate-100"
        />
      )}
    </Modal>
  );
}
