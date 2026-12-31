/** Returns null if the page is not secure, because the browser then has no clipboard. */
function getClipboard(): Clipboard | null {
  return "clipboard" in navigator ? navigator.clipboard : null;
}

/** Puts a text on the clipboard. Call it only while a person presses a key or clicks. */
export async function writeClipboard(text: string): Promise<void> {
  try {
    await getClipboard()?.writeText(text);
  } catch (error) {
    // The person or the browser refused, and the table itself goes on.
    console.error(error);
  }
}

/** Reads the clipboard. Returns null if the person or the browser refuses. */
export async function readClipboard(): Promise<string | null> {
  try {
    return (await getClipboard()?.readText()) ?? null;
  } catch {
    return null;
  }
}
