import type { ButtonHTMLAttributes } from "react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> & { selected: boolean };

export function Chip({ selected, className = "", children, type = "button", ...rest }: Props) {
  const look = selected
    ? "bg-brand-green text-white border border-brand-green"
    : "bg-white border border-neutral-500 text-neutral-800";
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-body-small ${look} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
