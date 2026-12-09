import { useMemo, useState } from "react";
import { FileText, LayoutTemplate, Sparkles, X } from "lucide-react";
import { DOCUMENT_TEMPLATES } from "@/features/templates/data/templates";
import type { DocumentTemplate, TemplateCategory } from "@/types/document";

interface TemplatesPanelProps {
  onSelectTemplate: (template: DocumentTemplate) => void;
  onClose: () => void;
}

type CategoryFilter = "all" | TemplateCategory;

const CATEGORIES: { key: CategoryFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "general", label: "General" },
  { key: "business", label: "Business" },
  { key: "technical", label: "Technical" },
  { key: "academic", label: "Academic" },
  { key: "personal", label: "Personal" },
];

export function TemplatesPanel({
  onSelectTemplate,
  onClose,
}: TemplatesPanelProps) {
  const [category, setCategory] = useState<CategoryFilter>("all");

  const filteredTemplates = useMemo(() => {
    if (category === "all") return DOCUMENT_TEMPLATES;
    return DOCUMENT_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  return (
    <aside
      aria-label="Document Templates"
      className="flex h-full w-72 flex-col border-r border-slate-200 bg-white text-slate-800 [[data-theme='dark']_&]:border-slate-800 [[data-theme='dark']_&]:bg-[#171a23] [[data-theme='dark']_&]:text-slate-200 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#f5efe6] [[data-theme='sepia']_&]:text-[#2c241b]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="h-4 w-4 text-indigo-600 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:text-amber-800" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600 [[data-theme='dark']_&]:text-slate-300 [[data-theme='sepia']_&]:text-[#5c4d3c]">
            Templates
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close Templates"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 [[data-theme='dark']_&]:hover:bg-slate-800 [[data-theme='dark']_&]:hover:text-slate-200 [[data-theme='sepia']_&]:hover:bg-[#e8decb]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-1 border-b border-slate-200 px-3 py-2.5 [[data-theme='dark']_&]:border-slate-800 [[data-theme='sepia']_&]:border-[#d8cbb8]">
        {CATEGORIES.map((item) => {
          const active = category === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setCategory(item.key)}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                active
                  ? "bg-indigo-600 text-white [[data-theme='dark']_&]:bg-indigo-500 [[data-theme='sepia']_&]:bg-amber-800"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 [[data-theme='dark']_&]:bg-slate-800 [[data-theme='dark']_&]:text-slate-300 [[data-theme='dark']_&]:hover:bg-slate-700 [[data-theme='sepia']_&]:bg-[#eae2d6] [[data-theme='sepia']_&]:text-[#5c4d3c] [[data-theme='sepia']_&]:hover:bg-[#dfd3c0]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Template cards */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
        {filteredTemplates.map((template) => (
          <div
            key={template.id}
            className="group rounded-xl border border-slate-200 bg-white p-3 transition hover:border-indigo-300 hover:shadow-xs [[data-theme='dark']_&]:border-slate-700/80 [[data-theme='dark']_&]:bg-[#1e2230] [[data-theme='dark']_&]:hover:border-indigo-500/50 [[data-theme='sepia']_&]:border-[#d8cbb8] [[data-theme='sepia']_&]:bg-[#faf5ee] [[data-theme='sepia']_&]:hover:border-amber-700/50"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 [[data-theme='dark']_&]:bg-indigo-500/15 [[data-theme='dark']_&]:text-indigo-400 [[data-theme='sepia']_&]:bg-amber-900/10 [[data-theme='sepia']_&]:text-amber-800">
                  {template.id === "blank" ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-800 [[data-theme='dark']_&]:text-slate-100 [[data-theme='sepia']_&]:text-[#2c241b]">
                    {template.name}
                  </h3>
                  <span className="text-[10px] capitalize text-slate-400 [[data-theme='dark']_&]:text-slate-500 [[data-theme='sepia']_&]:text-[#7a6a57]">
                    {template.category}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-slate-500 [[data-theme='dark']_&]:text-slate-400 [[data-theme='sepia']_&]:text-[#6b5b47]">
              {template.description}
            </p>

            <button
              type="button"
              onClick={() => onSelectTemplate(template)}
              className="mt-2.5 w-full rounded-lg border border-indigo-200 bg-indigo-50/70 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white [[data-theme='dark']_&]:border-indigo-500/30 [[data-theme='dark']_&]:bg-indigo-500/15 [[data-theme='dark']_&]:text-indigo-300 [[data-theme='dark']_&]:hover:bg-indigo-500 [[data-theme='dark']_&]:hover:text-white [[data-theme='sepia']_&]:border-amber-800/30 [[data-theme='sepia']_&]:bg-amber-900/10 [[data-theme='sepia']_&]:text-amber-900 [[data-theme='sepia']_&]:hover:bg-amber-800 [[data-theme='sepia']_&]:hover:text-white"
            >
              Use Template
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}
