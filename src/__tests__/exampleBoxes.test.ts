import { describe, expect, it } from "vitest";

import button from "../content/components/button";
import sorting from "../content/data-table/sorting";
import HEIGHTS_FILE from "../content/exampleHeights.json";
import { type ExampleHeight, type ExampleHeights } from "../types/page.types";
import { renderPage } from "./renderPage";

const HEIGHTS: ExampleHeights = HEIGHTS_FILE;

/** The height of the box of an example without a stored height. */
const DEFAULT_HEIGHT: ExampleHeight = { phone: 320, wide: 320 };

/** The classes and the inline style of each grey box in the HTML, in the order of the page. */
function readBoxes(html: string) {
  return Array.from(
    html.matchAll(/<[a-z]+\b[^>]*--phone-height:[^>]*>/g),
    ([tag]) => {
      const declarations = / style="([^"]*)"/.exec(tag)?.[1]?.split(";") ?? [];
      return {
        classes: / class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [],
        style: Object.fromEntries(
          declarations.map((declaration): [string, string] => {
            const [property = "", value = ""] = declaration.split(":");
            return [property, value];
          }),
        ),
      };
    },
  );
}

describe("the prerendered page", () => {
  it.each([
    ["/components/button", "button", button.examples, "md:h-(--wide-height)"],
    [
      "/data-table/sorting",
      "data-table/sorting",
      sorting.examples,
      // A data table picks cards by its own width, so the box asks for the width around it.
      "@min-[719px]:h-(--wide-height)",
    ],
  ])(
    "holds one grey box per example with its stored height: %s",
    async (address, prefix, examples, wideClass) => {
      const stored = examples.map(({ file }) => HEIGHTS[`${prefix}/${file}`]);
      const boxes = readBoxes(await renderPage(address));

      expect(stored.some((height) => height != null)).toBe(true);
      expect(
        boxes.map(({ style }) => [
          style["--phone-height"],
          style["--wide-height"],
        ]),
      ).toEqual(
        stored.map((height) => {
          const { phone, wide } = height ?? DEFAULT_HEIGHT;
          return [`${phone}px`, `${wide}px`];
        }),
      );
      for (const { classes, style } of boxes) {
        expect(classes).toContain("h-(--phone-height)");
        expect(
          classes.filter((name) => name.endsWith("h-(--wide-height)")),
        ).toEqual([wideClass]);
        expect(style).not.toHaveProperty("height");
      }
    },
  );
});
