const DIACRITICS = /\p{Diacritic}/gu;

/**
 * Takes the accents off a text, or off each text of a list. Other values stay as they are.
 *
 * @example
 * removeDiacritics("José") // → "Jose"
 */
export default function removeDiacritics(value: unknown): unknown {
  if (typeof value === "string") {
    return value.normalize("NFD").replace(DIACRITICS, "");
  }
  return Array.isArray(value) ? value.map(removeDiacritics) : value;
}
