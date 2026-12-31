import { type ReactElement } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import ImageList, { ImageListItem, type ImageListItemProps } from "./ImageList";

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

  it.each<{ name: string; props: ImageListItemProps; text: string }>([
    { name: "only the picture", props: {}, text: "" },
    { name: "a title", props: { title: "Beach" }, text: "Beach" },
    { name: "a subtitle alone", props: { subtitle: "May" }, text: "May" },
    {
      name: "a title, a subtitle and an action in this order",
      props: {
        title: "Beach",
        subtitle: "May",
        action: <button type="button">Open</button>,
      },
      text: "BeachMayOpen",
    },
  ])("shows $name", ({ props, text }) => {
    render(
      <ImageList>
        <ImageListItem {...props}>
          <img alt="Sea" src="x" />
        </ImageListItem>
      </ImageList>,
    );

    const item = screen.getByRole("listitem");

    expect(item.textContent).toBe(text);
    expect(item.contains(screen.getByRole("img", { name: "Sea" }))).toBe(true);
  });
});

describe("ImageListItem with parts that draw nothing", () => {
  it.each([
    { name: "false", empty: false },
    { name: "an empty text", empty: "" },
  ])(
    "holds only the picture if title, subtitle and action are $name",
    ({ empty }) => {
      render(
        <ImageList>
          <ImageListItem title={empty} subtitle={empty} action={empty}>
            <img alt="Sea" src="x" />
          </ImageListItem>
        </ImageList>,
      );

      expect([...screen.getByRole("listitem").children]).toEqual([
        screen.getByRole("img", { name: "Sea" }),
      ]);
    },
  );

  it("shows the title and no empty element for a subtitle that is false", () => {
    render(
      <ImageList>
        <ImageListItem title="Beach" subtitle={false}>
          <img alt="Sea" src="x" />
        </ImageListItem>
      </ImageList>,
    );

    const item = screen.getByRole("listitem");

    expect(item.textContent).toBe("Beach");
    expect(item.querySelectorAll(":empty:not(img)")).toHaveLength(0);
  });
});
