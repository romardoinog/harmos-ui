import { type MouseEvent, useState } from "react";
import { flushSync } from "react-dom";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Menu, {
  MenuCheckboxItem,
  MenuItem,
  type MenuProps,
  SubMenu,
} from "./Menu";

afterEach(cleanup);

interface OwnButtonProps {
  onClose: () => void;
  onButtonClick?: () => void;
  onElsewhereClick?: () => void;
  /** The button only opens the menu. Without it, the button toggles. */
  opensOnly?: boolean;
}

/** An app that opens the menu from its own button, without `trigger`. */
function OwnButtonMenu({
  onClose,
  onButtonClick,
  onElsewhereClick,
  opensOnly = false,
}: OwnButtonProps) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          onButtonClick?.();
          setAnchor(opensOnly || anchor == null ? event.currentTarget : null);
        }}
      >
        Own button <span>icon</span>
      </button>
      <button type="button" onClick={onElsewhereClick}>
        Elsewhere
      </button>
      <Menu
        open={anchor != null}
        anchorEl={anchor}
        onClose={() => {
          onClose();
          // A browser applies the new state before the click handler of the button runs.
          // jsdom needs `flushSync` to do the same.
          flushSync(() => setAnchor(null));
        }}
      >
        <MenuItem>Rename</MenuItem>
      </Menu>
    </>
  );
}

type User = ReturnType<typeof userEvent.setup>;

const openFromOwnButton = async (
  props: Omit<OwnButtonProps, "onClose" | "onButtonClick"> = {},
) => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onButtonClick = vi.fn();
  render(
    <OwnButtonMenu
      {...props}
      onClose={onClose}
      onButtonClick={onButtonClick}
    />,
  );
  await user.click(screen.getByText("Own button"));
  await screen.findByText("Rename");
  return { user, onClose, onButtonClick };
};

const expectClosed = () =>
  waitFor(() => expect(screen.queryByText("Rename")).toBeNull());

describe("Menu at the own button of an app", () => {
  it.each([{ target: "Own button" }, { target: "icon" }])(
    "closes and stays closed on a second click on $target",
    async ({ target }) => {
      const { user, onClose } = await openFromOwnButton();

      await user.click(screen.getByText(target));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it("closes on a press elsewhere", async () => {
    const { user, onClose } = await openFromOwnButton();

    await user.click(screen.getByText("Elsewhere"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape", async () => {
    const { user, onClose } = await openFromOwnButton();

    await user.keyboard("{Escape}");

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    { button: "toggles", opensOnly: false, target: "Own button" },
    { button: "toggles", opensOnly: false, target: "icon" },
    { button: "only opens", opensOnly: true, target: "Own button" },
    { button: "only opens", opensOnly: true, target: "icon" },
  ])(
    "keeps the click of the closing press from a button that $button, and opens on the next press ($target)",
    async ({ opensOnly, target }) => {
      const { user, onClose, onButtonClick } = await openFromOwnButton({
        opensOnly,
      });

      await user.click(screen.getByText(target));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).toHaveBeenCalledTimes(1);

      await user.click(screen.getByText(target));

      expect(await screen.findByText("Rename")).toBeDefined();
      expect(onButtonClick).toHaveBeenCalledTimes(2);
    },
  );

  it.each([
    {
      next: "a click",
      press: (user: User, button: HTMLElement) => user.click(button),
    },
    {
      next: "the Enter key",
      press: async (user: User, button: HTMLElement) => {
        act(() => button.focus());
        await user.keyboard("{Enter}");
      },
    },
  ])(
    "gives the button $next after a press on it that is dragged away",
    async ({ press }) => {
      const { user, onClose, onButtonClick } = await openFromOwnButton();
      const button = screen.getByText("Own button");

      await user.pointer([
        { keys: "[MouseLeft>]", target: button },
        { target: screen.getByText("Elsewhere") },
        { keys: "[/MouseLeft]" },
      ]);
      // A release outside the button gives no click. Escape closes a menu that is still open.
      await user.keyboard("{Escape}");
      await expectClosed();
      await press(user, button);

      expect(await screen.findByText("Rename")).toBeDefined();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).toHaveBeenCalledTimes(2);
    },
  );
});

/** An app whose menu is open at the first render, without a press on its own button. */
function OpenAtStartMenu({
  onClose,
  onButtonClick,
  opensOnly = false,
}: OwnButtonProps) {
  const [button, setButton] = useState<Element | null>(null);
  const [open, setOpen] = useState(true);
  return (
    <>
      <button
        type="button"
        ref={setButton}
        onClick={() => {
          onButtonClick?.();
          setOpen(opensOnly || !open);
        }}
      >
        Own button
      </button>
      <Menu
        open={open}
        anchorEl={button}
        onClose={() => {
          onClose();
          flushSync(() => setOpen(false));
        }}
      >
        <MenuItem>Rename</MenuItem>
      </Menu>
    </>
  );
}

const renderOpenAtStart = async (opensOnly: boolean) => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onButtonClick = vi.fn();
  render(
    <OpenAtStartMenu
      opensOnly={opensOnly}
      onClose={onClose}
      onButtonClick={onButtonClick}
    />,
  );
  await screen.findByText("Rename");
  return { user, onClose, onButtonClick };
};

describe("Menu that is open at the first render", () => {
  it.each([
    { button: "toggles", opensOnly: false },
    { button: "only opens", opensOnly: true },
  ])(
    "closes on its button that $button, and opens on the next press",
    async ({ opensOnly }) => {
      const { user, onClose, onButtonClick } =
        await renderOpenAtStart(opensOnly);

      await user.click(screen.getByText("Own button"));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).not.toHaveBeenCalled();

      await user.click(screen.getByText("Own button"));

      expect(await screen.findByText("Rename")).toBeDefined();
      expect(onButtonClick).toHaveBeenCalledTimes(1);
    },
  );
});

