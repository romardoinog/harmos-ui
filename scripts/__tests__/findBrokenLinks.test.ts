import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { findBrokenLinks } from "../findBrokenLinks";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

let folder = "";

/** Writes a file of the fake build. */
function writeFile(path: string, text: string): void {
  const file = join(folder, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
}

/** Writes `<address>/index.html` with the given links and `id`s. */
function writePage(
  address: string,
  { links = [], ids = [] }: { links?: Array<string>; ids?: Array<string> },
): void {
  const body = [
    ...ids.map((id) => `<h2 id="${id}">Heading</h2>`),
    ...links.map((link) => `<a href="${link}">link</a>`),
  ].join("\n");
  writeFile(
    join(address, "index.html"),
    `<!doctype html><html><body>${body}</body></html>`,
  );
}

beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "find-broken-links-"));
});

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

/** Builds a site of two pages, runs the check, and returns the messages. */
function check(links: Array<string>): ReadonlyArray<string> {
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  writePage("/", {});
  writePage("/guides/theme", { ids: ["colours"] });
  writePage("/components/button", { links, ids: ["example"] });
  writeFile("components/button.md", "# Button\n");
  return findBrokenLinks(folder);
}

describe("findBrokenLinks", () => {
  it("gives one message with the address and the link for a link to a missing page", () => {
    const messages = check(["/guides/missing"]);

    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("/components/button");
    expect(messages[0]).toContain("/guides/missing");
  });

  it("gives one message for a link to an id that the other page does not have", () => {
    const messages = check(["/guides/theme#nope"]);

    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("/components/button");
    expect(messages[0]).toContain("/guides/theme#nope");
  });

  it("gives one message for a #id that the same page does not have", () => {
    const messages = check(["#nope"]);

    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("/components/button");
    expect(messages[0]).toContain("#nope");
  });

  it("gives one message for a link to a .md file that does not exist", () => {
    const messages = check(["/components/missing.md"]);

    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("/components/button");
    expect(messages[0]).toContain("/components/missing.md");
  });

  it.each([
    ["a link to a page", "/guides/theme"],
    ["a link to a page with a last slash", "/guides/theme/"],
    ["a link to an id of another page", "/guides/theme#colours"],
    [
      "a link to an id of another page, with a last slash",
      "/guides/theme/#colours",
    ],
    ["a link to an id of the same page", "#example"],
    ["a link to the start page", "/"],
    ["a link to a .md file that exists", "/components/button.md"],
    ["a link to another site", "https://example.com/missing#nope"],
  ])("gives no message for %s", (_name, link) => {
    expect(check([link])).toEqual([]);
  });
});
