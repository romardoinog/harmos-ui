import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import createTheme from "../theme/createTheme";
import ThemeProvider from "../theme/ThemeProvider";
import DirectionProvider from "./DirectionProvider";
import Menu, { MenuItem } from "./Menu";
import Menubar, { MenubarMenu } from "./Menubar";

afterEach(cleanup);

/** The label is the only text of a menu button, so the text finds the button itself. */
const menuButton = (name: string) => screen.getByText(name);

const renderBar = () => {
  render(
    <Menubar>
      <MenubarMenu label="File">
        <MenuItem>New</MenuItem>
      </MenubarMenu>
      <MenubarMenu label="Locked" disabled>
        <MenuItem>Hidden action</MenuItem>
      </MenubarMenu>
      <MenubarMenu label="View">
        <MenuItem>Zoom</MenuItem>
      </MenubarMenu>
    </Menubar>,
  );
  return userEvent.setup();
};

/**
 * Hovers a menu button while the `File` menu is open. Base UI listens to `mouseenter`.
 *
 * `user.hover` also moves the focus in jsdom: Base UI treats every focus there as
 * `:focus-visible`, so the focus goes back to `File` and opens its menu again. A browser does not
 * do this after a click. Read the screen right after this call, before the focus moves.
 */
const hoverWhileFileIsOpen = async (name: string) => {
  const user = renderBar();
  await user.click(menuButton("File"));
  await screen.findByRole("menuitem", { name: "New" });

  fireEvent.mouseEnter(menuButton(name));
};

describe("Menubar", () => {
  it.each([
    { name: "by default", props: {}, expected: "horizontal" },
    {
      name: "with orientation vertical",
      props: { orientation: "vertical" as const },
      expected: "vertical",
    },
  ])("has aria-orientation $expected $name", ({ props, expected }) => {
    render(
      <Menubar {...props}>
        <MenubarMenu label="File">
          <MenuItem>New</MenuItem>
        </MenubarMenu>
      </Menubar>,
    );

    const bar = screen.getByRole("menubar");

    expect(bar.getAttribute("aria-orientation")).toBe(expected);
  });

  it("does not open a disabled menu on hover while another menu is open", async () => {
    await hoverWhileFileIsOpen("Locked");

    expect(screen.queryByText("Hidden action")).toBeNull();
  });

  it("opens an enabled menu on hover while another menu is open", async () => {
    await hoverWhileFileIsOpen("View");

    expect(screen.queryByText("Zoom")).not.toBeNull();
  });

  it("marks only the button of a disabled menu with data-disabled", () => {
    renderBar();

    expect(menuButton("Locked").hasAttribute("data-disabled")).toBe(true);
    expect(menuButton("File").hasAttribute("data-disabled")).toBe(false);
    expect(menuButton("View").hasAttribute("data-disabled")).toBe(false);
  });

  it("marks every menu button of a disabled bar with data-disabled", () => {
    render(
      <Menubar disabled>
        <MenubarMenu label="File">
          <MenuItem>New</MenuItem>
        </MenubarMenu>
        <MenubarMenu label="View">
          <MenuItem>Zoom</MenuItem>
        </MenubarMenu>
      </Menubar>,
    );

    expect(menuButton("File").hasAttribute("data-disabled")).toBe(true);
    expect(menuButton("View").hasAttribute("data-disabled")).toBe(true);
  });

  it("names an open menu after the label of its button", async () => {
    const user = renderBar();

    await user.click(menuButton("File"));

    expect(await screen.findByRole("menu", { name: "File" })).toBeDefined();
  });
});

describe("Menu that is disabled", () => {
  it("opens nothing on a click on its button", async () => {
    const user = userEvent.setup();
    render(
      <Menu disabled trigger={<button type="button">Actions</button>}>
        <MenuItem>Rename</MenuItem>
      </Menu>,
    );

    await user.click(screen.getByText("Actions"));
    // Base UI opens a menu one animation frame after the press.
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByText("Rename")).toBeNull();
  });
});

/** An app that disables its `File` menu, or the whole bar, while the app runs. */
function LockableBar({
  locked,
  barLocked = false,
}: {
  locked: boolean;
  barLocked?: boolean;
}) {
  return (
    <Menubar disabled={barLocked}>
      <MenubarMenu label="File" disabled={locked}>
        <MenuItem>New</MenuItem>
      </MenubarMenu>
    </Menubar>
  );
}

const openFileMenu = async () => {
  const user = userEvent.setup();
  const { rerender } = render(<LockableBar locked={false} />);
  await user.click(menuButton("File"));
  await screen.findByRole("menuitem", { name: "New" });
  return { user, rerender };
};

const expectFileMenuClosed = () =>
  waitFor(() => expect(screen.queryByText("New")).toBeNull());

describe("MenubarMenu that gets disabled while it is open", () => {
  it("closes", async () => {
    const { rerender } = await openFileMenu();

    rerender(<LockableBar locked />);

    await expectFileMenuClosed();
  });

  it("stays closed when it is enabled again, and opens on a press", async () => {
    const { user, rerender } = await openFileMenu();
    rerender(<LockableBar locked />);
    await expectFileMenuClosed();

    rerender(<LockableBar locked={false} />);
    // Base UI opens a menu one animation frame after the press.
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

    expect(screen.queryByText("New")).toBeNull();

    await user.click(menuButton("File"));

    expect(await screen.findByRole("menuitem", { name: "New" })).toBeDefined();

    await user.keyboard("{Escape}");

    await expectFileMenuClosed();
  });
});

