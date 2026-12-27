import { describe, expect, it } from "vitest";

import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const styles = readFileSync(
  resolve(import.meta.dirname, "../../../styles.css"),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");

/** The text between the braces of the block that starts with `opening`. */
function blockOf(opening: string) {
  const start = styles.indexOf(`${opening} {`);
  if (start === -1) return "";
  const open = styles.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < styles.length; index += 1) {
    if (styles[index] === "{") depth += 1;
    if (styles[index] === "}") depth -= 1;
    if (depth === 0) return styles.slice(open + 1, index);
  }
  return "";
}

/** The variables of a block. A value on several lines reads as one line. */
function variablesOf(opening: string) {
  const variables = new Map<string, string>();
  for (const match of blockOf(opening).matchAll(/(--[\w-]+)\s*:([^;{}]+);/g)) {
    const [, name, value] = match;
    if (name == null || value == null) continue;
    const line = value
      .replace(/\s+/g, " ")
      .replace(/\( /g, "(")
      .replace(/ \)/g, ")")
      .trim();
    variables.set(name, line);
  }
  return variables;
}

describe("style settings in styles.css", () => {
  it.each([
    ["--default-border-width", "1px"],
    ["--color-edge", "var(--color-line)"],
    ["--color-overlay", "var(--color-card)"],
    [
      "--color-backdrop",
      "color-mix(in srgb, var(--color-midnight) 45%, transparent)",
    ],
    ["--color-field-fill", "var(--color-card)"],
    ["--color-on-cobalt", "var(--color-snow)"],
    ["--card-shadow", "0 0 #0000"],
    ["--control-shadow", "0 0 #0000"],
    ["--overlay-shadow", "var(--shadow-xl)"],
    ["--popup-shadow", "var(--shadow-lg)"],
    ["--card-filter", "none"],
    ["--overlay-filter", "none"],
    ["--card-padding", "1.25rem"],
    ["--overlay-padding", "1.5rem"],
    ["--cell-padding", "1rem"],
    ["--heading-weight", "600"],
    ["--display-weight", "700"],
    ["--focus-width", "2px"],
    ["--focus-offset", "2px"],
    ["--field-focus-width", "1px"],
    ["--control-shadow-pressed", "var(--control-shadow)"],
    ["--press-offset", "0px"],
    ["--drawer-border-width", "0px"],
    ["--drawer-padding", "0px"],
    ["--drawer-shadow", "var(--overlay-shadow)"],
    ["--cell-padding-y", "0.75rem"],
    ["--label-weight", "500"],
  ])("declares %s in the theme with the default %s", (name, value) => {
    expect(variablesOf("@theme static").get(name)).toBe(value);
  });

  it("reads the text colour on cobalt from a setting in tone-primary", () => {
    expect(variablesOf("@utility tone-primary").get("--on-tone")).toBe(
      "var(--color-on-cobalt)",
    );
  });

  // Without a value, each control keeps its own border.
  it("declares no value for --color-control-edge", () => {
    expect(styles).not.toMatch(/--color-control-edge\s*:/);
  });

  it("declares a mode-dark variant for both ways to get dark mode", () => {
    const variant = blockOf("@custom-variant mode-dark")
      .replace(/\s+/g, " ")
      .trim();

    expect(variant).toBe(
      '&[data-theme="dark"] { @slot; } @media (prefers-color-scheme: dark) { &:not([data-theme]) { @slot; } }',
    );
  });
});

const sourceFolder = resolve(import.meta.dirname, "../..");

/** The source files of the package, without the tests. */
const sources = readdirSync(sourceFolder, {
  recursive: true,
  encoding: "utf8",
}).filter((file) => /\.tsx?$/.test(file) && !file.includes("__tests__"));

describe("style settings in the source", () => {
  it.each([
    { fixed: "font-medium", pattern: /(?<![\w-])font-medium(?![\w-])/ },
    { fixed: "border-[1.5px]", pattern: /(?<![\w-])border-\[1\.5px\]/ },
  ])("leaves no $fixed in a source file", ({ pattern }) => {
    expect(sources.length).toBeGreaterThan(0);

    const found = sources.filter((file) =>
      pattern.test(readFileSync(resolve(sourceFolder, file), "utf8")),
    );

    expect(found).toEqual([]);
  });
});
