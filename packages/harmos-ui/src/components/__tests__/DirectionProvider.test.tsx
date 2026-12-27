import { type ReactNode } from "react";
import { cleanup, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import DirectionProvider, { useDirection } from "../DirectionProvider";
import Slider from "../Slider";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** jsdom has no layout, and the thumb of a slider stays hidden until it can be measured. */
const giveLayout = () =>
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 100,
    bottom: 100,
    width: 100,
    height: 100,
    toJSON: () => ({}),
  });

function Current() {
  return <p>{useDirection()}</p>;
}

describe("DirectionProvider", () => {
  it.each(["ltr", "rtl"] as const)("gives %s to useDirection", (direction) => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <DirectionProvider direction={direction}>{children}</DirectionProvider>
    );

    const { result } = renderHook(() => useDirection(), { wrapper });

    expect(result.current).toBe(direction);
  });

  it("is left to right without a provider", () => {
    const { result } = renderHook(() => useDirection());

    expect(result.current).toBe("ltr");
  });

  it("follows a new direction", () => {
    const { rerender } = render(
      <DirectionProvider direction="ltr">
        <Current />
      </DirectionProvider>,
    );

    rerender(
      <DirectionProvider direction="rtl">
        <Current />
      </DirectionProvider>,
    );

    expect(screen.getByText("rtl")).toBeDefined();
  });

  it("lets the nearest provider win", () => {
    render(
      <DirectionProvider direction="rtl">
        <DirectionProvider direction="ltr">
          <Current />
        </DirectionProvider>
      </DirectionProvider>,
    );

    expect(screen.getByText("ltr")).toBeDefined();
  });

  it.each([
    { direction: "ltr", value: 51 },
    { direction: "rtl", value: 49 },
  ] as const)(
    "makes the right arrow key of a part give $value in $direction",
    async ({ direction, value }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      giveLayout();
      render(
        <DirectionProvider direction={direction}>
          <Slider aria-label="Volume" defaultValue={50} onChange={onChange} />
        </DirectionProvider>,
      );
      const slider = await screen.findByRole("slider", { name: "Volume" });
      slider.focus();

      await user.keyboard("{ArrowRight}");

      expect(onChange).toHaveBeenLastCalledWith(expect.anything(), value);
    },
  );
});
