import { beforeAll, describe, expect, it } from "vitest";

import { renderAllPages, renderPage } from "./renderPage";

/** Returns the text of each `<title>` element in the HTML. */
function getTitles(html: string): Array<string> {
  return Array.from(
    html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/g),
    (match) => match[1] ?? "",
  );
}

/** Returns the `content` of each `<meta name="description">` element in the HTML. */
function getDescriptions(html: string): Array<string> {
  return Array.from(html.matchAll(/<meta\b[^>]*>/g), (match) => match[0])
    .filter((tag) => /\bname="description"/.test(tag))
    .map((tag) => tag.match(/\bcontent="([^"]*)"/)?.[1] ?? "");
}

/** Returns each value that more than one address has, with the addresses. */
function findRepeats(
  valuesByAddress: ReadonlyMap<string, string>,
): Array<string> {
  const addressesByValue = new Map<string, Array<string>>();
  for (const [address, value] of valuesByAddress) {
    addressesByValue.set(value, [
      ...(addressesByValue.get(value) ?? []),
      address,
    ]);
  }
  return Array.from(addressesByValue)
    .filter(([, addresses]) => addresses.length > 1)
    .map(([value, addresses]) => `${value}: ${addresses.join(", ")}`);
}

describe("the head of each page", () => {
  let pages: ReadonlyMap<string, string> = new Map();

  // The hook renders about 170 pages, which takes longer than the default of 10 seconds.
  beforeAll(async () => {
    pages = await renderAllPages();
  }, 180_000);

  it("every address has exactly one title", () => {
    const wrong = Array.from(pages)
      .filter(([, html]) => getTitles(html).length !== 1)
      .map(([address, html]) => `${address}: ${getTitles(html).length} titles`);

    expect(pages.size).toBeGreaterThan(100);
    expect(wrong).toEqual([]);
  });

  it("every address has exactly one description", () => {
    const wrong = Array.from(pages)
      .filter(([, html]) => getDescriptions(html).length !== 1)
      .map(
        ([address, html]) =>
          `${address}: ${getDescriptions(html).length} descriptions`,
      );

    expect(wrong).toEqual([]);
  });

  it("no two addresses have the same title", () => {
    const titles = new Map(
      Array.from(pages, ([address, html]) => [
        address,
        getTitles(html)[0] ?? "",
      ]),
    );

    expect(findRepeats(titles)).toEqual([]);
  });

  it("no two addresses have the same description", () => {
    const descriptions = new Map(
      Array.from(pages, ([address, html]) => [
        address,
        getDescriptions(html)[0] ?? "",
      ]),
    );

    expect(findRepeats(descriptions)).toEqual([]);
  });

  it("no description holds a backtick", () => {
    const wrong = Array.from(pages)
      .filter(([, html]) =>
        getDescriptions(html).some((text) => text.includes("`")),
      )
      .map(([address]) => address);

    expect(wrong).toEqual([]);
  });

  it("every title ends with the name of the site", () => {
    const wrong = Array.from(pages)
      .filter(([, html]) => {
        const [title = ""] = getTitles(html);
        return title !== "HARMOS UI" && !title.endsWith(" | HARMOS UI");
      })
      .map(([address]) => address);

    expect(wrong).toEqual([]);
  });

  it("a data table page names the data table in its title", () => {
    const wrong = Array.from(pages)
      .filter(([address]) => /^\/data-table\/(?!agent-guide$)/.test(address))
      .filter(
        ([, html]) =>
          !getTitles(html)[0]?.endsWith(" | Data table | HARMOS UI"),
      )
      .map(([address]) => address);

    expect(wrong).toEqual([]);
  });

  it("the pagination page of the components and the one of the data table have different titles", async () => {
    const [component, dataTable] = await Promise.all([
      renderPage("/components/pagination"),
      renderPage("/data-table/pagination"),
    ]);

    expect(getTitles(component)).toEqual(["Pagination | HARMOS UI"]);
    expect(getTitles(dataTable)).toEqual([
      "Pagination | Data table | HARMOS UI",
    ]);
  });

  it("gives /components/fab the heading Fab and a title starting with Fab", () => {
    const html = pages.get("/components/fab") ?? "";
    expect(html.length).toBeGreaterThan(0);

    const heading = html
      .match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1]
      ?.replace(/<[^>]+>/g, "")
      .trim();

    expect(heading).toBe("Fab");
    expect(getTitles(html)).toEqual(["Fab | HARMOS UI"]);
  });

  it("no page except the agent guides holds the old brand spelling", () => {
    const oldBrand = /Harmos\s+UI/;
    const matching = Array.from(pages)
      .filter(
        ([address, html]) =>
          address !== "/guides/agent-guide" &&
          address !== "/data-table/agent-guide" &&
          oldBrand.test(html),
      )
      .map(([address]) => address);

    expect(matching).toEqual([]);
  });
});
