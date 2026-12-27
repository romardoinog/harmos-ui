import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import ClickAwayListener from "../ClickAwayListener";
import Portal from "../Portal";

afterEach(cleanup);

const renderListener = async () => {
  const onClickAway = vi.fn();
  render(
    <>
      <ClickAwayListener onClickAway={onClickAway}>
        <p>Panel</p>
        <Portal>
          <button type="button">In portal</button>
        </Portal>
      </ClickAwayListener>
      <p>Rest of the page</p>
    </>,
  );
  await screen.findByRole("button", { name: "In portal" });
  return { onClickAway, user: userEvent.setup() };
};

describe("ClickAwayListener", () => {
  it.each(["Panel", "In portal"])(
    "ignores a press on the child '%s'",
    async (text) => {
      const { onClickAway, user } = await renderListener();

      await user.click(screen.getByText(text));

      expect(onClickAway).not.toHaveBeenCalled();
    },
  );

  it("runs onClickAway once for each press outside", async () => {
    const { onClickAway, user } = await renderListener();

    await user.click(screen.getByText("Rest of the page"));
    expect(onClickAway).toHaveBeenCalledTimes(1);

    await user.click(screen.getByText("Rest of the page"));
    expect(onClickAway).toHaveBeenCalledTimes(2);
  });

  it("runs onClickAway for a press outside after a press in a portal", async () => {
    const { onClickAway, user } = await renderListener();
    await user.click(screen.getByText("In portal"));
    onClickAway.mockClear();

    await user.click(screen.getByText("Rest of the page"));

    expect(onClickAway).toHaveBeenCalledTimes(1);
  });
});
