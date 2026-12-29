/** Small words that stay lowercase unless they start the title. */
const SMALL_WORDS = new Set(["and", "or", "of", "to", "with"]);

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
 * words (`and`, `or`, `of`, `to`, `with`) lowercase unless first, and code names
 * such as `TextField` or `useMediaQuery` left as they are.
 */
export function toTitleCase(text: string): string {
  const words = text.trim().split(/\s+/);
  if (words.length === 1 && words[0] === "") return text;

  return words
    .map((raw, index) => {
      const match = /^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/.exec(raw);
      if (match == null) return raw;
      const [, lead = "", core = "", trail = ""] = match;
      if (core.length === 0) return raw;
      if (isCodeWord(core)) return `${lead}${core}${trail}`;
      if (index > 0 && SMALL_WORDS.has(core.toLowerCase())) {
        return `${lead}${core.toLowerCase()}${trail}`;
      }
      return `${lead}${capitaliseWord(core)}${trail}`;
    })
    .join(" ");
}
