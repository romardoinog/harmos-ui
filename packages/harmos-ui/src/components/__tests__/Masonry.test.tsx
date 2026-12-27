import { type ReactElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Masonry from "../Masonry";

afterEach(cleanup);

const rootClasses = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!root) throw new Error("no root element");
  return [...root.classList];
};

const BREAKPOINT_PREFIX = /^(sm|md|lg|xl):/;

describe("Masonry classes", () => {
  it("has the responsive class", () => {
    const classes = rootClasses(<Masonry />);

    expect(classes).toContain("responsive-count");
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });

  it("lets className columns-4 win", () => {
    const classes = rootClasses(<Masonry className="columns-4" />);

    expect(classes).toContain("columns-4");
    expect(classes).not.toContain("responsive-count");
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });
});