/** An app with one menu that two buttons share. It stands at the button that was pressed last. */
function SharedMenu({
  onClose,
  onSecondClick,
}: {
  onClose: () => void;
  onSecondClick: () => void;
}) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  const toggle = (event: MouseEvent<HTMLButtonElement>) =>
    setAnchor(anchor === event.currentTarget ? null : event.currentTarget);
  return (
    <>
      <button type="button" onClick={toggle}>
        First
      </button>
      <button
        type="button"
        onClick={(event) => {
          onSecondClick();
          toggle(event);
        }}
      >
        Second
      </button>
      <Menu
        open={anchor != null}
        anchorEl={anchor}
        onClose={() => {
          onClose();
          flushSync(() => setAnchor(null));
        }}
      >
        <MenuItem>Rename</MenuItem>
      </Menu>
    </>
  );
}

describe("Menu that two buttons share", () => {
  it("closes on a second press on the button that it moved to", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSecondClick = vi.fn();
    render(<SharedMenu onClose={onClose} onSecondClick={onSecondClick} />);
    await user.click(screen.getByText("First"));
    await screen.findByText("Rename");
    await user.click(screen.getByText("Second"));
    await screen.findByText("Rename");

    await user.click(screen.getByText("Second"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onSecondClick).toHaveBeenCalledTimes(1);
  });
});

describe("Menu with a trigger", () => {
  it("closes on a second click on the trigger", async () => {
    const user = userEvent.setup();
    render(
      <Menu trigger={<button type="button">Open</button>}>
        <MenuItem>Rename</MenuItem>
      </Menu>,
    );
    await user.click(screen.getByText("Open"));
    await screen.findByText("Rename");

    await user.click(screen.getByText("Open"));

    await expectClosed();
  });
});

// JSX accepts any hyphenated attribute. `Pick` makes the type-check require both props on `Menu`.
type MenuNaming = Pick<MenuProps, "aria-label" | "aria-labelledby">;

