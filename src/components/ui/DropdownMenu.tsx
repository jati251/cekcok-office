import * as RadixDropdown from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";

export const DropdownMenu = RadixDropdown.Root;
export const DropdownMenuTrigger = RadixDropdown.Trigger;
export const DropdownMenuSub = RadixDropdown.Sub;

export function DropdownMenuContent({
  children,
  align = "start",
  sideOffset = 6,
  className = "",
}: {
  children: ReactNode;
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
}) {
  return (
    <RadixDropdown.Portal>
      <RadixDropdown.Content
        align={align}
        sideOffset={sideOffset}
        className={`z-50 min-w-[190px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[13px] text-[var(--text-primary)] shadow-[var(--shadow-popover)] select-none ${className}`}
      >
        {children}
      </RadixDropdown.Content>
    </RadixDropdown.Portal>
  );
}

export function DropdownMenuSubContent({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <RadixDropdown.Portal>
      <RadixDropdown.SubContent
        sideOffset={6}
        className={`z-50 min-w-[200px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[13px] text-[var(--text-primary)] shadow-[var(--shadow-popover)] select-none ${className}`}
      >
        {children}
      </RadixDropdown.SubContent>
    </RadixDropdown.Portal>
  );
}

export function DropdownMenuItem({
  children,
  onSelect,
  disabled,
  danger,
  shortcut,
  className = "",
}: {
  children: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  danger?: boolean;
  shortcut?: string;
  className?: string;
}) {
  return (
    <RadixDropdown.Item
      onSelect={onSelect}
      disabled={disabled}
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-40 ${
        danger
          ? "text-[var(--danger)] data-[highlighted]:bg-[var(--danger)]/10"
          : "text-[var(--text-primary)] data-[highlighted]:bg-[var(--bg-hover)]"
      } ${className}`}
    >
      <span className="flex items-center gap-2 truncate">{children}</span>
      {shortcut ? (
        <span className="ml-auto font-mono text-[11px] text-[var(--text-muted)]">
          {shortcut}
        </span>
      ) : null}
    </RadixDropdown.Item>
  );
}

export function DropdownMenuSubTrigger({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <RadixDropdown.SubTrigger
      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[var(--text-primary)] outline-none transition-colors data-[highlighted]:bg-[var(--bg-hover)] data-[state=open]:bg-[var(--bg-hover)] ${className}`}
    >
      {children}
    </RadixDropdown.SubTrigger>
  );
}

export function DropdownMenuSeparator() {
  return (
    <RadixDropdown.Separator className="my-1.5 h-px bg-[var(--border-subtle)]" />
  );
}

export function DropdownMenuLabel({ children }: { children: ReactNode }) {
  return (
    <RadixDropdown.Label className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
      {children}
    </RadixDropdown.Label>
  );
}
