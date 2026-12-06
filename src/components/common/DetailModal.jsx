import Modal from './Modal';

export default function DetailModal({
  open,
  onClose,
  title,
  subtitle,
  fields = [],
  actions,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-lg"
      footer={
        <>
          {actions}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#182026] px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Close
          </button>
        </>
      }
    >
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f, idx) => (
          <div
            key={idx}
            className={`rounded-xl border border-slate-100 bg-slate-50/70 p-3 ${
              f.fullWidth ? 'sm:col-span-2' : ''
            }`}
          >
            <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              {f.label}
            </dt>
            <dd className="mt-1 text-sm font-medium text-slate-900">{f.value ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
