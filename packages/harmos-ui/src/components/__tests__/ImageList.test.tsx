import { type ReactElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import ImageList, { ImageListItem } from "../ImageList";

afterEach(cleanup);

const rootClasses = (ui: ReactElement) => {
  const root = render(ui).container.firstElementChild;
  if (!root) throw new Error("no root element");
  return [...root.classList];
};

const BREAKPOINT_PREFIX = /^(sm|md|lg|xl):/;

describe("ImageList classes", () => {
  it("has the responsive class", () => {
    const classes = rootClasses(<ImageList />);

    expect(classes).toContain("responsive-columns");
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });

  it("lets className grid-cols-5 win", () => {
    const classes = rootClasses(<ImageList className="grid-cols-5" />);

    expect(classes).toContain("grid-cols-5");
    expect(classes).not.toContain("responsive-columns");
    expect(classes.filter((name) => BREAKPOINT_PREFIX.test(name))).toEqual([]);
  });
});

describe("ImageList role", () => {
  it("is an explicit list", () => {
    render(<ImageList />);

    expect(screen.getByRole("list").getAttribute("role")).toBe("list");
  });

  it("takes the role of the app", () => {
    render(<ImageList role="listbox" />);

    expect(screen.getByRole("listbox").tagName).toBe("UL");
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("ImageListItem", () => {
  it("shows its action without a title", () => {
    render(
      <ImageList>
        <ImageListItem action={<button type="button">Open</button>}>
          <img alt="Beach" src="x" />
        </ImageListItem>
      </ImageList>,
    );

    expect(screen.getByRole("button", { name: "Open" })).toBeDefined();
  });
});