/** An app that names a menu that stands at an element, without `trigger`. */
function NamedAnchorMenu(naming: MenuNaming) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  return (
    <>
      <span id="column-name">Name</span>
      <button type="button" ref={setAnchor}>
        Anchor
      </button>
      <Menu {...naming} open anchorEl={anchor}>
        <MenuItem>Rename</MenuItem>
      </Menu>
    </>
  );
}

/** An app that names a menu with a trigger. */
function NamedTriggerMenu(naming: MenuNaming) {
  return (
    <>
      <span id="file-name">File</span>
      <Menu {...naming} trigger={<button type="button">Open</button>}>
        <MenuItem>Rename</MenuItem>
      </Menu>
    </>
  );
}

describe("Name of a menu", () => {
  it.each<{ prop: string; naming: MenuNaming; name: string }>([
    {
      prop: "aria-label",
      naming: { "aria-label": "Column actions" },
      name: "Column actions",
    },
    {
      prop: "aria-labelledby",
      naming: { "aria-labelledby": "column-name" },
      name: "Name",
    },
  ])(
    "names a menu without a trigger after its $prop",
    async ({ naming, name }) => {
      render(<NamedAnchorMenu {...naming} />);

      expect(await screen.findByRole("menu", { name })).toBeDefined();
    },
  );

  it.each<{ props: string; naming: MenuNaming; name: string }>([
    {
      props: "aria-label",
      naming: { "aria-label": "File actions" },
      name: "File actions",
    },
    {
      props: "aria-labelledby",
      naming: { "aria-labelledby": "file-name" },
      name: "File",
    },
    { props: "no naming prop", naming: {}, name: "Open" },
    {
      props: "both naming props as undefined",
      naming: { "aria-label": undefined, "aria-labelledby": undefined },
      name: "Open",
    },
    {
      props: "both naming props",
      naming: {
        "aria-label": "File actions",
        "aria-labelledby": "file-name",
      },
      name: "File",
    },
  ])(
    'names the menu of a trigger "$name" with $props',
    async ({ naming, name }) => {
      const user = userEvent.setup();
      render(<NamedTriggerMenu {...naming} />);

      await user.click(screen.getByText("Open"));

      expect(await screen.findByRole("menu", { name })).toBeDefined();
    },
  );
});

/** An app that places the menu at a card around its trigger. */
function CardMenu({ onClose }: { onClose: () => void }) {
  const [card, setCard] = useState<Element | null>(null);
  return (
    <div ref={setCard}>
      <p>Card text</p>
      <Menu
        trigger={<button type="button">Open</button>}
        anchorEl={card}
        onClose={onClose}
      >
        <MenuItem>Rename</MenuItem>
      </Menu>
    </div>
  );
}

const openFromCard = async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<CardMenu onClose={onClose} />);
  await user.click(screen.getByText("Open"));
  await screen.findByText("Rename");
  return { user, onClose };
};

