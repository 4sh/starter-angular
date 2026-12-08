/**
 * Keyboard entry of `ui-datepicker`'s typeable trigger (FSHSP-289). Three rules, no exception:
 *
 * 1. The text already in the field is never rewritten. A separator is only added when the digit
 *    that needs it is typed (`08` stays `08`, `081` becomes `08/1`), so there is never a
 *    separator ahead of the caret to fight with: deletions are left to the browser.
 * 2. Every field has a maximum width (`2/2/4`). At the end of the text, a character past a full
 *    field goes to the next one, behind its separator; anywhere else, or past the last field, it
 *    is refused. A typed separator closes a non-empty field (`8/`).
 * 3. Values are not checked here: `8`, `81` or `13` are kept as typed, the blur/Enter parse
 *    decides.
 *
 * A text that doesn't fit the template at all (a custom `dateFormat`'s own output, say) gets no
 * help: the edit is kept as is.
 */

/** One part of the typing template: a field of at most `width` characters, or a separator. */
export type TypingPart =
  | { kind: 'field'; width: number; accepts: RegExp }
  | { kind: 'literal'; text: string; alt?: string };

export const DIGITS = /^\d$/;
export const LETTERS = /^[a-z]$/i;

/** Where `text` ends in the template: inside part `part`, `length` characters into it. */
interface TemplateEnd {
  part: number;
  length: number;
  /** The separator variant matched so far, when the text ends inside a separator. */
  literal?: string;
}

/** Reads `text` against the template; `null` when it doesn't fit (a field over its width, a
 *  character no part accepts, more text than the template holds). */
function locateEnd(text: string, parts: readonly TypingPart[]): TemplateEnd | null {
  let i = 0;
  for (let k = 0; k < parts.length; k++) {
    const part = parts[k];
    if (part.kind === 'field') {
      let n = 0;
      while (n < part.width && i < text.length && part.accepts.test(text[i])) {
        n++;
        i++;
      }
      if (i === text.length) return { part: k, length: n };
      continue;
    }
    const rest = text.slice(i);
    const variants = part.alt ? [part.text, part.alt] : [part.text];
    const full = variants.find((v) => rest.startsWith(v));
    if (full) {
      i += full.length;
      continue;
    }
    const partial = variants.find((v) => v.startsWith(rest));
    return partial ? { part: k, length: rest.length, literal: partial } : null;
  }
  return null; // text left over past the last field
}

/** `text` fits the template (possibly incomplete). */
export function fitsTemplate(text: string, parts: readonly TypingPart[]): boolean {
  return locateEnd(text, parts) !== null;
}

/** Appends `ch` at the end of `text` under rules 1 and 2; `null` when it is refused. */
function appendChar(text: string, ch: string, parts: readonly TypingPart[]): string | null {
  const end = locateEnd(text, parts);
  if (!end) return null;
  const part = parts[end.part];
  if (part.kind === 'literal') {
    // The text stops inside a separator (part of " - " deleted): complete it first.
    const rest = (end.literal ?? part.text).slice(end.length);
    const next = parts[end.part + 1];
    if (next?.kind === 'field' && next.accepts.test(ch)) return text + rest + ch;
    return rest.includes(ch) ? text + rest : null;
  }
  if (end.length < part.width && part.accepts.test(ch)) return text + ch;
  const separator = parts[end.part + 1];
  const next = parts[end.part + 2];
  if (separator?.kind !== 'literal' || next?.kind !== 'field' || end.length === 0) return null;
  if (end.length === part.width && next.accepts.test(ch)) return text + separator.text + ch;
  return !part.accepts.test(ch) && separator.text.includes(ch) ? text + separator.text : null;
}

/**
 * The text to keep after the browser turned `prev` into `next`, or `null` to refuse the edit
 * (keep `prev`). Deletions pass as they are; an insertion at the end of the text goes through
 * {@link appendChar} one character at a time (a paste included), anywhere else it is kept only if
 * the result still fits the template.
 */
export function applyTypedEdit(
  prev: string,
  next: string,
  parts: readonly TypingPart[],
): string | null {
  if (!fitsTemplate(prev, parts)) return next;
  let start = 0;
  while (start < prev.length && start < next.length && prev[start] === next[start]) start++;
  let tail = 0;
  const maxTail = Math.min(prev.length, next.length) - start;
  while (tail < maxTail && prev[prev.length - 1 - tail] === next[next.length - 1 - tail]) tail++;
  const inserted = next.slice(start, next.length - tail);
  if (!inserted) return next;
  if (tail > 0) return fitsTemplate(next, parts) ? next : null;
  const head = prev.slice(0, start);
  let text = head;
  for (const ch of inserted) text = appendChar(text, ch, parts) ?? text;
  return text === head ? null : text;
}
