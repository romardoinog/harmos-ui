/** Small words that stay lowercase unless they are the first or last word. */
const SMALL_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "but",
  "or",
  "nor",
  "for",
  "so",
  "yet",
  "as",
  "at",
  "by",
  "in",
  "of",
  "on",
  "per",
  "to",
  "via",
  "vs",
  "with",
]);

/**
 * True when the word is already a code name (TextField, useMediaQuery, API) and
 * must keep its letters.
 */
function isCodeWord(word: string): boolean {
  if (/^[A-Z0-9]{2,}$/.test(word)) return true;
  if (/[a-z][A-Z]/.test(word) || /[A-Z].*[A-Z]/.test(word)) return true;
  return false;
}

/** Capitalises the first letter of a plain word; leaves other letters lowercase. */
function capitaliseWord(word: string): string {
  if (word.length === 0) return word;
  return word.charAt(0).toLocaleUpperCase() + word.slice(1).toLocaleLowerCase();
}

/**
 * Formats one word (possibly hyphenated). The first hyphen part is always
 * capitalised; later parts are capitalised unless they are minor words. The last
 * part of the last word is capitalised even when it is a minor word.
 */
function formatCore(
  core: string,
  isEdge: boolean,
  isLastWord: boolean,
): string {
  if (!core.includes("-")) {
    if (isCodeWord(core)) return core;
    if (!isEdge && SMALL_WORDS.has(core.toLowerCase())) {
      return core.toLowerCase();
    }
    return capitaliseWord(core);
  }

  const parts = core.split("-");
  return parts
    .map((part, partIndex) => {
      if (part.length === 0) return part;
      if (isCodeWord(part)) return part;
      if (partIndex === 0) return capitaliseWord(part);
      const isLastPart = partIndex === parts.length - 1;
      if (SMALL_WORDS.has(part.toLowerCase()) && !(isLastWord && isLastPart)) {
        return part.toLowerCase();
      }
      return capitaliseWord(part);
    })
    .join("-");
}

/** Formats one plain segment, keeping leading and trailing marks. */
function formatPlain(raw: string, index: number, last: number): string {
  const match = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(raw);
  if (match == null) return raw;
  const [, lead = "", core = "", trail = ""] = match;
  if (core.length === 0) return raw;
  const isEdge = index === 0 || index === last;
  return `${lead}${formatCore(core, isEdge, index === last)}${trail}`;
}

/** Formats a whitespace token that may hold inline-code placeholders. */
function formatToken(
  token: string,
  index: number,
  last: number,
  codes: ReadonlyArray<string>,
): string {
  const parts = token.split(/(\uE000\d+\uE001)/);
  return parts
    .map((part) => {
      const codeMatch = /^\uE000(\d+)\uE001$/.exec(part);
      if (codeMatch != null) {
        return codes[Number(codeMatch[1])] ?? part;
      }
      if (part.length === 0) return part;
      return formatPlain(part, index, last);
    })
    .join("");
}

/**
 * Formats a navigation label in Title Case: each major word capitalised, small
 * words lowercase unless first or last, and code names such as `TextField` or
 * `useMediaQuery` left as they are. Text in backticks stays unchanged. Each
 * part of a hyphenated word is capitalised, with minor-word rules on parts
 * after the first, except the last part of the last word.
 */
export function toTitleCase(text: string): string {
  const trimmed = text.trim();
  if (trimmed === "") return text;

  const codes: Array<string> = [];
  const masked = trimmed.replace(/`[^`]*`/g, (code) => {
    const index = codes.length;
    codes.push(code);
    return `\uE000${index}\uE001`;
  });

  const tokens = masked.split(/\s+/);
  const last = tokens.length - 1;
  return tokens
    .map((token, index) => formatToken(token, index, last, codes))
    .join(" ");
}