describe("Menu with a trigger inside its anchor", () => {
  it("closes on a press on the text of the card", async () => {
    const { user, onClose } = await openFromCard();

    await user.click(screen.getByText("Card text"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on a second press on the trigger", async () => {
    const { user } = await openFromCard();

    await user.click(screen.getByText("Open"));

    await expectClosed();
  });
});

/** An app that controls the menu and places it at an element, without `trigger`. */
function ControlledMenu({ disabled }: { disabled: boolean }) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  return (
    <>
      <button type="button" ref={setAnchor}>
        Anchor
      </button>
      <Menu open anchorEl={anchor} disabled={disabled}>
        <MenuItem>Rename</MenuItem>
      </Menu>
    </>
  );
}

describe("Menu that is disabled and controlled", () => {
  it("shows no menu until it is enabled", async () => {
    const { rerender } = render(<ControlledMenu disabled />);

    expect(screen.queryByText("Rename")).toBeNull();

    rerender(<ControlledMenu disabled={false} />);

    expect(await screen.findByText("Rename")).toBeDefined();
  });

  it("leaves the screen when an open menu gets disabled", async () => {
    const { rerender } = render(<ControlledMenu disabled={false} />);
    await screen.findByText("Rename");

    rerender(<ControlledMenu disabled />);

    await expectClosed();
  });
});

/** An app whose menu holds its own open state. The app passes no `open`. */
function ActionsMenu({ disabled }: { disabled: boolean }) {
  return (
    <Menu disabled={disabled} trigger={<button type="button">Actions</button>}>
      <MenuItem>Rename</MenuItem>
    </Menu>
  );
}

/** An app that disables the menu from an item of the menu itself. */
function SelfDisablingMenu() {
  const [disabled, setDisabled] = useState(false);
  return (
    <Menu disabled={disabled} trigger={<button type="button">Actions</button>}>
      <MenuCheckboxItem onChange={(_event, checked) => setDisabled(checked)}>
        Rename
      </MenuCheckboxItem>
    </Menu>
  );
}

const openFromActions = async () => {
  const user = userEvent.setup();
  const { rerender } = render(<ActionsMenu disabled={false} />);
  await user.click(screen.getByText("Actions"));
  await screen.findByText("Rename");
  return { user, rerender };
};

describe("Menu that is disabled and holds its own open state", () => {
  it("closes when a checkbox item of the menu disables it", async () => {
    const user = userEvent.setup();
    render(<SelfDisablingMenu />);
    await user.click(screen.getByText("Actions"));

    await user.click(await screen.findByText("Rename"));

    await expectClosed();
  });

  it("closes when the app disables an open menu", async () => {
    const { rerender } = await openFromActions();

    rerender(<ActionsMenu disabled />);

    await expectClosed();
  });

  it("stays closed when it is enabled again, and opens on a press", async () => {
    const { user, rerender } = await openFromActions();
    rerender(<ActionsMenu disabled />);
    await expectClosed();

    rerender(<ActionsMenu disabled={false} />);
    // Base UI opens a menu one animation frame after the press.
    await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

    expect(screen.queryByText("Rename")).toBeNull();

    await user.click(screen.getByText("Actions"));

    expect(await screen.findByText("Rename")).toBeDefined();

    await user.keyboard("{Escape}");

    await expectClosed();
  });

  it("opens on a press on its trigger and closes on Escape while enabled", async () => {
    const { user } = await openFromActions();

    await user.keyboard("{Escape}");

    await expectClosed();
  });
});

/** Base UI opens a menu one animation frame after the input that asks for it. */
const nextFrame = () =>
  act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

/** An app that hears each time its menu closes. The app passes no `open`. */
function ReportingMenu({
  disabled,
  onClose,
}: {
  disabled: boolean;
  onClose: () => void;
}) {
  return (
    <Menu
      disabled={disabled}
      // A new function at each render, as an app usually passes it.
      onClose={() => onClose()}
      trigger={<button type="button">Actions</button>}
    >
      <MenuItem>Rename</MenuItem>
    </Menu>
  );
}

describe("onClose of a menu that holds its own open state", () => {
  it("is called once when disabled closes the open menu", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(
      <ReportingMenu disabled={false} onClose={onClose} />,
    );
    await user.click(screen.getByText("Actions"));
    await screen.findByText("Rename");
    expect(onClose).not.toHaveBeenCalled();

    rerender(<ReportingMenu disabled onClose={onClose} />);

    await expectClosed();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));

    rerender(<ReportingMenu disabled onClose={onClose} />);
    rerender(<ReportingMenu disabled={false} onClose={onClose} />);
    await nextFrame();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("is not called for a menu that is disabled from the start", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(<ReportingMenu disabled onClose={onClose} />);

    await user.click(screen.getByText("Actions"));
    await nextFrame();
    rerender(<ReportingMenu disabled onClose={onClose} />);

    expect(onClose).not.toHaveBeenCalled();
  });

  it("is not called when a menu that was never opened gets disabled", async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <ReportingMenu disabled={false} onClose={onClose} />,
    );

    rerender(<ReportingMenu disabled onClose={onClose} />);
    await nextFrame();

    expect(onClose).not.toHaveBeenCalled();
  });

  it("is not called again when a menu that was closed gets disabled", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(
      <ReportingMenu disabled={false} onClose={onClose} />,
    );
    await user.click(screen.getByText("Actions"));
    await screen.findByText("Rename");
    await user.keyboard("{Escape}");
    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<ReportingMenu disabled onClose={onClose} />);
    await nextFrame();

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

