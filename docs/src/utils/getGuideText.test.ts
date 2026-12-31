import { describe, expect, it } from "vitest";

import { GUIDE_DOCS } from "../content/guideDocs";
import { getGuideText } from "./getGuideText";

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** The guides with a Markdown file. The agent guide has none, because its text comes from a package. */
const SLUGS_WITH_FILE = GUIDE_DOCS.map(({ slug }) => slug).filter((slug) =>
  existsSync(join(import.meta.dirname, "../content/guides", `${slug}.md`)),
);

/** Reads the version from the `package.json` of a package, so a new version does not break the test. */
const readVersion = (folder: string): string => {
  const path = join(
    import.meta.dirname,
    "../../../packages",
    folder,
    "package.json",
  );
  const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (
    typeof manifest !== "object" ||
    manifest == null ||
    !("version" in manifest) ||
    typeof manifest.version !== "string"
  ) {
    throw new Error(`The file ${path} has no version.`);
  }
  return manifest.version;
};

describe("the text of a guide", () => {
  it("names the versions of the two packages in the installation guide", () => {
    const core = readVersion("harmos-ui");
    const table = readVersion("harmos-ui-data-table");

    const text = getGuideText("installation");

    expect(text).toContain(
      `This site documents version ${core} of \`@romardoinog/harmos-ui\` and version ${table} of \`@romardoinog/harmos-ui-data-table\`.`,
    );
    expect(text).not.toContain("{{version:");
  });

  it("has no version mark in the usage guide", () => {
    const text = getGuideText("usage");

    expect(text).not.toBeNull();
    expect(text).not.toContain("{{version:");
  });

  it("is null for a name without a guide", () => {
    expect(getGuideText("no-such-guide")).toBeNull();
  });

  it.each(SLUGS_WITH_FILE)("leaves no version mark in the %s guide", (slug) => {
    const text = getGuideText(slug);

    expect(text).not.toBeNull();
    expect(text).not.toContain("{{version:");
  });
});
