import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import TextField from "../TextField";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const KINDS = [
  { kind: "single-line", multiline: false },
  { kind: "multiline", multiline: true },
] as const;

const SIZES = [
  { size: "small", padding: "4px", frame: 8 },
  { size: "medium", padding: "8px", frame: 16 },
  { size: "large", padding: "10px", frame: 20 },
] as const;

function stubTextareaPadding(padding: string) {
  const originalGetComputedStyle = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    const computed = originalGetComputedStyle(el, pseudo);
    if (el.tagName !== "TEXTAREA") return computed;
    return new Proxy(computed, {
      get(target, prop) {
        if (prop === "boxSizing") return "border-box";
        if (prop === "paddingTop") return padding;
        if (prop === "paddingBottom") return padding;
        if (prop === "borderTopWidth") return "0px";
        if (prop === "borderBottomWidth") return "0px";
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  });
}

describe("TextField", () => {
  it.each(KINDS)(
    "takes the id of the app and keeps its label when $kind",
    async ({ multiline }) => {
      render(<TextField id="email" label="Email" multiline={multiline} />);
      const input = screen.getByRole("textbox");

      expect(input.id).toBe("email");
      expect(screen.getByRole("textbox", { name: "Email" })).toBe(input);

      await userEvent.setup().click(screen.getByText("Email"));

      expect(document.activeElement).toBe(input);
    },
  );

  it.each(KINDS)(
    "is described by the help text and the aria-describedby element when $kind",
    ({ multiline }) => {
      render(
        <>
          <p id="hint">Work address</p>
          <TextField
            label="Email"
            helperText="We never share it."
            aria-describedby="hint"
            multiline={multiline}
          />
        </>,
      );
      const input = screen.getByRole("textbox");

      expect(
        screen.getByRole("textbox", { description: /We never share it\./ }),
      ).toBe(input);
      expect(screen.getByRole("textbox", { description: /Work address/ })).toBe(
        input,
      );
    },
  );

  it("puts the id and aria-describedby of the app on the textarea", () => {
    render(
      <>
        <p id="hint">Work address</p>
        <TextField id="notes" aria-describedby="hint" multiline />
      </>,
    );
    const area = screen.getByRole("textbox");

    expect(area.tagName).toBe("TEXTAREA");
    expect(area.id).toBe("notes");
    expect(area.getAttribute("aria-describedby")?.split(" ")).toContain("hint");
  });

  it.each(SIZES)(
    "applies computed vertical padding to multiline row limits for $size",
    ({ size, padding, frame }) => {
      stubTextareaPadding(padding);
      render(<TextField multiline size={size} minRows={2} maxRows={4} />);
      const area = screen.getByRole("textbox");

      expect(area.tagName).toBe("TEXTAREA");
      expect(area.getAttribute("rows")).toBe("2");
      expect(area.style.minHeight).toBe(`calc(2lh + ${frame}px)`);
      expect(area.style.maxHeight).toBe(`calc(4lh + ${frame}px)`);
    },
  );

  it.each(["small", "medium", "large"] as const)(
    "forwards inline style and row limits to the multiline textarea for %s",
    (size) => {
      render(
        <TextField
          multiline
          size={size}
          minRows={2}
          maxRows={4}
          style={{
            boxSizing: "border-box",
            paddingTop: "12px",
            paddingBottom: "12px",
          }}
        />,
      );
      const area = screen.getByRole("textbox");

      expect(area.tagName).toBe("TEXTAREA");
      expect(area.getAttribute("rows")).toBe("2");
      expect(area.style.minHeight).toBe("calc(2lh + 24px)");
      expect(area.style.maxHeight).toBe("calc(4lh + 24px)");
    },
  );

  it("uses default multiline row limits when minRows, maxRows, and style are omitted", () => {
    render(<TextField multiline />);
    const area = screen.getByRole("textbox");

    expect(area.tagName).toBe("TEXTAREA");
    expect(area.getAttribute("rows")).toBe("3");
    expect(area.style.minHeight).toBe("3lh");
    expect(area.style.maxHeight).toBe("");
  });
});