/** An app that disables a submenu while the app runs. */
function MoveMenu({ locked }: { locked: boolean }) {
  return (
    <Menu trigger={<button type="button">Actions</button>}>
      <MenuItem>Rename</MenuItem>
      <SubMenu label="Move to" disabled={locked}>
        <MenuItem>First floor</MenuItem>
      </SubMenu>
    </Menu>
  );
}

/** The text of the item is the only text of the focused element. */
const expectFocusOn = (name: string) =>
  waitFor(() => expect(document.activeElement?.textContent).toBe(name));

const openSubMenuByKeyboard = async (user: User) => {
  act(() => screen.getByText("Actions").focus());
  await user.keyboard("{ArrowDown}");
  await expectFocusOn("Rename");
  await user.keyboard("{ArrowDown}");
  await expectFocusOn("Move to");
  await user.keyboard("{ArrowRight}");
  await screen.findByText("First floor");
  await expectFocusOn("First floor");
};

const openSubMenuByClick = async (user: User) => {
  await user.click(screen.getByText("Actions"));
  await user.click(await screen.findByText("Move to"));
  await screen.findByText("First floor");
};

const expectSubMenuClosed = () =>
  waitFor(() => expect(screen.queryByText("First floor")).toBeNull());

describe("SubMenu that gets disabled while it is open", () => {
  it.each([
    { input: "the keyboard", openSubMenu: openSubMenuByKeyboard },
    { input: "a click", openSubMenu: openSubMenuByClick },
  ])(
    "closes and keeps its parent menu open, after it was opened with $input",
    async ({ openSubMenu }) => {
      const user = userEvent.setup();
      const { rerender } = render(<MoveMenu locked={false} />);
      await openSubMenu(user);

      rerender(<MoveMenu locked />);

      await expectSubMenuClosed();
      await nextFrame();
      expect(screen.queryByText("Rename")).not.toBeNull();
      expect(screen.queryByText("Move to")).not.toBeNull();
    },
  );

  it("stays closed when it is enabled again, until it is opened again", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<MoveMenu locked={false} />);
    await openSubMenuByKeyboard(user);
    rerender(<MoveMenu locked />);
    await expectSubMenuClosed();

    rerender(<MoveMenu locked={false} />);
    await nextFrame();

    expect(screen.queryByText("First floor")).toBeNull();
    expect(screen.queryByText("Rename")).not.toBeNull();

    act(() => screen.getByRole("menuitem", { name: "Move to" }).focus());
    await user.keyboard("{ArrowRight}");

    expect(await screen.findByText("First floor")).toBeDefined();
  });
});

/**
 * Presses the mouse with no wait, so no animation frame can run before the next line of the test.
 * Base UI opens the menu in that frame.
 */
const mousePress = (element: Element) => {
  fireEvent.mouseDown(element);
  fireEvent.mouseUp(element);
};

/** The same for a finger. Base UI reads the kind of the pointer from `pointerdown`. */
const touchPress = (element: Element) => {
  fireEvent.pointerDown(element, { pointerType: "touch" });
  mousePress(element);
};

/** An app that hears each time its menu opens. The app passes no `open`. */
function OpenReportingMenu({
  disabled,
  onOpen,
}: {
  disabled: boolean;
  onOpen: () => void;
}) {
  return (
    <Menu
      disabled={disabled}
      onOpen={onOpen}
      trigger={<button type="button">Actions</button>}
    >
      <MenuItem>Rename</MenuItem>
    </Menu>
  );
}

