import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import TextareaAutosize from "../TextareaAutosize";

afterEach(cleanup);

describe("TextareaAutosize", () => {
  it("defaults to 3 minRows, no maxRows, and plain lh minHeight", () => {
    render(<TextareaAutosize />);
    const area = screen.getByRole("textbox");

    expect(area.getAttribute("rows")).toBe("3");
    expect(area.style.minHeight).toBe("3lh");
    expect(area.style.maxHeight).toBe("");
  });

  it("adds vertical padding and border to minHeight and maxHeight under border-box", () => {
    render(
      <TextareaAutosize
        minRows={2}
        maxRows={5}
        style={{
          boxSizing: "border-box",
          paddingTop: "10px",
          paddingBottom: "12px",
          borderTopStyle: "solid",
          borderBottomStyle: "solid",
          borderTopWidth: "1px",
          borderBottomWidth: "2px",
        }}
      />,
    );
    const area = screen.getByRole("textbox");

    expect(area.getAttribute("rows")).toBe("2");
    expect(area.style.minHeight).toBe("calc(2lh + 25px)");
    expect(area.style.maxHeight).toBe("calc(5lh + 25px)");
  });

  it("sums fractional pixel padding under border-box", () => {
    render(
      <TextareaAutosize
        minRows={2}
        maxRows={4}
        style={{
          boxSizing: "border-box",
          paddingTop: "8.5px",
          paddingBottom: "8.5px",
        }}
      />,
    );
    const area = screen.getByRole("textbox");

    expect(area.style.minHeight).toBe("calc(2lh + 17px)");
    expect(area.style.maxHeight).toBe("calc(4lh + 17px)");
  });

  it.each([
    { label: "omitted", maxRows: undefined },
    { label: "null", maxRows: null },
  ] as const)(
    "leaves maxHeight empty when maxRows is $label",
    ({ maxRows }) => {
      render(
        <TextareaAutosize
          minRows={3}
          maxRows={maxRows}
          style={{
            boxSizing: "border-box",
            paddingTop: "10px",
            paddingBottom: "10px",
          }}
        />,
      );
      const area = screen.getByRole("textbox");

      expect(area.style.minHeight).toBe("calc(3lh + 20px)");
      expect(area.style.maxHeight).toBe("");
    },
  );

  it("keeps plain lh limits under content-box even with padding and border", () => {
    render(
      <TextareaAutosize
        minRows={2}
        maxRows={4}
        style={{
          boxSizing: "content-box",
          paddingTop: "16px",
          paddingBottom: "16px",
          borderTopStyle: "solid",
          borderBottomStyle: "solid",
          borderTopWidth: "2px",
          borderBottomWidth: "2px",
        }}
      />,
    );
    const area = screen.getByRole("textbox");

    expect(area.style.minHeight).toBe("2lh");
    expect(area.style.maxHeight).toBe("4lh");
  });

  it("keeps plain lh limits under border-box when padding and border are zero", () => {
    render(
      <TextareaAutosize
        minRows={3}
        maxRows={6}
        style={{
          boxSizing: "border-box",
          paddingTop: "0px",
          paddingBottom: "0px",
          borderTopWidth: "0px",
          borderBottomWidth: "0px",
        }}
      />,
    );
    const area = screen.getByRole("textbox");

    expect(area.style.minHeight).toBe("3lh");
    expect(area.style.maxHeight).toBe("6lh");
  });

  it("updates height limits when padding or box-sizing changes on re-render", () => {
    const { rerender } = render(
      <TextareaAutosize
        minRows={2}
        maxRows={5}
        style={{
          boxSizing: "border-box",
          paddingTop: "8px",
          paddingBottom: "8px",
        }}
      />,
    );
    const area = screen.getByRole("textbox");

    expect(area.style.minHeight).toBe("calc(2lh + 16px)");
    expect(area.style.maxHeight).toBe("calc(5lh + 16px)");

    rerender(
      <TextareaAutosize
        minRows={2}
        maxRows={5}
        style={{
          boxSizing: "border-box",
          paddingTop: "16px",
          paddingBottom: "16px",
        }}
      />,
    );

    expect(area.style.minHeight).toBe("calc(2lh + 32px)");
    expect(area.style.maxHeight).toBe("calc(5lh + 32px)");

    rerender(
      <TextareaAutosize
        minRows={2}
        maxRows={5}
        style={{
          boxSizing: "content-box",
          paddingTop: "16px",
          paddingBottom: "16px",
        }}
      />,
    );

    expect(area.style.minHeight).toBe("2lh");
    expect(area.style.maxHeight).toBe("5lh");
  });

  it("lets caller style override computed minHeight and maxHeight", () => {
    render(
      <TextareaAutosize
        minRows={2}
        maxRows={5}
        style={{
          boxSizing: "border-box",
          paddingTop: "10px",
          paddingBottom: "10px",
          minHeight: "120px",
          maxHeight: "240px",
        }}
      />,
    );
    const area = screen.getByRole("textbox");

    expect(area.style.minHeight).toBe("120px");
    expect(area.style.maxHeight).toBe("240px");
  });

  it("attaches an object ref on mount and clears it on unmount", () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { unmount } = render(<TextareaAutosize ref={ref} />);
    const area = screen.getByRole("textbox");

    expect(ref.current).toBe(area);

    unmount();

    expect(ref.current).toBeNull();
  });

  it("calls a stable function ref once on mount, skips re-renders, and clears on unmount", () => {
    const onRef = vi.fn();
    const { rerender, unmount } = render(
      <TextareaAutosize ref={onRef} minRows={2} placeholder="First" />,
    );
    const area = screen.getByRole("textbox");

    expect(onRef).toHaveBeenCalledTimes(1);
    expect(onRef).toHaveBeenCalledWith(area);

    rerender(<TextareaAutosize ref={onRef} minRows={4} placeholder="Second" />);

    expect(onRef).toHaveBeenCalledTimes(1);

    unmount();

    expect(onRef).toHaveBeenCalledTimes(2);
    expect(onRef).toHaveBeenLastCalledWith(null);
  });

  it("runs a function ref cleanup callback on unmount without re-invoking on re-render", () => {
    const onCleanup = vi.fn();
    const onRef = vi.fn(() => onCleanup);
    const { rerender, unmount } = render(
      <TextareaAutosize ref={onRef} minRows={2} />,
    );
    const area = screen.getByRole("textbox");

    expect(onRef).toHaveBeenCalledTimes(1);
    expect(onRef).toHaveBeenCalledWith(area);
    expect(onCleanup).not.toHaveBeenCalled();

    rerender(<TextareaAutosize ref={onRef} minRows={5} />);

    expect(onRef).toHaveBeenCalledTimes(1);
    expect(onCleanup).not.toHaveBeenCalled();

    unmount();

    expect(onCleanup).toHaveBeenCalledTimes(1);
  });
});
