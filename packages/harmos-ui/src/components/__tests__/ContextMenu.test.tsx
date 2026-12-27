import { useState } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ContextMenu from "../ContextMenu";
import Divider from "../Divider";
import { MenuCheckboxItem, MenuItem, SubMenu } from "../Menu";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const area = <div>File area</div>;

async function rightClick() {
  const user = userEvent.setup();
  await user.pointer({
    keys: "[MouseRight]",
    target: screen.getByText("File area"),
  });
  return user;
}

const closed = () =>
  waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

/**
 * Waits for the menu to take the focus. Base UI moves it there one frame after the menu appears,
 * and an arrow key pressed before that goes to the document.
 */
async function menuFocused() {
  const menu = await screen.findByRole("menu");
  await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
}

/** Waits for the focus to reach an item. Base UI moves it one frame after the arrow key. */
const itemFocused = (label: string) =>
  waitFor(() => expect(document.activeElement?.textContent).toBe(label));

describe("ContextMenu", () => {
  it("shows the area and no menu at first", () => {
    render(
      <ContextMenu trigger={area}>
        <MenuItem>Rename</MenuItem>
      </ContextMenu>,
    );

    expect(screen.getByText("File area")).toBeDefined();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens on a right click with its items and calls onOpen", async () => {
    const onOpen = vi.fn();
    const onClose = vi.fn();
    render(
      <ContextMenu trigger={area} onOpen={onOpen} onClose={onClose}>
        <MenuItem>Rename</MenuItem>
        <Divider />
        <MenuItem>Delete</MenuItem>
      </ContextMenu>,
    );

    await rightClick();

    await screen.findByRole("menu");
    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeDefined();
    expect(screen.getByRole("separator")).toBeDefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on Escape and calls onClose", async () => {
    const onClose = vi.fn();
    render(
      <ContextMenu trigger={area} onClose={onClose}>
        <MenuItem>Rename</MenuItem>
      </ContextMenu>,
    );
    const user = await rightClick();
    await screen.findByRole("menu");

    await user.keyboard("{Escape}");

    await closed();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith();
  });

  it("runs the pressed item and closes", async () => {
    const onPick = vi.fn();
    const onClose = vi.fn();
    render(
      <ContextMenu trigger={area} onClose={onClose}>
        <MenuItem onClick={onPick}>Rename</MenuItem>
      </ContextMenu>,
    );
    const user = await rightClick();

    await user.click(await screen.findByRole("menuitem", { name: "Rename" }));

    await closed();
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("moves with the arrow keys and picks with Enter", async () => {
    const onRename = vi.fn();
    const onDelete = vi.fn();
    render(
      <ContextMenu trigger={area}>
        <MenuItem onClick={onRename}>Rename</MenuItem>
        <MenuItem onClick={onDelete}>Delete</MenuItem>
      </ContextMenu>,
    );
    const user = await rightClick();
    await menuFocused();

    await user.keyboard("{ArrowDown}");
    await itemFocused("Rename");
    await user.keyboard("{ArrowDown}");
    await itemFocused("Delete");
    await user.keyboard("{Enter}");

    await closed();
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onRename).not.toHaveBeenCalled();
  });

  it("ticks a MenuCheckboxItem and stays open", async () => {
    const onChange = vi.fn();
    render(
      <ContextMenu trigger={area}>
        <MenuCheckboxItem onChange={onChange}>Show hidden</MenuCheckboxItem>
      </ContextMenu>,
    );
    const user = await rightClick();
    const item = await screen.findByRole("menuitemcheckbox", {
      name: "Show hidden",
    });

    await user.click(item);

    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), true);
    expect(item.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menu")).toBeDefined();
  });

  it("opens a SubMenu from the keyboard", async () => {
    render(
      <ContextMenu trigger={area}>
        <SubMenu label="Share">
          <MenuItem>Email</MenuItem>
        </SubMenu>
      </ContextMenu>,
    );
    const user = await rightClick();
    await menuFocused();

    await user.keyboard("{ArrowDown}");
    await itemFocused("Share");
    await user.keyboard("{ArrowRight}");

    expect(
      await screen.findByRole("menuitem", { name: "Email" }),
    ).toBeDefined();
  });

  it("draws the icon of a SubMenu before its label, and nothing extra without one", async () => {
    render(
      <ContextMenu trigger={area}>
        <SubMenu label="Share" icon={<svg data-testid="share-icon" />}>
          <MenuItem>Email</MenuItem>
        </SubMenu>
        <SubMenu label="Move">
          <MenuItem>Archive</MenuItem>
        </SubMenu>
      </ContextMenu>,
    );
    await rightClick();

    const share = await screen.findByRole("menuitem", { name: "Share" });
    const move = screen.getByRole("menuitem", { name: "Move" });

    // The icon, the label and the arrow. Without an icon, the label and the arrow.
    expect(share.children).toHaveLength(3);
    expect(move.children).toHaveLength(2);
    const icon = within(share).getByTestId("share-icon");
    const label = within(share).getByText("Share");
    expect(
      icon.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
    for (const item of [share, move]) {
      expect(item.lastElementChild?.tagName).toBe("svg");
      expect(item.lastElementChild?.getAttribute("data-testid")).toBeNull();
    }
  });

  it("does not open when disabled", async () => {
    const onOpen = vi.fn();
    render(
      <ContextMenu trigger={area} disabled onOpen={onOpen}>
        <MenuItem>Rename</MenuItem>
      </ContextMenu>,
    );

    await rightClick();

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens on a long press of a finger", () => {
    vi.useFakeTimers();
    const onOpen = vi.fn();
    render(
      <ContextMenu trigger={area} onOpen={onOpen}>
        <MenuItem>Rename</MenuItem>
      </ContextMenu>,
    );

    fireEvent.touchStart(screen.getByText("File area"), {
      touches: [{ clientX: 20, clientY: 20 }],
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.getByRole("menu")).toBeDefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("does not open on a short tap", () => {
    vi.useFakeTimers();
    render(
      <ContextMenu trigger={area}>
        <MenuItem>Rename</MenuItem>
      </ContextMenu>,
    );
    const target = screen.getByText("File area");

    fireEvent.touchStart(target, { touches: [{ clientX: 20, clientY: 20 }] });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.touchEnd(target, { touches: [] });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(screen.queryByRole("menu")).toBeNull();
  });
});

function SelfDisablingContextMenu({ onClose }: { onClose?: () => void }) {
  const [disabled, setDisabled] = useState(false);
  return (
    <ContextMenu trigger={area} disabled={disabled} onClose={onClose}>
      <MenuCheckboxItem onChange={() => setDisabled(true)}>
        Show hidden
      </MenuCheckboxItem>
    </ContextMenu>
  );
}

const renameMenu = (disabled: boolean) => (
  <ContextMenu trigger={area} disabled={disabled}>
    <MenuItem>Rename</MenuItem>
  </ContextMenu>
);

describe("ContextMenu that gets disabled while it is open", () => {
  it("closes when a MenuCheckboxItem disables it", async () => {
    render(<SelfDisablingContextMenu />);
    const user = await rightClick();

    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "Show hidden" }),
    );

    await closed();
  });

  it("closes when the app sets disabled", async () => {
    const { rerender } = render(renameMenu(false));
    await rightClick();
    await screen.findByRole("menu");

    rerender(renameMenu(true));

    await closed();
  });

  it("stays closed when enabled again, and opens on a new right click", async () => {
    const { rerender } = render(renameMenu(false));
    await rightClick();
    await screen.findByRole("menu");
    rerender(renameMenu(true));
    await closed();

    rerender(renameMenu(false));

    expect(screen.queryByRole("menu")).toBeNull();

    await rightClick();

    expect(await screen.findByRole("menu")).toBeDefined();
  });

  it("calls onClose once when the app sets disabled", async () => {
    const onClose = vi.fn();
    const menu = (disabled: boolean) => (
      <ContextMenu trigger={area} disabled={disabled} onClose={onClose}>
        <MenuItem>Rename</MenuItem>
      </ContextMenu>
    );
    const { rerender } = render(menu(false));
    await rightClick();
    await screen.findByRole("menu");

    rerender(menu(true));
    await closed();
    rerender(menu(true));
    rerender(menu(false));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith();
  });

  it("calls onClose once when a MenuCheckboxItem disables it", async () => {
    const onClose = vi.fn();
    render(<SelfDisablingContextMenu onClose={onClose} />);
    const user = await rightClick();

    await user.click(
      await screen.findByRole("menuitemcheckbox", { name: "Show hidden" }),
    );

    await closed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

/** Puts a finger on the area, sets `disabled` before the long press is over, then waits it out. */
function longPressWithRerender(disabled: boolean) {
  vi.useFakeTimers();
  const onOpen = vi.fn();
  const menu = (isDisabled: boolean) => (
    <ContextMenu trigger={area} disabled={isDisabled} onOpen={onOpen}>
      <MenuItem>Rename</MenuItem>
    </ContextMenu>
  );
  const { rerender } = render(menu(false));

  fireEvent.touchStart(screen.getByText("File area"), {
    touches: [{ clientX: 20, clientY: 20 }],
  });
  act(() => {
    vi.advanceTimersByTime(100);
  });
  rerender(menu(disabled));
  act(() => {
    vi.advanceTimersByTime(800);
  });

  return onOpen;
}

describe("ContextMenu that gets disabled during a long press", () => {
  it("does not open and does not call onOpen", () => {
    const onOpen = longPressWithRerender(true);

    expect(screen.queryByRole("menu")).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("opens and calls onOpen once while it stays enabled", () => {
    const onOpen = longPressWithRerender(false);

    expect(screen.getByRole("menu")).toBeDefined();
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
