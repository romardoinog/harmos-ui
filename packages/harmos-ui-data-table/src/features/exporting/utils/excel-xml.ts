/** The longest text that Excel accepts in one cell. */
const MAX_TEXT_LENGTH = 32_767;

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

/** Whether XML 1.0 allows a character. It has no form for most control characters. */
function isAllowed(code: number) {
  if (code < 0x20) return code === 0x09 || code === 0x0a || code === 0x0d;
  return code !== 0xfffe && code !== 0xffff;
}

/** Escapes a text for XML and drops the characters that would break the file. */
export function escapeXml(text: string): string {
  let safeText = "";
  for (let i = 0, len = text.length; i < len; i++) {
    if (isAllowed(text.charCodeAt(i))) safeText += text.charAt(i);
  }
  return safeText.replace(/[&<>"']/g, (character) => ENTITIES[character] ?? "");
}

/** Returns the XML of a cell text. Excel shows a longer text as a broken file, so it is cut. */
export function toCellTextXml(text: string): string {
  const plainText = text
    .replace(/\r\n?/g, "\n")
    .slice(0, MAX_TEXT_LENGTH)
    // Excel reads `_x0041_` as the character A, so a typed one needs an escaped `_`.
    .replace(/_(?=x[0-9a-f]{4}_)/gi, "_x005F_");
  return `<is><t xml:space="preserve">${escapeXml(plainText)}</t></is>`;
}
