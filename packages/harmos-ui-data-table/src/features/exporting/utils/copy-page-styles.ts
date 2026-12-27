/** Resolves when a stylesheet is ready. A failed one leaves the print without its rules. */
function waitForStylesheet(link: HTMLLinkElement): Promise<void> {
  return new Promise((resolve) => {
    link.addEventListener("load", () => resolve());
    link.addEventListener("error", () => {
      console.warn(`The print has no styles from ${link.href}.`);
      resolve();
    });
  });
}

/** Returns the rules of a `style` element, also the ones that a script added without text. */
function readRules({ sheet, textContent }: HTMLStyleElement) {
  if (sheet == null) return textContent;
  const rules: Array<string> = [];
  for (const rule of sheet.cssRules) rules.push(rule.cssText);
  return rules.join("\n");
}

/** Copies the styles of the page into the page to print, and waits for its stylesheets. */
export default async function copyPageStyles(
  page: Document,
  printDocument: Document,
): Promise<void> {
  const stylesheets: Array<Promise<void>> = [];
  // In the order of the page, because a later rule wins.
  for (const source of page.querySelectorAll("style, link")) {
    if (source instanceof HTMLStyleElement) {
      const style = printDocument.createElement("style");
      style.media = source.media;
      // The content security policy of the page can ask for its nonce.
      style.nonce = source.nonce;
      style.textContent = readRules(source);
      printDocument.head.append(style);
      continue;
    }
    if (!(source instanceof HTMLLinkElement)) continue;
    if (!source.relList.contains("stylesheet") || source.disabled) continue;
    const link = printDocument.createElement("link");
    link.rel = "stylesheet";
    link.media = source.media;
    link.nonce = source.nonce;
    link.crossOrigin = source.crossOrigin;
    // The full address, because the page to print has no address of its own.
    link.href = source.href;
    stylesheets.push(waitForStylesheet(link));
    printDocument.head.append(link);
  }
  await Promise.all(stylesheets);
}
