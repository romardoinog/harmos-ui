import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const PACKAGE = resolve(import.meta.dirname, "../../..");
const { resolve: resolvePackage } = createRequire(
  join(PACKAGE, "package.json"),
);

/** Reads a stylesheet from disk, as the Tailwind build of an app does. */
async function loadStylesheet(id: string, base: string) {
  const isTailwind = id === "tailwindcss";
  const path = isTailwind
    ? resolvePackage("tailwindcss/index.css")
    : resolve(base, id);
  return { path, base: dirname(path), content: readFileSync(path, "utf8") };
}

/** The CSS that an app gets if it imports `files` and uses the classes in `candidates`. */
async function buildCss(
  files: ReadonlyArray<string>,
  candidates: Array<string>,
) {
  const imports = ["tailwindcss", ...files].map((file) => `@import "${file}";`);
  const { build } = await compile(imports.join("\n"), {
    base: PACKAGE,
    loadStylesheet,
  });
  return build(candidates);
}

/** The text between the braces of the first rule for `selector`, on one line. */
function ruleOf(css: string, selector: string) {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return "";
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) {
      return css.slice(open + 1, index).replace(/\s+/g, " ");
    }
  }
  return "";
}

const STYLES = ["./styles.css"];
const WITH_BASELINE = ["./styles.css", "./baseline.css"];

describe.each([
  { files: "styles.css", imports: STYLES },
  { files: "styles.css and baseline.css", imports: WITH_BASELINE },
])("an app that imports $files", ({ imports }) => {
  it.each([
    { name: "tone-primary", declaration: "--tone: var(--color-cobalt);" },
    {
      name: "card-filter",
      declaration: "backdrop-filter: var(--card-filter);",
    },
    { name: "responsive-gap", declaration: "gap: var(--gap-xs);" },
    { name: "responsive-gap", declaration: "gap: var(--gap-xl);" },
    {
      name: "animate-indeterminate",
      declaration: "animation: var(--animate-indeterminate);",
    },
  ])("gets $declaration from $name", async ({ name, declaration }) => {
    const css = await buildCss(imports, [name]);

    expect(ruleOf(css, `.${name}`)).toContain(declaration);
  });

  it("gets the keyframes of animate-indeterminate", async () => {
    const css = await buildCss(imports, ["animate-indeterminate"]);

    expect(ruleOf(css, "@keyframes indeterminate")).toContain("translateX(");
  });

  // Tailwind cannot read these names in the code, so `@source inline` lists them.
  it.each([
    "primary",
    "secondary",
    "success",
    "warning",
    "error",
    "info",
    "inherit",
  ])("gets tone-%s without the class in its own code", async (color) => {
    const css = await buildCss(imports, []);

    expect(ruleOf(css, `.tone-${color}`)).toContain("--on-tone:");
  });
});

describe("baseline.css", () => {
  it("brings its page rules into the build", async () => {
    const css = await buildCss(WITH_BASELINE, []);

    expect(css).toContain("corner-shape: squircle;");
    expect(ruleOf(css, ":focus-visible")).toContain("var(--focus-width)");
  });
});
