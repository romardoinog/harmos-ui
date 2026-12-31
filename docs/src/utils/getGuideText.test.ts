import { describe, expect, it } from "vitest";

import { getGuideText } from "./getGuideText";

import { readFileSync } from "node:fs";
import { join } from "node:path";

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
});
