import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import List, { ListItemButton } from "../List";

afterEach(cleanup);

describe("List role", () => {
  it("is an explicit list", () => {
    render(<List />);

    expect(screen.getByRole("list").getAttribute("role")).toBe("list");
  });

  it("takes the role of the app", () => {
    render(<List role="menu" />);

    expect(screen.getByRole("menu").tagName).toBe("UL");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("keeps the role of the element in render", () => {
    render(<List render={<nav />} />);

    expect(screen.getByRole("navigation").tagName).toBe("NAV");
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("ListItemButton current item", () => {
  it.each([
    { name: "selected", props: { selected: true }, current: "true" },
    { name: "not selected", props: { selected: false }, current: null },
    { name: "without selected", props: {}, current: null },
  ])("has aria-current $current when $name", ({ props, current }) => {
    render(<ListItemButton {...props}>Inbox</ListItemButton>);

    const button = screen.getByRole("button", { name: "Inbox" });

    expect(button.getAttribute("aria-current")).toBe(current);
  });

  it.each([true, false])(
    "keeps the aria-current of the app while selected is %s",
    (selected) => {
      render(
        <ListItemButton aria-current="page" selected={selected}>
          Inbox
        </ListItemButton>,
      );

      const button = screen.getByRole("button", { name: "Inbox" });

      expect(button.getAttribute("aria-current")).toBe("page");
    },
  );

  it("marks a selected link as the current item", () => {
    render(
      <ListItemButton selected render={<a href="/inbox" />}>
        Inbox
      </ListItemButton>,
    );

    const link = screen.getByText("Inbox");

    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/inbox");
    expect(link.getAttribute("aria-current")).toBe("true");
  });

  // A second state attribute would make a screen reader announce the state twice.
  it.each([
    { state: "aria-pressed", value: "true", props: { "aria-pressed": true } },
    { state: "aria-pressed", value: "false", props: { "aria-pressed": false } },
    {
      state: "aria-selected",
      value: "true",
      props: { role: "option", "aria-selected": true },
    },
    {
      state: "aria-selected",
      value: "false",
      props: { role: "option", "aria-selected": false },
    },
  ])(
    "has no aria-current when the app sets $state to $value",
    ({ state, value, props }) => {
      render(
        <ListItemButton selected {...props}>
          Inbox
        </ListItemButton>,
      );

      const item = screen.getByText("Inbox");

      expect(item.getAttribute(state)).toBe(value);
      expect(item.hasAttribute("aria-current")).toBe(false);
    },
  );
});
