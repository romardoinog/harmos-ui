import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import TextField from "./TextField";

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

const BOX_SIZES = [
  { size: "small", pad: "px-2.5", oldPad: "px-3", height: "min-h-8" },
  { size: "medium", pad: "px-3.5", oldPad: "px-4", height: "min-h-10" },
  { size: "large", pad: "px-4.5", oldPad: "px-5", height: "min-h-12" },
] as const;

describe("TextField spacing", () => {
  it.each(["outlined", "filled"] as const)(
    "uses tight vertical spacing and label/helper insets for %s",
    (variant) => {
      render(<TextField label="Name" helperText="Help" variant={variant} />);
      const input = screen.getByRole("textbox");
      const box = input.parentElement;
      const root = box?.parentElement;
      const label = screen.getByText("Name");
      const helper = screen.getByText("Help");
      if (root == null) throw new Error("The field has no root");

      expect([...root.classList]).toContain("gap-0.5");
      expect([...root.classList]).not.toContain("gap-1.5");
      expect([...label.classList]).toContain("px-1.5");
      expect([...label.classList]).not.toContain("px-1");
      expect([...helper.classList]).toContain("px-1.5");
      expect([...helper.classList]).not.toContain("px-1");
    },
  );

  it.each(
    (["outlined", "filled"] as const).flatMap((variant) =>
      BOX_SIZES.map((entry) => ({ variant, ...entry })),
    ),
  )(
    "uses $pad and keeps $height on the $variant $size box",
    ({ variant, size, pad, oldPad, height }) => {
      render(<TextField label="Name" variant={variant} size={size} />);
      const box = screen.getByRole("textbox").parentElement;
      if (box == null) throw new Error("The input has no box");
      const tokens = [...box.classList];

      expect(tokens).toContain(pad);
      expect(tokens).not.toContain(oldPad);
      expect(tokens).toContain(height);
    },
  );

  it("keeps px-1.5 on helperText when error is true", () => {
    render(<TextField label="Name" helperText="Required" error />);
    const helper = screen.getByText("Required");

    expect([...helper.classList]).toContain("px-1.5");
    expect([...helper.classList]).not.toContain("px-1");
  });

  it("omits label and description elements when not provided", () => {
    const { container } = render(<TextField aria-label="Name" />);
    const input = screen.getByRole("textbox");

    expect(container.querySelector("label")).toBeNull();
    expect(container.querySelector("p")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBeNull();
  });

  it("uses px-0 on box, label, and helperText for standard variant", () => {
    render(<TextField label="Name" helperText="Help" variant="standard" />);
    const box = screen.getByRole("textbox").parentElement;
    const label = screen.getByText("Name");
    const helper = screen.getByText("Help");
    if (box == null) throw new Error("The input has no box");

    expect([...box.classList]).toContain("px-0");
    expect([...label.classList]).toContain("px-0");
    expect([...label.classList]).not.toContain("px-1");
    expect([...label.classList]).not.toContain("px-1.5");
    expect([...helper.classList]).toContain("px-0");
    expect([...helper.classList]).not.toContain("px-1");
    expect([...helper.classList]).not.toContain("px-1.5");
  });
});

describe("TextField press", () => {
  it.each(KINDS)(
    "focuses the input on a press on the box when $kind",
    async ({ multiline }) => {
      render(<TextField label="Name" multiline={multiline} />);
      const input = screen.getByRole("textbox");
      const box = input.parentElement;
      if (box == null) throw new Error("The input has no box");

      await userEvent.setup().click(box);

      expect(document.activeElement).toBe(input);
    },
  );

  it("does not blur the focused input on a press on the box", async () => {
    const onBlur = vi.fn();
    const user = userEvent.setup();
    render(<TextField label="Name" onBlur={onBlur} />);
    const input = screen.getByRole("textbox");
    const box = input.parentElement;
    if (box == null) throw new Error("The input has no box");
    await user.click(input);
    expect(document.activeElement).toBe(input);

    await user.click(box);

    expect(onBlur).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
  });

  it("leaves the focus and the click on an adornment button", async () => {
    const onClick = vi.fn();
    render(
      <TextField
        label="Password"
        endAdornment={
          <button type="button" onClick={onClick}>
            Show
          </button>
        }
      />,
    );
    const button = screen.getByRole("button", { name: "Show" });

    await userEvent.setup().click(button);

    expect(document.activeElement).toBe(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("passes the ref of the app to the input", () => {
    const ref = createRef<HTMLInputElement>();

    render(<TextField label="Name" ref={ref} />);

    expect(ref.current).toBe(screen.getByRole("textbox"));
  });
});
