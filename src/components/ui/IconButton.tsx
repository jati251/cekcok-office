import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Tooltip } from "./Tooltip";

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  shortcut?: string;
  active?: boolean;
  size?: "xs" | "sm" | "md";
  children: ReactNode;
}

export function IconButton({
  label,
  shortcut,
  active = false,
  size = "sm",
  className = "",
  type = "button",
  disabled,
  children,
  ...rest
}: IconButtonProps) {
  const sizeClass =
    size === "xs"
      ? "h-6 w-6 rounded"
      : size === "md"
        ? "h-8 w-8 rounded-lg"
        : "h-7 w-7 rounded-md";

  const stateClass = active
    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
    : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]";

  const button = (
    <button
      type={type}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active || undefined}
      className={`inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:pointer-events-none disabled:opacity-40 cursor-pointer ${sizeClass} ${stateClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );

  if (!label) {
    return button;
  }

  return (
    <Tooltip content={label} shortcut={shortcut}>
      {button}
    </Tooltip>
  );
}
