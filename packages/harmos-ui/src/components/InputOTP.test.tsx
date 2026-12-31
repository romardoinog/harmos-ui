import { createRef } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import DirectionProvider from "./DirectionProvider";
import InputOTP from "./InputOTP";

afterEach(cleanup);

const boxes = () => screen.getAllByRole<HTMLInputElement>("textbox");
const code = () => boxes().map((box) => box.value);

async function enter(text: string) {
  const user = userEvent.setup();
  const [first] = boxes();
  if (first == null) throw new Error("No box");
  await user.click(first);
  // user-event rejects an empty string.
  if (text !== "") await user.keyboard(text);
  return user;
}

describe("InputOTP", () => {
  it("shows six empty boxes with the name Code", () => {
    render(<InputOTP />);

    expect(code()).toEqual(["", "", "", "", "", ""]);
    expect(screen.getByLabelText("Code")).toBeDefined();
  });

  it.each([1, 2, 3, 4, 5, 6])("names box %i of 6", (place) => {
    render(<InputOTP />);

    expect(screen.getByRole("textbox", { name: `Digit ${place} of 6` })).toBe(
      boxes()[place - 1],
    );
  });

  it("takes the names of the app, counted from 1", () => {
    render(
      <InputOTP
        length={4}
        aria-label="PIN"
        boxLabel={(index: number, length: number) => `Box ${index}/${length}`}
      />,
    );

    expect(screen.getByLabelText("PIN")).toBeDefined();
    for (const place of [1, 2, 3, 4]) {
      expect(
        screen.getByRole("textbox", { name: `Box ${place}/4` }),
      ).toBeDefined();
    }
  });

  it("shows the label and the help text", () => {
    render(<InputOTP label="SMS code" helperText="Look at your phone." />);

    expect(screen.getByText("SMS code")).toBeDefined();
    expect(screen.getByText("Look at your phone.")).toBeDefined();
  });

  it("keeps gap-1.5 on root and uses px-1.5 on label and helperText", () => {
    render(<InputOTP label="SMS code" helperText="Look at your phone." />);
    const label = screen.getByText("SMS code");
    const helper = screen.getByText("Look at your phone.");
    const root = label.parentElement;
    if (root == null) throw new Error("The label has no root");

    expect([...root.classList]).toContain("gap-1.5");
    expect([...root.classList]).not.toContain("gap-0.5");
    expect([...label.classList]).toContain("px-1.5");
    expect([...label.classList]).not.toContain("px-1");
    expect([...helper.classList]).toContain("px-1.5");
    expect([...helper.classList]).not.toContain("px-1");
  });

  it("fills the boxes one after the other and completes once", async () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    render(<InputOTP onChange={onChange} onComplete={onComplete} />);

    const user = await enter("12345");

    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), "12345");
    expect(onComplete).not.toHaveBeenCalled();

    await user.keyboard("6");

    expect(code()).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), "123456");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith("123456");
  });

  it("completes at the last box of a shorter code", async () => {
    const onComplete = vi.fn();
    render(<InputOTP length={4} onComplete={onComplete} />);

    await enter("9087");

    expect(boxes()).toHaveLength(4);
    expect(onComplete).toHaveBeenCalledWith("9087");
  });

  it("takes a pasted code", async () => {
    const onChange = vi.fn();
    const onComplete = vi.fn();
    render(<InputOTP onChange={onChange} onComplete={onComplete} />);
    const user = await enter("");

    await user.paste("654321");

    expect(code()).toEqual(["6", "5", "4", "3", "2", "1"]);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), "654321");
    expect(onComplete).toHaveBeenCalledWith("654321");
  });

  it("deletes the last character with Backspace", async () => {
    const onChange = vi.fn();
    render(<InputOTP onChange={onChange} />);
    const user = await enter("123");

    await user.keyboard("{Backspace}");

    expect(code()).toEqual(["1", "2", "", "", "", ""]);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), "12");
  });

  it.each([
    { characters: undefined, typed: "a1b2", result: "12" },
    { characters: "numeric", typed: "a1b2", result: "12" },
    { characters: "alphanumeric", typed: "a1-b2", result: "a1b2" },
  ] as const)(
    "turns $typed into $result with $characters characters",
    async ({ characters, typed, result }) => {
      render(<InputOTP characters={characters} />);

      await enter(typed);

      expect(code().join("")).toBe(result);
    },
  );

  it("starts from defaultValue and can be edited", async () => {
    const onChange = vi.fn();
    render(<InputOTP defaultValue="12" onChange={onChange} />);
    expect(code()).toEqual(["1", "2", "", "", "", ""]);
    const user = userEvent.setup();
    const third = boxes()[2];
    if (third == null) throw new Error("No third box");

    await user.click(third);
    await user.keyboard("3");

    expect(code()).toEqual(["1", "2", "3", "", "", ""]);
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), "123");
  });

  it("shows the value of the app until the app changes it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<InputOTP value="" onChange={onChange} />);

    await enter("7");

    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), "7");
    expect(code().join("")).toBe("");

    rerender(<InputOTP value="4821" onChange={onChange} />);

    expect(code()).toEqual(["4", "8", "2", "1", "", ""]);
  });

  it.each([
    { groupSize: undefined, lines: 0 },
    { groupSize: 2, lines: 2 },
    { groupSize: 3, lines: 1 },
    { groupSize: 4, lines: 1 },
    { groupSize: 6, lines: 0 },
  ])(
    "draws $lines lines between the groups of $groupSize",
    ({ groupSize, lines }) => {
      render(<InputOTP groupSize={groupSize} />);

      expect(screen.queryAllByRole("separator", { hidden: true })).toHaveLength(
        lines,
      );
      expect(boxes()).toHaveLength(6);
    },
  );

  it("types across the groups", async () => {
    const onComplete = vi.fn();
    render(<InputOTP groupSize={3} onComplete={onComplete} />);

    await enter("123456");

    expect(onComplete).toHaveBeenCalledWith("123456");
  });

  it("hides the characters with mask", async () => {
    const user = userEvent.setup();
    render(<InputOTP mask />);
    const masked = () =>
      Array.from(
        document.querySelectorAll<HTMLInputElement>('input[type="password"]'),
      );
    const [first] = masked();
    if (first == null) throw new Error("No masked box");

    await user.click(first);
    await user.keyboard("12");

    expect(masked()).toHaveLength(6);
    expect(
      masked()
        .map((box) => box.value)
        .join(""),
    ).toBe("12");
  });

  it("sends the code under its name", async () => {
    render(
      <form aria-label="Verify">
        <InputOTP name="otp" />
      </form>,
    );

    await enter("123456");

    const form = screen.getByRole<HTMLFormElement>("form");
    expect(new FormData(form).get("otp")).toBe("123456");
  });

  it("focuses the first box with autoFocus", () => {
    render(<InputOTP autoFocus />);

    expect(document.activeElement).toBe(boxes()[0]);
  });

  it("takes no input when disabled", async () => {
    const onChange = vi.fn();
    render(<InputOTP disabled onChange={onChange} />);
    for (const box of boxes()) expect(box.disabled).toBe(true);

    await userEvent.setup({ pointerEventsCheck: 0 }).keyboard("1");

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("InputOTP field props", () => {
  it("gives its id to the first box", () => {
    render(<InputOTP id="code" />);

    expect(boxes()[0]?.id).toBe("code");
  });

  it("gives its ref to the first box", () => {
    const ref = createRef<HTMLInputElement>();
    render(<InputOTP ref={ref} />);

    expect(ref.current).toBe(boxes()[0]);
  });

  it("runs onBlur only when the focus leaves the group of boxes", async () => {
    const onBlur = vi.fn();
    render(
      <>
        <InputOTP onBlur={onBlur} />
        <button type="button">Next</button>
      </>,
    );

    const user = await enter("12");

    expect(code()).toEqual(["1", "2", "", "", "", ""]);
    expect(document.activeElement).toBe(boxes()[2]);
    expect(onBlur).not.toHaveBeenCalled();

    await user.tab();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Next" }),
    );
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      way: "a typed",
      fill: (user: ReturnType<typeof userEvent.setup>) =>
        user.keyboard("654321"),
    },
    {
      way: "a pasted",
      fill: (user: ReturnType<typeof userEvent.setup>) => user.paste("654321"),
    },
  ])(
    "keeps onBlur quiet, its ref and the form reset after $way full code",
    async ({ fill }) => {
      const onBlur = vi.fn();
      const ref = createRef<HTMLInputElement>();
      render(
        <form aria-label="Verify">
          <InputOTP defaultValue="12" ref={ref} onBlur={onBlur} />
        </form>,
      );
      const user = await enter("");

      await fill(user);
      expect(code()).toEqual(["6", "5", "4", "3", "2", "1"]);
      await user.keyboard("{ArrowLeft}");
      const [first] = boxes();
      if (first == null) throw new Error("No box");
      await user.click(first);

      expect(document.activeElement).toBe(first);
      expect(onBlur).not.toHaveBeenCalled();
      expect(ref.current).toBe(boxes()[0]);

      act(() => screen.getByRole<HTMLFormElement>("form").reset());

      await waitFor(() => expect(code()).toEqual(["1", "2", "", "", "", ""]));
      expect(ref.current).toBe(boxes()[0]);
      expect(onBlur).not.toHaveBeenCalled();

      await user.click(document.body);

      expect(onBlur).toHaveBeenCalledTimes(1);
    },
  );

  it("describes the group by the help text and by aria-describedby", () => {
    render(
      <>
        <InputOTP helperText="Help" aria-describedby="extra" />
        <p id="extra">More</p>
      </>,
    );
    const described = (description: RegExp) =>
      screen.queryByRole("group", { name: "Code", description });

    expect(described(/Help/)).not.toBeNull();
    expect(described(/More/)).not.toBeNull();
  });
});

describe("InputOTP on a right-to-left page", () => {
  const renderRtl = () =>
    render(
      <div dir="rtl">
        <DirectionProvider direction="rtl">
          <InputOTP defaultValue="12" />
        </DirectionProvider>
      </div>,
    );

  it("lays its boxes out from left to right", () => {
    renderRtl();

    const group = screen.getByRole("group", { name: "Code" });

    expect(group.getAttribute("dir")).toBe("ltr");
  });

  it("moves to the next box with ArrowRight and back with ArrowLeft", async () => {
    const user = userEvent.setup();
    renderRtl();
    const [first, second] = boxes();
    if (first == null || second == null) throw new Error("No boxes");
    await user.click(first);

    await user.keyboard("{ArrowRight}");

    expect(document.activeElement).toBe(second);

    await user.keyboard("{ArrowLeft}");

    expect(document.activeElement).toBe(first);
  });
});
