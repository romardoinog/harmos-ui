import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Item, { ItemGroup } from "../Item";

afterEach(cleanup);

describe("Item", () => {
  it("shows each content prop", () => {
    render(
      <Item
        title="Room 12"
        description="Second floor"
        icon={<span>icon</span>}
        header="Today"
        footer="Updated now"
        actions={<button type="button">Open</button>}
      />,
    );

    for (const text of [
      "Room 12",
      "Second floor",
      "icon",
      "Today",
      "Updated now",
    ]) {
      expect(screen.getByText(text)).toBeDefined();
    }
    expect(screen.getByRole("button", { name: "Open" })).toBeDefined();
  });

  it("shows the image node", () => {
    render(<Item title="Room 12" image={<img src="/room.png" alt="Room" />} />);

    expect(screen.getByRole("img", { name: "Room" })).toBeDefined();
  });

  it("is a link with render, with its content inside", () => {
    render(<Item title="Room 12" render={<a href="/rooms/12" />} />);

    const link = screen.getByRole("link", { name: /Room 12/ });

    expect(link.getAttribute("href")).toBe("/rooms/12");
  });

  it("presses the element of render", async () => {
    const onClick = vi.fn();
    render(
      <Item
        title="Room 12"
        render={<button type="button" onClick={onClick} />}
      />,
    );

    await userEvent.setup().click(screen.getByRole("button"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is no list item outside a group", () => {
    render(<Item title="Room 12" />);

    expect(screen.queryByRole("listitem")).toBeNull();
  });
});

describe("ItemGroup", () => {
  it.each([{ divided: false }, { divided: true }])(
    "is a list with one list item for each item, divided: $divided",
    ({ divided }) => {
      render(
        <ItemGroup divided={divided}>
          <Item title="Room 12" />
          <Item title="Room 14" />
          <Item title="Room 16" />
        </ItemGroup>,
      );

      const items = within(screen.getByRole("list")).getAllByRole("listitem");

      expect(items.map((item) => item.textContent)).toEqual([
        "Room 12",
        "Room 14",
        "Room 16",
      ]);
    },
  );

  it.each([
    { given: undefined, role: "list" },
    { given: "group", role: "group" },
  ])(
    "has the role $role if the app gives the role $given",
    ({ given, role }) => {
      render(
        <ItemGroup aria-label="Rooms" role={given}>
          <Item title="Room 12" />
        </ItemGroup>,
      );

      const group = screen.getByRole(role, { name: "Rooms" });

      // Safari needs the attribute, so the implicit role of a `<ul>` is not enough.
      expect(group.getAttribute("role")).toBe(role);
    },
  );

  it("keeps a link item a link inside the list", () => {
    render(
      <ItemGroup>
        <Item title="Room 12" render={<a href="/rooms/12" />} />
      </ItemGroup>,
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/rooms/12");
  });
});
