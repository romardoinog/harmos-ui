import { useState } from "react";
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

import Autocomplete from "../Autocomplete";

afterEach(cleanup);

describe("Autocomplete", () => {
  it("names the combobox with aria-label", () => {
    render(<Autocomplete aria-label="City" options={[]} />);

    expect(screen.getByRole("combobox", { name: "City" })).toBeDefined();
  });
});

const cities = [
  { value: "manila", label: "Manila" },
  { value: "cebu", label: "Cebu" },
];

const cityField = (disabled: boolean) => (
  <Autocomplete aria-label="City" options={cities} disabled={disabled} />
);

async function openList() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Open" }));
  await screen.findByRole("listbox");
  return user;
}

const listClosed = () =>
  waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());

function CityFieldThatDisablesOnPick({ onPick }: { onPick: () => void }) {
  const [disabled, setDisabled] = useState(false);
  return (
    <Autocomplete
      multiple
      aria-label="City"
      options={cities}
      disabled={disabled}
      onChange={() => {
        onPick();
        setDisabled(true);
      }}
    />
  );
}

describe("Autocomplete that gets disabled while its list is open", () => {
  it("closes the list when the app sets disabled", async () => {
    const { rerender } = render(cityField(false));
    await openList();

    rerender(cityField(true));

    await listClosed();
  });

  it("stays closed when enabled again, until the person opens it again", async () => {
    const { rerender } = render(cityField(false));
    await openList();
    rerender(cityField(true));
    await listClosed();

    rerender(cityField(false));

    expect(screen.queryByRole("listbox")).toBeNull();

    await openList();

    expect(screen.getByRole("option", { name: "Manila" })).toBeDefined();
  });

  it("closes a multiple list when onChange disables it", async () => {
    const onPick = vi.fn();
    render(<CityFieldThatDisablesOnPick onPick={onPick} />);
    const user = await openList();

    await user.click(screen.getByRole("option", { name: "Manila" }));

    await listClosed();
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("keeps a multiple list open after a pick while it stays enabled", async () => {
    const onChange = vi.fn();
    render(
      <Autocomplete
        multiple
        aria-label="City"
        options={cities}
        onChange={onChange}
      />,
    );
    const user = await openList();

    await user.click(screen.getByRole("option", { name: "Manila" }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("listbox")).toBeDefined();
    expect(
      screen
        .getByRole("option", { name: "Manila" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });
});

const mousePress = (element: Element) => {
  fireEvent.mouseDown(element);
  fireEvent.mouseUp(element);
};

const nextFrame = () =>
  act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

describe("Autocomplete that gets disabled between the press and the opening", () => {
  it("opens one frame after a mouse press on Open while it stays enabled", async () => {
    render(cityField(false));

    mousePress(screen.getByRole("button", { name: "Open" }));

    expect(screen.queryByRole("listbox")).toBeNull();

    await nextFrame();

    expect(screen.queryByRole("listbox")).not.toBeNull();
  });

  it("stays closed", async () => {
    const { rerender } = render(cityField(false));
    mousePress(screen.getByRole("button", { name: "Open" }));

    rerender(cityField(true));
    await nextFrame();

    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
