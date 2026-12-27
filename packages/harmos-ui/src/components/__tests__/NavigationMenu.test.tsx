import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import NavigationMenu, {
  NavigationMenuItem,
  NavigationMenuLink,
} from "../NavigationMenu";

afterEach(cleanup);

function Panels() {
  return (
    <NavigationMenu aria-label="Main">
      <NavigationMenuItem label="Products">
        <NavigationMenuLink
          title="Editor"
          description="Write together"
          icon={<span data-testid="editor-icon" />}
          href="/editor"
        />
        <NavigationMenuLink title="Planner" href="/planner" active />
        <NavigationMenuLink
          title="Routed"
          render={<a href="/routed" data-testid="routed" />}
        />
      </NavigationMenuItem>
      <NavigationMenuItem label="Company">
        <NavigationMenuLink title="About" href="/about" />
      </NavigationMenuItem>
    </NavigationMenu>
  );
}

const button = (name: RegExp) => screen.getByRole("button", { name });
const link = (name: RegExp) => screen.getByRole("link", { name });

describe("NavigationMenu", () => {
  it("is a navigation landmark with the name of aria-label", () => {
    render(<Panels />);

    expect(screen.getByRole("navigation", { name: "Main" })).toBeDefined();
  });

  it("makes an item with href and no children a link", () => {
    render(
      <NavigationMenu>
        <NavigationMenuItem label="Pricing" href="/pricing" />
      </NavigationMenu>,
    );

    expect(link(/^Pricing/).getAttribute("href")).toBe("/pricing");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("makes an item with render and no children a link", () => {
    render(
      <NavigationMenu>
        <NavigationMenuItem
          label="Blog"
          render={<a href="/blog" data-testid="router-link" />}
        />
      </NavigationMenu>,
    );

    expect(link(/^Blog/)).toBe(screen.getByTestId("router-link"));
    expect(link(/^Blog/).getAttribute("href")).toBe("/blog");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("marks only the active item link with aria-current", () => {
    render(
      <NavigationMenu>
        <NavigationMenuItem label="Home" href="/" active />
        <NavigationMenuItem label="Pricing" href="/pricing" />
      </NavigationMenu>,
    );

    expect(link(/^Home/).getAttribute("aria-current")).toBe("page");
    expect(link(/^Pricing/).getAttribute("aria-current")).toBeNull();
  });

  it("keeps the panel closed until its button is pressed", async () => {
    render(<Panels />);

    expect(screen.queryByRole("link", { name: /Editor/ })).toBeNull();
    expect(button(/^Products/).getAttribute("aria-expanded")).toBe("false");

    await userEvent.setup().click(button(/^Products/));

    await screen.findByRole("link", { name: /Editor/ });
    expect(button(/^Products/).getAttribute("aria-expanded")).toBe("true");
  });

  it("shows the links of a panel with title, description, icon and target", async () => {
    render(<Panels />);

    await userEvent.setup().click(button(/^Products/));

    const editor = await screen.findByRole("link", { name: /Editor/ });
    expect(editor.textContent).toContain("Write together");
    expect(editor.getAttribute("href")).toBe("/editor");
    expect(editor.contains(screen.getByTestId("editor-icon"))).toBe(true);
    expect(editor.getAttribute("aria-current")).toBeNull();
    expect(link(/Planner/).getAttribute("aria-current")).toBe("page");
    expect(link(/Routed/)).toBe(screen.getByTestId("routed"));
    expect(link(/Routed/).getAttribute("href")).toBe("/routed");
  });

  it("swaps the panel when another button is pressed", async () => {
    const user = userEvent.setup();
    render(<Panels />);
    await user.click(button(/^Products/));
    await screen.findByRole("link", { name: /Editor/ });

    await user.click(button(/^Company/));

    await screen.findByRole("link", { name: /About/ });
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: /Editor/ })).toBeNull(),
    );
    expect(button(/^Products/).getAttribute("aria-expanded")).toBe("false");
  });

  it("opens from the keyboard and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<Panels />);
    await user.tab();
    expect(document.activeElement).toBe(button(/^Products/));

    await user.keyboard("{Enter}");
    await screen.findByRole("link", { name: /Editor/ });
    await user.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("link", { name: /Editor/ })).toBeNull(),
    );
    expect(button(/^Products/).getAttribute("aria-expanded")).toBe("false");
    await waitFor(() =>
      expect(document.activeElement).toBe(button(/^Products/)),
    );
  });

  it.each([
    { orientation: "horizontal", key: "{ArrowRight}" },
    { orientation: "vertical", key: "{ArrowDown}" },
  ] as const)(
    "moves between the items with $key when $orientation",
    async ({ orientation, key }) => {
      const user = userEvent.setup();
      render(
        <NavigationMenu orientation={orientation}>
          <NavigationMenuItem label="Products">A</NavigationMenuItem>
          <NavigationMenuItem label="Company">B</NavigationMenuItem>
        </NavigationMenu>,
      );
      await user.tab();

      await user.keyboard(key);

      await waitFor(() =>
        expect(document.activeElement).toBe(button(/^Company/)),
      );
    },
  );
});

describe("NavigationMenuItem with children that render nothing", () => {
  it.each([
    { case: "false", children: false },
    { case: "null in an array", children: [null] },
    { case: "an empty array", children: [] },
  ])("is a link with href and $case", ({ children }) => {
    render(
      <NavigationMenu>
        <NavigationMenuItem label="Pricing" href="/pricing">
          {children}
        </NavigationMenuItem>
        <NavigationMenuItem label="Products">
          {[
            false,
            <NavigationMenuLink key="editor" title="Editor" href="/editor" />,
          ]}
        </NavigationMenuItem>
      </NavigationMenu>,
    );

    expect(
      screen.queryByRole("link", { name: /^Pricing/ })?.getAttribute("href"),
    ).toBe("/pricing");
    expect(screen.queryByRole("button", { name: /^Pricing/ })).toBeNull();
    expect(button(/^Products/)).toBeDefined();
  });
});
