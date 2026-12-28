import { describe, expect, it } from "vitest";

import { renderPage } from "./renderPage";

const NO_ENTRY = "The theme has no entry for it";

/** Returns the HTML of the API section of one export, or null if the page has none. */
function getApiSection(html: string, name: string): string | null {
  const start = html.indexOf(`<section id="api-${name}"`);
  if (start === -1) return null;
  const end = html.indexOf("</section>", start);
  // The code block colours its words, so the text of the section is read without the tags.
  return html.slice(start, end).replace(/<[^>]+>/g, "");
}

describe("the theme note of the snackbar page", () => {
  it("tells how to change SnackbarProvider through the entry Snackbar", async () => {
    const html = await renderPage("/components/snackbar");
    const section = getApiSection(html, "SnackbarProvider");

    expect(section).not.toBeNull();
    expect(section).toContain("Change every Snackbar from the theme");
    expect(section).toContain("Snackbar: {");
    expect(section).not.toContain("SnackbarProvider: {");
  });

  it("does not say that the theme has no entry for SnackbarProvider", async () => {
    const html = await renderPage("/components/snackbar");

    expect(getApiSection(html, "SnackbarProvider")).not.toContain(NO_ENTRY);
  });

  it("still says that the theme has no entry for Portal", async () => {
    const html = await renderPage("/components/portal");

    expect(getApiSection(html, "Portal")).toContain(NO_ENTRY);
  });
});
