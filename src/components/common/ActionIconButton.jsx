import { createElement } from 'react';

const VARIANT_CLASSES = {
  view: 'text-[#646A7B] hover:bg-[#EEF2FF] hover:text-[#3E38F5]',
  edit: 'text-[#4A5060] hover:bg-[#F1F3F8] hover:text-[#12131A]',
  delete: 'text-[#E11D48] hover:bg-[#FFF1F2] hover:text-[#BE123C]',
  warning: 'text-[#D97706] hover:bg-[#FFFBEB] hover:text-[#B45309]',
  success: 'text-[#059669] hover:bg-[#ECFDF5] hover:text-[#047857]',
  primary: 'text-[#3E38F5] hover:bg-[#EEF2FF] hover:text-[#2D28C8]',
};

export default function ActionIconButton({
  icon,
  label,
  variant = 'edit',
  onClick,
  disabled = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#3E38F5]/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.edit
      }`}
    >
      {createElement(icon, { className: 'h-4 w-4' })}
    </button>
  );
}
