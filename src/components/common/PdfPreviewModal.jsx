import { useEffect, useRef, useState } from 'react';
import { extractApiError } from '../../api/client';
import { fetchAnswerScriptPdfBlobUrl } from '../../api/valuation';
import AlertBanner from './AlertBanner';
import { DownloadIcon } from './Icons';
import Modal from './Modal';

export default function PdfPreviewModal({ open, onClose, script, resource }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  const resourceRef = useRef(resource);
  resourceRef.current = resource;

  const resourceKey = resource?.key ?? null;
  const scriptId = script?.id ?? null;

  useEffect(() => {
    let active = true;
    let createdUrl = '';

    const activeResource = resourceRef.current;
    const hasResource = Boolean(open && resourceKey && activeResource?.fetchBlobUrl);
    const hasScript = Boolean(open && !hasResource && scriptId);

    if (hasResource || hasScript) {
      setLoading(true);
      setError('');
      const loader = hasResource
        ? activeResource.fetchBlobUrl()
        : fetchAnswerScriptPdfBlobUrl(scriptId);

      loader
        .then((url) => {
          if (!active) {
            window.URL.revokeObjectURL(url);
            return;
          }
          createdUrl = url;
          setBlobUrl(url);
        })
        .catch((err) => {
          if (active) {
            setError(
              extractApiError(
                err,
                activeResource?.errorFallback || 'Unable to load PDF document.'
              )
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setBlobUrl('');
      setError('');
    }

    return () => {
      active = false;
      if (createdUrl) {
        window.URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, scriptId, resourceKey]);

  const modalTitle = resource
    ? resource.title || 'PDF Document'
    : script
    ? `Answer Script: ${script.register_number}`
    : 'Answer Script PDF';

  const modalSubtitle = resource
    ? resource.subtitle || ''
    : script
    ? `Packet ${script.packet_number} • ${script.course_code} • ${script.filename || ''}`
    : '';

  const handleDownload = async () => {
    if (!resource?.onDownload) return;
    setDownloading(true);
    try {
      await resource.onDownload();
    } catch (err) {
      setError(extractApiError(err, 'Unable to download PDF document.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      maxWidth="max-w-5xl"
      footer={
        resource?.onDownload ? (
          <>
            <button
              type="button"
              onClick={onClose}
              className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading || loading || Boolean(error)}
              className="dvs-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
            >
              <DownloadIcon className="h-4 w-4" />
              {downloading ? 'Downloading...' : 'Download PDF'}
            </button>
          </>
        ) : undefined
      }
    >
      {error && <AlertBanner type="error" message={error} />}
      {loading && (
        <div className="flex h-[65vh] items-center justify-center rounded-2xl border border-[#EAECEF] bg-[#F7F8FC] text-sm text-[#646A7B]">
          Loading PDF document...
        </div>
      )}
      {!loading && !error && blobUrl && (
        <iframe
          title={modalTitle}
          src={blobUrl}
          className="h-[70vh] w-full rounded-2xl border border-[#E5E8F0] bg-[#F5F6FB]"
        />
      )}
    </Modal>
  );
}
