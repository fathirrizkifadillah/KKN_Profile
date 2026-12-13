"use client";

import { useRef } from "react";
import { TextB, TextIndent } from "@phosphor-icons/react";

export function RichTextareaField({
  label,
  value,
  onChange,
  rows = 4,
  required = false,
  placeholder,
  hint,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  rows?: number;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  function restoreCursor(start: number, end: number) {
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, end);
    });
  }

  function toggleBoldSelection() {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;

    if (start === end) {
      const sample = "teks tebal";
      const next = `${value.slice(0, start)}**${sample}**${value.slice(end)}`;
      onChange(next);
      restoreCursor(start + 2, start + 2 + sample.length);
      return;
    }

    const selected = value.slice(start, end);
    // Unwrap if selection itself or surrounding context already uses **...**
    if (selected.startsWith("**") && selected.endsWith("**") && selected.length >= 4) {
      const inner = selected.slice(2, -2);
      const next = `${value.slice(0, start)}${inner}${value.slice(end)}`;
      onChange(next);
      restoreCursor(start, start + inner.length);
      return;
    }
    if (
      start >= 2 &&
      value.slice(start - 2, start) === "**" &&
      value.slice(end, end + 2) === "**"
    ) {
      const next = `${value.slice(0, start - 2)}${selected}${value.slice(end + 2)}`;
      onChange(next);
      restoreCursor(start - 2, end - 2);
      return;
    }

    const next = `${value.slice(0, start)}**${selected}**${value.slice(end)}`;
    onChange(next);
    restoreCursor(start + 2, end + 2);
  }

  function applyIndentLines(removeIndent = false) {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;

    const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const endBreak = value.indexOf("\n", end);
    const blockEnd = endBreak === -1 ? value.length : endBreak;

    const block = value.slice(lineStart, blockEnd);
    const lines = block.split("\n");
    let firstDelta = 0;

    const updated = lines
      .map((line, idx) => {
        if (removeIndent) {
          const m = line.match(/^(?:\t| {1,4})/);
          if (m) {
            if (idx === 0) firstDelta = -m[0].length;
            return line.slice(m[0].length);
          }
          return line;
        }
        if (idx === 0) firstDelta = 4;
        return `    ${line}`;
      })
      .join("\n");

    const next = `${value.slice(0, lineStart)}${updated}${value.slice(blockEnd)}`;
    const totalDelta = updated.length - block.length;
    onChange(next);
    restoreCursor(
      Math.max(lineStart, start + firstDelta),
      Math.max(lineStart, end + totalDelta)
    );
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
      e.preventDefault();
      toggleBoldSelection();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      applyIndentLines(e.shiftKey);
    }
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-semibold text-ink">{label}</label>
        <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper p-0.5">
          <button
            type="button"
            onClick={toggleBoldSelection}
            title="Tebalkan teks terpilih (Ctrl+B)"
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-bold text-ink transition-colors hover:bg-surface hover:text-maroon"
          >
            <TextB size={13} weight="bold" />
            <span>Bold</span>
          </button>
          <span className="h-3.5 w-px bg-line" aria-hidden="true" />
          <button
            type="button"
            onClick={() => applyIndentLines(false)}
            title="Geser paragraf masuk ke dalam (Tab)"
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-ink transition-colors hover:bg-surface hover:text-maroon"
          >
            <TextIndent size={13} weight="bold" />
            <span>Indent</span>
          </button>
        </div>
      </div>

      <textarea
        ref={ref}
        rows={rows}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full rounded-xl border border-line bg-surface p-3 text-sm leading-relaxed"
      />

      <p className="text-[11px] text-ink-muted">
        {hint ||
          "Blok kata lalu klik Bold (atau Ctrl+B) untuk menebalkan (**teks**). Tekan Tab / klik Indent untuk menjorokkan awal paragraf."}
      </p>
    </div>
  );
}
