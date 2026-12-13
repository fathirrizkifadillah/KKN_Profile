import { parseRichParagraphs } from "@/lib/rich-text";

export function RichInlineText({
  text,
  autoProseIndent = false,
  className = "",
}: {
  text: string;
  autoProseIndent?: boolean;
  className?: string;
}) {
  const paragraphs = parseRichParagraphs(text, { autoProseIndent });
  return (
    <div className={`space-y-2 ${className}`}>
      {paragraphs.map((p, idx) =>
        p.text === "" ? (
          <div key={idx} className="h-2" aria-hidden="true" />
        ) : (
          <p
            key={idx}
            style={
              p.indentLevel > 0
                ? { textIndent: `${p.indentLevel * 1.5}rem` }
                : undefined
            }
          >
            {p.segments.map((seg, sIdx) =>
              seg.bold ? (
                <strong key={sIdx} className="font-semibold text-ink">
                  {seg.text}
                </strong>
              ) : (
                <span key={sIdx}>{seg.text}</span>
              )
            )}
          </p>
        )
      )}
    </div>
  );
}
