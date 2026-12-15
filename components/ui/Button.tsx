import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant: "primary" | "secondary";
  icon?: ReactNode;
};

// 48px high pill. Side margins (16px) belong to the layout that places the button.
export function Button({ variant, icon, className = "", children, type = "button", ...rest }: Props) {
  const look =
    variant === "primary"
      ? "bg-orange-500 text-white"
      : "bg-white border border-neutral-500 text-neutral-800";
  return (
    <button
      type={type}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-button disabled:opacity-50 ${look} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
