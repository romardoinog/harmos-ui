// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PageTocPicker } from "./PageToc";

const ITEMS = [
  { id: "variants", title: "Variants", depth: 0 },
  { id: "api", title: "API Reference", depth: 0 },
  { id: "api-Button", title: "Button", depth: 1 },
] as const;

afterEach(cleanup);

/** The logical start padding classes of the entry, on its link and on its list item. */
const getPaddingClasses = (id: string) => {
  const link = document.querySelector(`a[href="#${id}"]`);
  if (link == null) throw new Error(`The picker has no link to #${id}.`);
  return [link, link.closest("li")]
    .flatMap((element) => element?.getAttribute("class")?.split(/\s+/) ?? [])
    .filter((name) => name.startsWith("ps-"));
};

describe("the section picker of a page", () => {
  it("indents an entry of depth 1 and no entry of depth 0", async () => {
    render(<PageTocPicker items={ITEMS} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "On This Page" }));
    });

    const example = getPaddingClasses("variants");
    const indentOf = (id: string) => {
      return getPaddingClasses(id).filter((name) => !example.includes(name));
    };

    expect(indentOf("api-Button")).not.toEqual([]);
    expect(indentOf("api")).toEqual([]);
  });
});
