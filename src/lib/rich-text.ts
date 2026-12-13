export interface InlineBoldSegment {
  text: string;
  bold: boolean;
}

export interface ParsedRichParagraph {
  text: string;
  indentLevel: number;
  isListOrNumbered: boolean;
  segments: InlineBoldSegment[];
}

export function parseInlineBoldSegments(rawText: string): InlineBoldSegment[] {
  const input = rawText ?? "";
  if (!input) return [];

  const segments: InlineBoldSegment[] = [];
  let i = 0;
  let bold = false;
  let buffer = "";

  const pushBuf = (flag: boolean) => {
    if (!buffer) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.bold === flag) {
      prev.text += buffer;
    } else {
      segments.push({ text: buffer, bold: flag });
    }
    buffer = "";
  };

  while (i < input.length) {
    if (input[i] === "*" && input[i + 1] === "*") {
      const closingIdx = input.indexOf("**", i + 2);
      if (!bold && closingIdx === -1) {
        // Unclosed ** at end: keep literal asterisks cleanly
        buffer += "**";
        i += 2;
        continue;
      }
      pushBuf(bold);
      bold = !bold;
      i += 2;
      continue;
    }
    buffer += input[i];
    i += 1;
  }

  pushBuf(bold);
  return segments;
}

export function stripRichMarkdown(rawText: string): string {
  return parseInlineBoldSegments(rawText)
    .map((s) => s.text)
    .join("");
}

function measureLeadingIndentLevel(line: string): {
  cleaned: string;
  indentLevel: number;
} {
  let idx = 0;
  let spaceScore = 0;
  while (idx < line.length) {
    const ch = line[idx];
    if (ch === "\t") {
      spaceScore += 4;
      idx += 1;
    } else if (ch === " ") {
      spaceScore += 1;
      idx += 1;
    } else {
      break;
    }
  }
  const cleaned = line.slice(idx).trimEnd();
  // Require at least 2 leading spaces or 1 tab so accidental single space isn't treated as indent
  const indentLevel =
    spaceScore >= 2 ? Math.min(3, Math.max(1, Math.round(spaceScore / 4))) : 0;
  return { cleaned, indentLevel };
}

function isGreetingOrShortHeader(text: string): boolean {
  const plain = stripRichMarkdown(text).trim();
  return /^dengan\s+hormat[,.]?$/i.test(plain);
}

export function parseRichParagraphs(
  rawText: string,
  opts?: { autoProseIndent?: boolean }
): ParsedRichParagraph[] {
  const raw = (rawText || "").replace(/\r\n/g, "\n");
  if (!raw.trim()) {
    return [
      {
        text: "-",
        indentLevel: 0,
        isListOrNumbered: false,
        segments: [{ text: "-", bold: false }],
      },
    ];
  }

  // Only split inline numbered items when text doesn't already use explicit newlines cleanly
  const normalized = raw.includes("\n")
    ? raw
    : raw
        .replace(/\s+(?=\d+\.\s)/g, "\n")
        .replace(/\s+(?=-\s+[A-Z0-9])/g, "\n");

  const lines = normalized.split("\n");
  const result: ParsedRichParagraph[] = [];

  for (const rawLine of lines) {
    const { cleaned, indentLevel } = measureLeadingIndentLevel(rawLine);
    if (!cleaned) {
      // Preserve intentional blank spacer lines between paragraphs
      if (result.length > 0 && result[result.length - 1].text !== "") {
        result.push({
          text: "",
          indentLevel: 0,
          isListOrNumbered: false,
          segments: [],
        });
      }
      continue;
    }

    const plain = stripRichMarkdown(cleaned);
    const isListOrNumbered = /^(?:\d+[.)]\s+|-\s+|•\s+)/.test(plain);

    const finalIndent =
      indentLevel > 0
        ? indentLevel
        : opts?.autoProseIndent &&
            !isListOrNumbered &&
            !isGreetingOrShortHeader(cleaned)
          ? 1
          : 0;

    result.push({
      text: cleaned,
      indentLevel: finalIndent,
      isListOrNumbered,
      segments: parseInlineBoldSegments(cleaned),
    });
  }

  while (result.length > 0 && result[result.length - 1].text === "") {
    result.pop();
  }

  return result.length > 0
    ? result
    : [
        {
          text: "-",
          indentLevel: 0,
          isListOrNumbered: false,
          segments: [{ text: "-", bold: false }],
        },
      ];
}
