const LETTER_COUNT = 26;
const CODE_BEFORE_A = 64;

/**
 * Returns the letters of a column position, counted from 1.
 *
 * @example
 * toColumnLetters(28) // → "AB"
 */
export function toColumnLetters(position: number): string {
  let letters = "";
  for (let rest = position; rest > 0; ) {
    const digit = (rest - 1) % LETTER_COUNT;
    letters = String.fromCharCode(CODE_BEFORE_A + 1 + digit) + letters;
    rest = (rest - 1 - digit) / LETTER_COUNT;
  }
  return letters;
}

/** Returns the position of column letters: `AB` is 28. The letter case does not count. */
export function fromColumnLetters(letters: string): number {
  let position = 0;
  for (const letter of letters.toUpperCase()) {
    position = position * LETTER_COUNT + letter.charCodeAt(0) - CODE_BEFORE_A;
  }
  return position;
}
