import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import BottomNavigation, {
  BottomNavigationAction,
  type BottomNavigationActionProps,
  type BottomNavigationProps,
} from "./BottomNavigation";

afterEach(cleanup);

/** Draws the screens Home and Rooms. `rooms` holds more props of the second action. */
const renderNavigation = (
  props: Pick<BottomNavigationProps, "value" | "onChange">,
  rooms: Pick<BottomNavigationActionProps, "onClick" | "disabled"> = {},
) =>
  render(
    <BottomNavigation aria-label="Main" {...props}>
      <BottomNavigationAction value="home" label="Home" icon={<i>#</i>} />
      <BottomNavigationAction
        value="rooms"
        label="Rooms"
        icon={<i>#</i>}
        {...rooms}
      />
    </BottomNavigation>,
  );

const currentScreens = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-current") === "page")
    .map((button) => button.textContent);

describe("BottomNavigation", () => {
  it("is a navigation with the name of the app", () => {
    renderNavigation({ value: "home" });

    expect(screen.getByRole("navigation", { name: "Main" })).toBeDefined();
  });

  it.each([
    { value: "home", current: ["#Home"] },
    { value: "rooms", current: ["#Rooms"] },
    { value: null, current: [] },
  ])(
    "marks $current as the current page with the value $value",
    ({ value, current }) => {
      renderNavigation({ value });

      expect(currentScreens()).toEqual(current);
    },
  );

  it("calls onClick of the action and onChange with its value on a press", async () => {
    const onChange = vi.fn();
    const onClick = vi.fn();
    renderNavigation({ value: "home", onChange }, { onClick });

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /Rooms/ }));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls).toEqual([["rooms"]]);
  });

  it("keeps the current page until the app changes the value", async () => {
    renderNavigation({ value: "home", onChange: vi.fn() });

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: /Rooms/ }));

    expect(currentScreens()).toEqual(["#Home"]);
  });

  it("does not open the screen of a disabled action", async () => {
    const onChange = vi.fn();
    renderNavigation({ value: "home", onChange }, { disabled: true });

    await userEvent
      .setup({ pointerEventsCheck: 0 })
      .click(screen.getByRole("button", { name: /Rooms/ }));

    expect(onChange).not.toHaveBeenCalled();
  });
});
