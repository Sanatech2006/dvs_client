import Modal from './Modal';

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  warning = false,
  success = false,
  loading = false,
}) {
  const confirmVariant = danger
    ? 'dvs-btn-delete'
    : warning
    ? 'dvs-btn-warning'
    : success
    ? 'dvs-btn-success'
    : 'dvs-btn-primary';

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      maxWidth="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-full px-5 py-2 text-sm font-semibold ${confirmVariant}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[#4A5060]">{message}</p>
    </Modal>
  );
}
