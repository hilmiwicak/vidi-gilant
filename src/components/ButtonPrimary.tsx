import { Icon } from './Icon';

type ButtonPrimaryProps = {
  label: string;
  icon?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  /** The component is 60 px tall; the screens use 64 px. */
  height?: number;
  className?: string;
  labelClassName?: string;
};

/** The ink primary button from the approved frames: icon and label, radius 20. */
export function ButtonPrimary({
  label,
  icon,
  onClick,
  type = 'button',
  disabled = false,
  height = 60,
  className = '',
  labelClassName = '',
}: ButtonPrimaryProps) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ height }}
      className={`flex shrink-0 items-center justify-center gap-2.5 rounded-control bg-ink px-6 text-xl font-bold text-on-ink disabled:opacity-60 ${className}`}
    >
      {icon ? <Icon name={icon} size={26} /> : null}
      <span className={labelClassName}>{label}</span>
    </button>
  );
}
