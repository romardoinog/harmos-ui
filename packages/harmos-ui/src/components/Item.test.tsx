import { type ComponentProps } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Item, { ItemGroup, type ItemProps } from "./Item";

afterEach(cleanup);

/** Stands in for the link of a router, which takes `to` and no `href`. */
function RouterLink({ to, ...props }: ComponentProps<"a"> & { to: string }) {
  return <a href={to} {...props} />;
}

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

describe("Item with actions and render", () => {
  it.each<{ kind: string; link: ItemProps["render"] }>([
    { kind: "an <a>", link: <a href="/rooms/12" /> },
    { kind: "the link of a router", link: <RouterLink to="/rooms/12" /> },
    {
      kind: "a function",
      link: (props) => <a {...props} href="/rooms/12" />,
    },
  ])(
    "puts only the title in the link, so that no button stands in it, with $kind",
    ({ link }) => {
      render(
        <Item
          title="Room 12"
          description="Second floor"
          actions={<button type="button">Edit</button>}
          render={link}
        />,
      );

      const title = screen.getByRole("link", { name: "Room 12" });

      expect(title.getAttribute("href")).toBe("/rooms/12");
      expect(title.contains(screen.getByRole("button"))).toBe(false);
    },
  );

  it("calls onClick on a press of the title and not on one of an action", async () => {
    const onClick = vi.fn();
    render(
      <Item
        title="Room 12"
        actions={<button type="button">Edit</button>}
        render={<button type="button" />}
        onClick={onClick}
      />,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(onClick).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Room 12" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("puts everything in an element that is no link and no button", () => {
    render(
      <Item
        title="Room 12"
        actions={<button type="button">Edit</button>}
        render={<section aria-label="Room" />}
      />,
    );

    expect(screen.getByRole("region", { name: "Room" }).textContent).toBe(
      "Room 12Edit",
    );
  });
});

/** Draws an item with an action and returns the box around everything. */
const renderBox = (props: Omit<ItemProps, "title" | "actions">) => {
  const box = render(
    <Item
      title="Room 12"
      actions={<button type="button">Edit</button>}
      {...props}
    />,
  ).container.firstElementChild;
  if (box == null) throw new Error("no root element");
  return box;
};

describe("Item with actions and attributes of the app", () => {
  it.each([
    { role: "link", element: <a href="/rooms/12" /> },
    { role: "button", element: <button type="button" /> },
  ])(
    "gives aria-current and aria-describedby to the $role and not to the box",
    ({ role, element }) => {
      const box = renderBox({
        render: element,
        "aria-current": "page",
        "aria-describedby": "room-hint",
      });

      const pressable = screen.getByRole(role, { name: "Room 12" });

      expect(pressable.getAttribute("aria-current")).toBe("page");
      expect(pressable.getAttribute("aria-describedby")).toBe("room-hint");
      expect(box.contains(pressable)).toBe(true);
      expect(box.hasAttribute("aria-current")).toBe(false);
      expect(box.hasAttribute("aria-describedby")).toBe(false);
    },
  );

  it.each<{ name: string; props: Partial<ItemProps>; value: string }>([
    { name: "aria-hidden", props: { "aria-hidden": true }, value: "true" },
    { name: "aria-busy", props: { "aria-busy": true }, value: "true" },
    { name: "aria-live", props: { "aria-live": "polite" }, value: "polite" },
  ])(
    "keeps $name on the box around a link, because it describes the whole box",
    ({ name, props, value }) => {
      const box = renderBox({ ...props, render: <a href="/rooms/12" /> });

      // A role query skips a hidden item, and a hidden link has no name to search for.
      const link = screen.getByRole("link", { hidden: true });

      expect(box.getAttribute(name)).toBe(value);
      expect(link.hasAttribute(name)).toBe(false);
    },
  );

  it("names the box and not the link with aria-label if the app gives the box a role", () => {
    renderBox({
      render: <a href="/rooms/12" />,
      role: "group",
      "aria-label": "Room 12, booked",
    });

    expect(
      screen.queryByRole("group", { name: "Room 12, booked" }),
    ).not.toBeNull();
    expect(screen.queryByRole("link", { name: "Room 12" })).not.toBeNull();
  });

  it("keeps aria-label on the box without render", () => {
    const box = renderBox({ "aria-label": "Meeting room" });

    expect(box.getAttribute("aria-label")).toBe("Meeting room");
  });

  it("keeps id and data-testid on the box around a link", () => {
    render(
      <Item
        title="Room 12"
        actions={<button type="button">Edit</button>}
        render={<a href="/rooms/12" />}
        id="room-12"
        data-testid="room"
      />,
    );

    const box = screen.getByTestId("room");
    const link = screen.getByRole("link", { name: "Room 12" });

    expect(box.id).toBe("room-12");
    expect(box).not.toBe(link);
    expect(box.contains(link)).toBe(true);
    expect(link.hasAttribute("id")).toBe(false);
  });
});

describe("Item picture", () => {
  it("shows image in place of icon", () => {
    render(
      <Item
        title="Room 12"
        icon={<span>icon</span>}
        image={<img src="/room.png" alt="Room" />}
      />,
    );

    expect(screen.getByRole("img", { name: "Room" })).toBeDefined();
    expect(screen.queryByText("icon")).toBeNull();
  });
});

describe("Item size classes", () => {
  it.each([
    {
      size: "small",
      root: ["min-h-11", "justify-center", "gap-2", "px-3", "py-2"],
      media: ["text-lg"],
      title: ["text-sm"],
      description: ["text-xs"],
      notDescription: ["text-sm"],
    },
    {
      size: "medium",
      root: ["gap-3", "px-4", "py-3.5"],
      media: ["text-xl"],
      title: ["text-sm"],
      description: ["text-sm"],
      notDescription: [],
    },
    {
      size: "large",
      root: ["gap-4", "px-5", "py-5"],
      media: ["text-2xl"],
      title: ["text-base"],
      description: ["text-sm"],
      notDescription: [],
    },
  ] as const)(
    "keeps origin/main classes for size $size",
    ({ size, root, media, title, description, notDescription }) => {
      const { container } = render(
        <Item
          size={size}
          title="Room 12"
          description="Second floor"
          icon={<span>icon</span>}
        />,
      );
      const rootEl = container.firstElementChild;
      expect(rootEl).not.toBeNull();
      if (!rootEl) return;
      const rootClasses = [...rootEl.classList];
      for (const token of root) {
        expect(rootClasses).toContain(token);
      }

      const mediaEl = screen.getByText("icon").parentElement;
      expect(mediaEl).not.toBeNull();
      if (!mediaEl) return;
      const mediaClasses = [...mediaEl.classList];
      for (const token of media) {
        expect(mediaClasses).toContain(token);
      }

      const titleClasses = [...screen.getByText("Room 12").classList];
      for (const token of title) {
        expect(titleClasses).toContain(token);
      }

      const descriptionClasses = [
        ...screen.getByText("Second floor").classList,
      ];
      for (const token of description) {
        expect(descriptionClasses).toContain(token);
      }
      for (const token of notDescription) {
        expect(descriptionClasses).not.toContain(token);
      }
    },
  );
});
