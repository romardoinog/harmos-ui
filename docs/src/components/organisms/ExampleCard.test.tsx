import { renderToString } from "react-dom/server";
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import { describe, expect, it } from "vitest";

import ExampleCard from "./ExampleCard";

/** The classes of the grey box, and the classes of every element around it. */
function readBox(html: string) {
  const open: Array<Array<string>> = [];
  for (const [, slash, attributes = ""] of html.matchAll(
    /<(\/?)[a-z][a-z0-9]*\b([^>]*)>/g,
  )) {
    if (slash === "/") {
      open.pop();
      continue;
    }
    const classes = / class="([^"]*)"/.exec(attributes)?.[1]?.split(" ") ?? [];
    if (attributes.includes("--phone-height:")) {
      return { classes, around: open.flat() };
    }
    // An element such as `<br/>` has no closing tag.
    if (!attributes.endsWith("/")) open.push(classes);
  }
  return null;
}

describe("the card of an example that did not load yet", () => {
  it.each([
    ["component" as const, "md:h-(--wide-height)", false],
    ["dataTable" as const, "@min-[716px]:h-(--wide-height)", true],
  ])(
    "has a grey box of 320 px if the example has no stored height: %s",
    (kind, wideClass, isInContainer) => {
      // Without a browser no example comes into view, so the card renders its box.
      const html = renderToString(
        <SnackbarProvider>
          <ExampleCard
            folder="button"
            example={{
              file: "Variants",
              title: "Variants",
              text: "Each variant.",
            }}
            kind={kind}
            height={null}
          />
        </SnackbarProvider>,
      );
      const box = readBox(html);

      expect(html).toContain("--phone-height:320px");
      expect(html).toContain("--wide-height:320px");
      expect(box?.classes).toContain("h-(--phone-height)");
      expect(
        box?.classes.filter((name) => name.endsWith("h-(--wide-height)")),
      ).toEqual([wideClass]);
      expect(box?.around.includes("@container")).toBe(isInContainer);
      // A fixed `height` in the inline style would win over both classes.
      expect(html).not.toMatch(/[";]height:/);
    },
  );
});
