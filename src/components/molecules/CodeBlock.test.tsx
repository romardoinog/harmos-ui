import { renderToString } from "react-dom/server";
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import { describe, expect, it } from "vitest";

import CodeBlock from "./CodeBlock";

/** Plain text keeps each line in one piece, so the HTML holds it as written. */
function renderCode(lineCount: number, isShort: boolean): string {
  const code = Array.from(
    { length: lineCount },
    (_, index) => `row-${index + 1}.`,
  ).join("\n");
  return renderToString(
    <SnackbarProvider>
      <CodeBlock code={code} language="text" isShort={isShort} />
    </SnackbarProvider>,
  ).replaceAll("<!-- -->", "");
}

describe("a block of code", () => {
  it("shows 20 lines whole, also when it starts short", () => {
    const html = renderCode(20, true);

    expect(html).toContain("row-20.");
    expect(html).not.toContain("Show all");
  });

  it("cuts 21 lines to 16 when it starts short", () => {
    const html = renderCode(21, true);

    expect(html).toContain("row-16.");
    expect(html).not.toContain("row-17.");
    expect(html).toContain("Show all 21 lines");
  });

  it("shows every line when it does not start short", () => {
    const html = renderCode(21, false);

    expect(html).toContain("row-21.");
    expect(html).not.toContain("Show all");
  });

  it("has a copy button with a name", () => {
    expect(renderCode(1, false)).toContain('aria-label="Copy the code"');
  });
});
