const TONES = {
  emerald: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  green: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  amber: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  rose: 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]',
  red: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
  blue: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  slate: 'border-[#E2E6F0] bg-[#F4F6FA] text-[#475569]',
  teal: 'border-[#DCE3FF] bg-[#EEF2FF] text-[#3E38F5]',
  navy: 'border-[#DCE3FF] bg-[#EEF2FF] text-[#3E38F5]',
  sage: 'border-[#DCE3FF] bg-[#EEF2FF] text-[#3E38F5]',
  indigo: 'border-[#DCE3FF] bg-[#EEF2FF] text-[#3E38F5]',
};

export default function StatusBadge({ label, tone = 'slate' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        TONES[tone] || TONES.slate
      }`}
    >
      {label}
    </span>
  );
}
