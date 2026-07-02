/**
 * Tolerant JSON extraction for AI responses.
 *
 * Models sometimes wrap JSON in ```json fences or add stray prose despite instructions.
 * This safely extracts and parses the first valid JSON object/array, returning null on
 * failure instead of throwing — callers decide how to degrade.
 */

export function extractJson<T = unknown>(raw: string): T | null {
  if (!raw) return null;
  let text = raw.trim();

  // Strip markdown code fences if present.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  // Fast path: whole string is JSON.
  try {
    return JSON.parse(text) as T;
  } catch {
    /* fall through to substring extraction */
  }

  // Find the first balanced { … } or [ … ] region.
  const start = text.search(/[{[]/);
  if (start === -1) return null;
  const open = text[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        const candidate = text.slice(start, i + 1);
        try {
          return JSON.parse(candidate) as T;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}
