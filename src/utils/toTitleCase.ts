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
  if (/^[a-z]+[A-Z]/.test(word)) return true;
  return false;
}

/** Capitalises the first letter of a plain word; leaves other letters lowercase. */
function capitaliseWord(word: string): string {
  if (word.length === 0) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Formats a navigation label in Title Case: each major word capitalised, small
 * words lowercase unless first or last, and code names such as `TextField` or
 * `useMediaQuery` left as they are.
 */
export function toTitleCase(text: string): string {
  const words = text.trim().split(/\s+/);
  if (words.length === 1 && words[0] === "") return text;

  const last = words.length - 1;
  return words
    .map((raw, index) => {
      const match = /^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/.exec(raw);
      if (match == null) return raw;
      const [, lead = "", core = "", trail = ""] = match;
      if (core.length === 0) return raw;
      if (isCodeWord(core)) return `${lead}${core}${trail}`;
      const isEdge = index === 0 || index === last;
      if (!isEdge && SMALL_WORDS.has(core.toLowerCase())) {
        return `${lead}${core.toLowerCase()}${trail}`;
      }
      return `${lead}${capitaliseWord(core)}${trail}`;
    })
    .join(" ");
}
