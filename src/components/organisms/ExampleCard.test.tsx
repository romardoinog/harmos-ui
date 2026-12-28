import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ExampleCard from "./ExampleCard";

describe("the card of an example that did not load yet", () => {
  it("has a grey box of 320 px if the example has no stored height", () => {
    // Without a browser no example comes into view, so the card renders its box.
    const html = renderToString(
      <ExampleCard
        folder="button"
        example={{ file: "Variants", title: "Variants", text: "Each variant." }}
        kind="component"
        height={null}
      />,
    );

    expect(html).toContain("--phone-height:320px");
    expect(html).toContain("--wide-height:320px");
    expect(html).toContain("h-(--phone-height)");
    expect(html).toContain("md:h-(--wide-height)");
    // A fixed `height` in the inline style would win over both classes.
    expect(html).not.toMatch(/[";]height:/);
  });
});
