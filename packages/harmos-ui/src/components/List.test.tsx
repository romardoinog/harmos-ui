import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import List, {
  ListItem,
  ListItemButton,
  type ListItemProps,
  ListItemText,
} from "./List";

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

describe("ListItemButton press", () => {
  it.each([
    { name: "calls onClick once", disabled: false, calls: 1 },
    { name: "does not call onClick while disabled", disabled: true, calls: 0 },
  ])("$name", async ({ disabled, calls }) => {
    const onClick = vi.fn();
    render(
      <ListItemButton disabled={disabled} onClick={onClick}>
        Inbox
      </ListItemButton>,
    );

    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(screen.getByRole("button", { name: "Inbox" }));

    expect(onClick).toHaveBeenCalledTimes(calls);
  });
});

describe("ListItem", () => {
  it.each<{ name: string; props: ListItemProps; text: string }>([
    { name: "only its content", props: {}, text: "Inbox" },
    {
      name: "its secondary action after its content",
      props: { secondaryAction: <button type="button">Delete</button> },
      text: "InboxDelete",
    },
  ])("shows $name", ({ props, text }) => {
    render(
      <List>
        <ListItem {...props}>Inbox</ListItem>
      </List>,
    );

    expect(screen.getByRole("listitem").textContent).toBe(text);
  });
});

describe("ListItemText", () => {
  it("shows the second line after the first one", () => {
    const { container } = render(
      <ListItemText primary="Ada Lovelace" secondary="Room 12" />,
    );

    expect(screen.getByText("Ada Lovelace")).toBeDefined();
    expect(screen.getByText("Room 12")).toBeDefined();
    expect(container.textContent).toBe("Ada LovelaceRoom 12");
  });

  it("shows one line without secondary", () => {
    render(<ListItemText data-testid="text" primary="Ada Lovelace" />);

    const text = screen.getByTestId("text");

    expect(text.textContent).toBe("Ada Lovelace");
    expect(text.childElementCount).toBe(1);
  });
});
