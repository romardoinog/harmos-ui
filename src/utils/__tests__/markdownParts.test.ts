import { beforeAll, describe, expect, it } from "vitest";

import { API } from "../../generated/api";
import { getMarkdownPages } from "../getMarkdownPages";

/** Returns the lines of the section that starts with `### <name>`, up to the next heading. */
function getSectionLines(text: string, name: string): Array<string> {
  const lines = text.split("\n");
  const start = lines.indexOf(`### ${name}`);
  if (start === -1) throw new Error(`The page has no section "${name}".`);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^#{1,3} /.test(line));
  return (end === -1 ? rest : rest.slice(0, end)).filter(
    (line) => line.trim() !== "",
  );
}

describe("the Parts line of a Markdown page", () => {
  let buttonText = "";
  let portalText = "";

  beforeAll(async () => {
    const pages = await getMarkdownPages();
    buttonText =
      pages.find(({ path }) => path === "/components/button.md")?.text ?? "";
    portalText =
      pages.find(({ path }) => path === "/components/portal.md")?.text ?? "";
  });

  it("ends the section of Button with a line that names each part", () => {
    const parts = API.components.Button?.parts ?? [];
    const lines = getSectionLines(buttonText, "Button");
    const lastLine = lines.at(-1) ?? "";

    expect(parts.length).toBeGreaterThan(0);
    expect(lastLine.startsWith("Parts:")).toBe(true);
    for (const part of parts) expect(lastLine).toContain(`\`${part}\``);
  });

  it("names only the parts of the component in that line", () => {
    const parts = API.components.Button?.parts ?? [];
    const lastLine = getSectionLines(buttonText, "Button").at(-1) ?? "";
    const named = Array.from(
      lastLine.matchAll(/`([^`]+)`/g),
      (match) => match[1],
    );

    expect(named).toEqual(parts);
  });

  it("gives a component without parts no Parts line", () => {
    expect(API.components.Portal?.parts).toEqual([]);
    expect(portalText).toContain("### Portal");
    expect(
      getSectionLines(portalText, "Portal").some((line) =>
        line.startsWith("Parts:"),
      ),
    ).toBe(false);
  });
});