describe("Menubar that gets disabled while one of its menus is open", () => {
  it("closes the open menu", async () => {
    const { rerender } = await openFileMenu();

    rerender(<LockableBar locked={false} barLocked />);

    await expectFileMenuClosed();
  });

  it("keeps the menu closed when the bar is enabled again, and opens it on a press", async () => {
    const { user, rerender } = await openFileMenu();
    rerender(<LockableBar locked={false} barLocked />);
    await expectFileMenuClosed();

    rerender(<LockableBar locked={false} />);
    // Base UI opens a menu one animation frame after the press.
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

    expect(screen.queryByText("New")).toBeNull();

    await user.click(menuButton("File"));

    expect(await screen.findByRole("menuitem", { name: "New" })).toBeDefined();
  });
});

/** A bar with two menus, of which the app disables `File`, or both, while the app runs. */
function TwoMenuBar({
  fileLocked = false,
  barLocked = false,
}: {
  fileLocked?: boolean;
  barLocked?: boolean;
}) {
  return (
    <Menubar disabled={barLocked}>
      <MenubarMenu label="File" disabled={fileLocked}>
        <MenuItem>New</MenuItem>
      </MenubarMenu>
      <MenubarMenu label="View">
        <MenuItem>Zoom</MenuItem>
      </MenubarMenu>
    </Menubar>
  );
}

/** Base UI opens a menu one animation frame after the input that asks for it. */
const nextFrame = () =>
  act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

type Rerender = ReturnType<typeof render>["rerender"];

/** Two ways in which an app takes an open `File` menu away. */
const disablings = [
  {
    change: "the app disables File",
    disable: async (rerender: Rerender) => {
      rerender(<TwoMenuBar fileLocked />);
      await expectFileMenuClosed();
    },
  },
  {
    change: "the whole bar is disabled and enabled again",
    disable: async (rerender: Rerender) => {
      rerender(<TwoMenuBar barLocked />);
      await expectFileMenuClosed();
      rerender(<TwoMenuBar />);
      await nextFrame();
    },
  },
];

/**
 * A person opens the `File` menu with the keyboard. Base UI keeps the reason of the opening,
 * so this is not the same as a menu that a press opened.
 */
const openFileMenuByKeyboard = async () => {
  const user = userEvent.setup();
  const { rerender } = render(<TwoMenuBar />);
  act(() => menuButton("File").focus());
  await user.keyboard("{ArrowDown}");
  const item = await screen.findByRole("menuitem", { name: "New" });
  await waitFor(() => expect(document.activeElement).toBe(item));
  return { user, rerender };
};

type Orientation = "horizontal" | "vertical";

/** Opens the `File` menu of a bar and returns the menu. */
const openPlacedMenu = async (
  orientation: Orientation,
  direction: "ltr" | "rtl" = "ltr",
  theme = createTheme({}),
) => {
  const user = userEvent.setup();
  render(
    <ThemeProvider theme={theme}>
      <DirectionProvider direction={direction}>
        <Menubar orientation={orientation}>
          <MenubarMenu label="File">
            <MenuItem>New</MenuItem>
          </MenubarMenu>
        </Menubar>
      </DirectionProvider>
    </ThemeProvider>,
  );
  await user.click(menuButton("File"));
  const menu = await screen.findByRole("menu");
  // Base UI computes the position after the menu is in the page.
  await nextFrame();
  return menu;
};

/** Opens the `File` menu of a bar and returns the side of the button that the menu stands at. */
const openMenuSide = async (
  orientation: Orientation,
  direction?: "ltr" | "rtl",
) => {
  const menu = await openPlacedMenu(orientation, direction);
  return menu.getAttribute("data-side");
};

describe("Menubar with a placement of Menu in the theme", () => {
  const theme = createTheme({
    components: { Menu: { defaultProps: { placement: "bottom-end" } } },
  });

  it("opens a menu of a horizontal bar at the placement of the theme", async () => {
    const menu = await openPlacedMenu("horizontal", "ltr", theme);

    expect(menu.getAttribute("data-side")).toBe("bottom");
    expect(menu.getAttribute("data-align")).toBe("end");
  });

  it("still opens a menu of a vertical bar at the side of its button", async () => {
    const menu = await openPlacedMenu("vertical", "ltr", theme);

    expect(["inline-end", "right"]).toContain(menu.getAttribute("data-side"));
  });
});

describe("Menubar placement of an open menu", () => {
  it("opens a menu at the side of its button in a vertical bar", async () => {
    // The two names mean the same side in a page that reads from left to right.
    expect(["inline-end", "right"]).toContain(await openMenuSide("vertical"));
  });

  it("opens a menu at the left of its button in a vertical bar of a page that reads from right to left", async () => {
    expect(["inline-end", "left"]).toContain(
      await openMenuSide("vertical", "rtl"),
    );
  });

  it("opens a menu below its button in a horizontal bar", async () => {
    expect(await openMenuSide("horizontal")).toBe("bottom");
  });
});

describe("Menubar after disabled closed its open menu", () => {
  it.each(disablings)(
    "opens no other menu on hover, after $change",
    async ({ disable }) => {
      const { rerender } = await openFileMenuByKeyboard();
      await disable(rerender);

      // `user.hover` also moves the focus. See `hoverWhileFileIsOpen`.
      fireEvent.mouseEnter(menuButton("View"));
      fireEvent.mouseMove(menuButton("View"));

      expect(screen.queryByText("Zoom")).toBeNull();
      await nextFrame();
      expect(screen.queryByText("Zoom")).toBeNull();
    },
  );

  it.each(disablings)(
    "opens another menu on a press, after $change",
    async ({ disable }) => {
      const { user, rerender } = await openFileMenuByKeyboard();
      await disable(rerender);

      await user.click(menuButton("View"));

      expect(
        await screen.findByRole("menuitem", { name: "Zoom" }),
      ).toBeDefined();
    },
  );
});
