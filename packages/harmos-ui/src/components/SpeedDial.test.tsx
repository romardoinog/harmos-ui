import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import SpeedDial, { SpeedDialAction } from "./SpeedDial";

afterEach(cleanup);

/** The icons hold text, so a name that includes an icon fails the test. */
function renderDial() {
  const onUpload = vi.fn();
  const onScan = vi.fn();
  render(
    <SpeedDial aria-label="Add a document" icon="plus">
      <SpeedDialAction icon="arrow" label="Upload file" onClick={onUpload} />
      <SpeedDialAction icon="camera" label="Scan page" onClick={onScan} />
    </SpeedDial>,
  );
  const trigger = screen.getByRole("button", { name: "Add a document" });
  return { user: userEvent.setup(), trigger, onUpload, onScan };
}

const action = (name: string) => screen.getByRole("menuitem", { name });

/** Opens the actions with a press and waits until they have the focus. */
async function openDial() {
  const dial = renderDial();
  await dial.user.click(dial.trigger);
  const menu = await screen.findByRole("menu");
  await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
  return dial;
}

const expectClosed = () =>
  waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

describe("SpeedDial", () => {
  it("shows only its button at first", () => {
    const { trigger } = renderDial();

    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.queryByText("Upload file")).toBeNull();
  });

  it("opens its actions on a press, each with its label as its name", async () => {
    const { trigger } = await openDial();

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
    expect(action("Upload file")).toBeDefined();
    expect(action("Scan page")).toBeDefined();
  });

  it("runs only the picked action, once, and closes", async () => {
    const { user, onUpload, onScan } = await openDial();

    await user.click(action("Scan page"));

    await expectClosed();
    expect(onScan).toHaveBeenCalledTimes(1);
    expect(onUpload).not.toHaveBeenCalled();
  });

  it("opens with an arrow key and runs the focused action on Enter", async () => {
    const { user, trigger, onUpload, onScan } = renderDial();
    act(() => trigger.focus());

    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(document.activeElement).toBe(action("Upload file")),
    );
    await user.keyboard("{ArrowDown}");
    await waitFor(() =>
      expect(document.activeElement).toBe(action("Scan page")),
    );
    await user.keyboard("{Enter}");

    await expectClosed();
    expect(onScan).toHaveBeenCalledTimes(1);
    expect(onUpload).not.toHaveBeenCalled();
  });

  it("closes on Escape and gives the focus back to its button", async () => {
    const { user, trigger, onUpload, onScan } = await openDial();

    await user.keyboard("{Escape}");

    await expectClosed();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    expect(onUpload).not.toHaveBeenCalled();
    expect(onScan).not.toHaveBeenCalled();
  });
});