/** An app whose field saves when the focus leaves it, and disables the menu while it saves. */
function SavingForm({
  savesOnBlur,
  onOpen,
}: {
  savesOnBlur: boolean;
  onOpen: () => void;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <>
      <input aria-label="Name" onBlur={() => setSaving(savesOnBlur)} />
      <OpenReportingMenu disabled={saving} onOpen={onOpen} />
    </>
  );
}

const pressFromField = async (savesOnBlur: boolean) => {
  const user = userEvent.setup();
  const onOpen = vi.fn();
  render(<SavingForm savesOnBlur={savesOnBlur} onOpen={onOpen} />);
  const field = screen.getByLabelText("Name");
  await user.click(field);
  expect(document.activeElement).toBe(field);

  // The focus leaves the field at `mousedown`, before the frame in which the menu opens.
  await user.click(screen.getByText("Actions"));
  await nextFrame();
  return { onOpen };
};

describe("Menu that gets disabled between the press and the opening", () => {
  it("opens one frame after a mouse press while it stays enabled", async () => {
    const onOpen = vi.fn();
    render(<OpenReportingMenu disabled={false} onOpen={onOpen} />);

    mousePress(screen.getByText("Actions"));

    expect(screen.queryByText("Rename")).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();

    await nextFrame();

    expect(screen.queryByText("Rename")).not.toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("stays closed and does not call onOpen", async () => {
    const onOpen = vi.fn();
    const { rerender } = render(
      <OpenReportingMenu disabled={false} onOpen={onOpen} />,
    );
    mousePress(screen.getByText("Actions"));

    rerender(<OpenReportingMenu disabled onOpen={onOpen} />);
    await nextFrame();

    expect(screen.queryByText("Rename")).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens on a press when it is enabled again after a cancelled opening", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { rerender } = render(
      <OpenReportingMenu disabled={false} onOpen={onOpen} />,
    );
    mousePress(screen.getByText("Actions"));
    rerender(<OpenReportingMenu disabled onOpen={onOpen} />);
    await nextFrame();

    rerender(<OpenReportingMenu disabled={false} onOpen={onOpen} />);
    await nextFrame();

    expect(screen.queryByText("Rename")).toBeNull();

    await user.click(screen.getByText("Actions"));

    expect(await screen.findByText("Rename")).toBeDefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("opens on a press that takes the focus from a field that stays enabled", async () => {
    const { onOpen } = await pressFromField(false);

    expect(screen.queryByText("Rename")).not.toBeNull();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("stays closed when the press takes the focus from a field that disables it", async () => {
    const { onOpen } = await pressFromField(true);

    expect(screen.getByText("Actions").hasAttribute("data-disabled")).toBe(
      true,
    );
    expect(screen.queryByText("Rename")).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });
});

/** Opens the parent menu, and leaves the submenu closed. */
const renderOpenMoveMenu = async () => {
  const user = userEvent.setup();
  const { rerender } = render(<MoveMenu locked={false} />);
  await user.click(screen.getByText("Actions"));
  const item = await screen.findByText("Move to");
  return { item, rerender };
};

describe("SubMenu that gets disabled between a touch press and the opening", () => {
  it("opens one frame after a touch press while it stays enabled", async () => {
    const { item } = await renderOpenMoveMenu();

    touchPress(item);

    expect(screen.queryByText("First floor")).toBeNull();

    await nextFrame();

    expect(screen.queryByText("First floor")).not.toBeNull();
  });

  it("stays closed and keeps its parent menu open", async () => {
    const { item, rerender } = await renderOpenMoveMenu();
    touchPress(item);

    rerender(<MoveMenu locked />);
    await nextFrame();

    expect(screen.queryByText("First floor")).toBeNull();
    expect(screen.queryByText("Rename")).not.toBeNull();
  });
});
