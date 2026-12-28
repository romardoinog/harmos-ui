import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import Orders from "../examples/home/Orders";

/** Returns the text and the `aria-pressed` value of each button of the layout switch. */
function getSwitchButtons(html: string) {
  // The group holds only buttons, so its first closing `div` tag ends it.
  const group =
    html.match(
      /<div\b[^>]*aria-label="Layout of the orders"[^>]*>([\s\S]*?)<\/div>/,
    )?.[1] ?? "";
  return Array.from(
    group.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g),
    (match) => ({
      label: (match[2] ?? "").replace(/<[^>]+>/g, ""),
      pressed: match[1]?.match(/\baria-pressed="([^"]*)"/)?.[1],
    }),
  );
}

describe("the layout switch of the orders preview", () => {
  it("offers Auto, Table and Cards in this order, with only Auto pressed at the start", () => {
    const buttons = getSwitchButtons(renderToString(<Orders />));

    expect(buttons).toEqual([
      { label: "Auto", pressed: "true" },
      { label: "Table", pressed: "false" },
      { label: "Cards", pressed: "false" },
    ]);
  });
});
