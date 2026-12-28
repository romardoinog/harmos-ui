import { type Table } from "../../../core/table";
import { type PrintExportOptions } from "../types";
import copyPageStyles from "./copy-page-styles";
import createPrintTable from "./create-print-table";
import { FOOTER_ATTRIBUTE, TOOLBAR_ATTRIBUTE } from "./print-attributes";

const PRINT_STYLE = `
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid #c4c4c4; padding: 4px 8px; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
`;

/** Adds an empty page that a person cannot see, and waits until it is ready. */
async function openPrintFrame(page: Document, title: string) {
  const frame = page.createElement("iframe");
  frame.title = title;
  frame.setAttribute("aria-hidden", "true");
  // Without a size, but still displayed: a browser does not print a frame with `display: none`.
  frame.style.cssText =
    "position:fixed;inset:0 auto auto 0;width:0;height:0;border:0";
  frame.srcdoc = "<!DOCTYPE html><html><head></head><body></body></html>";
  await new Promise<void>((resolve) => {
    frame.addEventListener("load", () => resolve(), { once: true });
    page.body.append(frame);
  });
  return frame;
}

/** Copies what a theme sets on an element: its classes, its direction and its data attributes. */
function copyTheme(source: HTMLElement, target: HTMLElement) {
  for (const { name: attribute, value } of source.attributes) {
    const isTheme =
      attribute === "class" ||
      attribute === "dir" ||
      attribute === "lang" ||
      attribute.startsWith("data-");
    if (isTheme) target.setAttribute(attribute, value);
  }
}

function copyPart(table: Table, printDocument: Document, attribute: string) {
  const part = table.elements.root?.querySelector(`[${attribute}]`);
  if (part == null) return;
  printDocument.body.append(printDocument.importNode(part, true));
}

async function fillPage(
  table: Table,
  page: Document,
  printDocument: Document,
  options: PrintExportOptions,
) {
  const { copyStyles = true, pageStyle, bodyClassName } = options;
  const { body, head, documentElement } = printDocument;
  copyTheme(page.documentElement, documentElement);
  copyTheme(page.body, body);
  if (bodyClassName != null) body.className += ` ${bodyClassName}`;

  if (options.hideToolbar !== true) {
    copyPart(table, printDocument, TOOLBAR_ATTRIBUTE);
  }
  body.append(createPrintTable(table, printDocument, options));
  if (options.hideFooter !== true) {
    copyPart(table, printDocument, FOOTER_ATTRIBUTE);
  }

  const selector = "style[nonce], link[nonce]";
  const nonce = page.querySelector<HTMLElement>(selector)?.nonce ?? "";
  const addStyle = (css: string) => {
    const style = printDocument.createElement("style");
    // The frame has the content security policy of the page, which can ask for its nonce.
    style.nonce = nonce;
    style.textContent = css;
    head.append(style);
  };
  addStyle(PRINT_STYLE);
  if (copyStyles) await copyPageStyles(page, printDocument);
  // The style of the app comes last, so it wins.
  if (pageStyle != null) {
    addStyle(typeof pageStyle === "function" ? pageStyle() : pageStyle);
  }
}

/** Opens the print dialog of the browser with the table alone, in a hidden frame. */
export default async function printTable(
  table: Table,
  options: PrintExportOptions,
): Promise<void> {
  const page = table.elements.root?.ownerDocument ?? document;
  const pageTitle = page.title;
  const title = options.fileName ?? pageTitle;
  const frame = await openPrintFrame(page, title);
  const { contentDocument: printDocument, contentWindow: printWindow } = frame;
  try {
    if (printDocument == null || printWindow == null) {
      throw new Error("The browser did not open the page to print.");
    }
    printDocument.title = title;
    await fillPage(table, page, printDocument, options);
    printWindow.addEventListener("afterprint", () => frame.remove());
    // Some browsers name the saved file after the page and not after the frame.
    page.title = title;
    printWindow.print();
  } catch (error) {
    frame.remove();
    throw error;
  } finally {
    page.title = pageTitle;
  }
}
