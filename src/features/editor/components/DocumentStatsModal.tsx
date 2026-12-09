import { Dialog } from "@/components/ui";
import type { DocumentStats, DocumentTab } from "@/types/document";

interface DocumentStatsModalProps {
  open: boolean;
  onClose: () => void;
  stats: DocumentStats;
  tab: DocumentTab;
}

export function DocumentStatsModal({
  open,
  onClose,
  stats,
  tab,
}: DocumentStatsModalProps) {
  const rows: { label: string; value: string }[] = [
    { label: "Words", value: stats.words.toLocaleString() },
    { label: "Characters (with spaces)", value: stats.characters.toLocaleString() },
    {
      label: "Characters (without spaces)",
      value: stats.charactersNoSpaces.toLocaleString(),
    },
    { label: "Paragraphs", value: stats.paragraphs.toLocaleString() },
    {
      label: "Estimated reading time",
      value:
        stats.readingTimeMinutes === 0
          ? "< 1 minute"
          : `${stats.readingTimeMinutes} min (at 225 wpm)`,
    },
    { label: "Format", value: `.${tab.format}` },
    {
      label: "Comments",
      value: `${tab.comments.length} total (${tab.comments.filter((c) => !c.resolved).length} open)`,
    },
    { label: "Saved Snapshots", value: String(tab.snapshots.length) },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Document Statistics"
      description={tab.title}
    >
      <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between px-3.5 py-2.5 text-xs"
          >
            <span className="text-[var(--text-secondary)]">{row.label}</span>
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </Dialog>
  );
}
