import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "./CodeBlock";

const CODE = "alpha\nbravo\ncharlie";
const LINES = ["alpha", "bravo", "charlie"];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "clipboard");
});

/** jsdom has no clipboard, so the test puts one into the browser. */
const stubClipboard = (writeText: (text: string) => Promise<void>) => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
};

const accept = () => vi.fn((_text: string) => Promise.resolve());

const refuse = () =>
  vi.fn((_text: string) =>
    Promise.reject(new DOMException("denied", "NotAllowedError")),
  );

const button = (name: string) => screen.getByRole("button", { name });

/** Clicks and lets the answer of the clipboard arrive. */
const press = async (name: string) => {
  await act(async () => {
    fireEvent.click(button(name));
  });
};

const pass = (milliseconds: number) => {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
};

const statusTexts = () =>
  screen.queryAllByRole("status").map((status) => status.textContent);

/** The largest element that holds this line of the code and no other line. */
const lineOf = (text: string) => {
  let line: HTMLElement = screen.getByText(text, { exact: false });
  const others = LINES.filter((other) => other !== text);
  while (
    line.parentElement &&
    !others.some((other) => line.parentElement?.textContent?.includes(other))
  ) {
    line = line.parentElement;
  }
  return line;
};

const signsOfLines = () =>
  LINES.map((text) => (lineOf(text).textContent ?? "").replace(/[^+-]/g, ""));

describe("CodeBlock", () => {
  it("shows the title, the actions and each line of the code", () => {
    const { container } = render(
      <CodeBlock
        code={CODE}
        title="app.ts"
        actions={<button type="button">Run</button>}
      />,
    );

    expect(screen.getByText("app.ts")).toBeDefined();
    expect(button("Run")).toBeDefined();
    for (const line of LINES) expect(container.textContent).toContain(line);
  });

  it("writes exactly the code to the clipboard, without numbers and signs", async () => {
    const writeText = accept();
    stubClipboard(writeText);
    render(
      <CodeBlock code={CODE} lineNumbers addedLines={[1]} removedLines={[2]} />,
    );

    await press("Copy");

    expect(writeText.mock.calls).toEqual([[CODE]]);
  });

  it("says the copied label in the button and in a status", async () => {
    stubClipboard(accept());
    render(<CodeBlock code={CODE} />);
    expect(statusTexts().join("")).not.toContain("Copied");

    await press("Copy");

    expect(button("Copied")).toBeDefined();
    expect(screen.getByRole("status").textContent).toContain("Copied");
  });

  it("shows the copied label for 1.5 seconds", async () => {
    vi.useFakeTimers();
    stubClipboard(accept());
    render(<CodeBlock code={CODE} />);
    await press("Copy");

    pass(1499);
    expect(button("Copied")).toBeDefined();

    pass(1);
    expect(button("Copy")).toBeDefined();
    expect(statusTexts().join("")).not.toContain("Copied");
  });

  it("counts the 1.5 seconds again from a second copy", async () => {
    vi.useFakeTimers();
    stubClipboard(accept());
    render(<CodeBlock code={CODE} />);
    await press("Copy");
    pass(1000);

    await press("Copied");
    pass(1000);

    expect(button("Copied")).toBeDefined();
  });

  it.each([
    {
      browser: "a clipboard that refuses",
      prepare: () =>
        stubClipboard(() =>
          Promise.reject(new DOMException("denied", "NotAllowedError")),
        ),
    },
    { browser: "no clipboard at all", prepare: () => {} },
  ])(
    "says that the copy failed in the button and in a status with $browser",
    async ({ prepare }) => {
      prepare();
      render(<CodeBlock code={CODE} />);

      await press("Copy");

      expect(button("Copy failed")).toBeDefined();
      expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
      expect(screen.getByRole("status").textContent).toBe("Copy failed");
    },
  );

  it("shows that the copy failed for 1.5 seconds", async () => {
    vi.useFakeTimers();
    stubClipboard(refuse());
    render(<CodeBlock code={CODE} />);
    await press("Copy");

    pass(1499);
    expect(button("Copy failed")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Copy failed");

    pass(1);
    expect(button("Copy")).toBeDefined();
    expect(statusTexts().join("")).toBe("");
  });

  it("counts the 1.5 seconds again from a second failed copy", async () => {
    vi.useFakeTimers();
    stubClipboard(refuse());
    render(<CodeBlock code={CODE} />);
    await press("Copy");
    pass(1000);

    await press("Copy failed");
    pass(1000);

    expect(button("Copy failed")).toBeDefined();
  });

  it("says that a copy failed right after one that worked", async () => {
    vi.useFakeTimers();
    const writeText = accept()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"));
    stubClipboard(writeText);
    render(<CodeBlock code={CODE} />);
    await press("Copy");
    expect(button("Copied")).toBeDefined();
    pass(1000);

    await press("Copied");
    pass(1000);

    expect(button("Copy failed")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Copy failed");
  });

  it.each([
    {
      results: "two failed copies",
      clipboard: refuse,
      message: "Copy failed",
    },
    { results: "two copies that worked", clipboard: accept, message: "Copied" },
  ])(
    "puts the status text in a new element, so a screen reader says it again after $results",
    async ({ clipboard, message }) => {
      vi.useFakeTimers();
      stubClipboard(clipboard());
      render(<CodeBlock code={CODE} />);
      await press("Copy");
      const status = screen.getByRole("status");
      expect(status.textContent).toBe(message);
      const first = within(status).getByText(message);
      pass(1000);

      await press(message);

      expect(screen.getByRole("status")).toBe(status);
      expect(status.textContent).toBe(message);
      expect(within(status).getByText(message)).not.toBe(first);
    },
  );

  it("takes its own label for a failed copy", async () => {
    stubClipboard(refuse());
    const { container } = render(
      <CodeBlock code={CODE} copyFailedLabel="Not copied" />,
    );

    await press("Copy");

    expect(button("Not copied")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Not copied");
    expect(
      container.firstElementChild?.getAttribute("copyfailedlabel"),
    ).toBeNull();
  });

  it("says the copied label when a copy works after a failed one", async () => {
    const writeText = accept().mockRejectedValueOnce(
      new DOMException("denied", "NotAllowedError"),
    );
    stubClipboard(writeText);
    render(<CodeBlock code={CODE} />);
    await press("Copy");
    expect(button("Copy failed")).toBeDefined();

    await press("Copy failed");

    expect(button("Copied")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Copied");
  });

  it("takes its own labels", async () => {
    stubClipboard(accept());
    render(
      <CodeBlock code={CODE} copyLabel="Kopieren" copiedLabel="Kopiert" />,
    );

    await press("Kopieren");

    expect(button("Kopiert")).toBeDefined();
    expect(screen.getByRole("status").textContent).toContain("Kopiert");
  });

  it("has no copy button with hideCopy", () => {
    render(<CodeBlock code={CODE} hideCopy />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    { start: "1 by default", startLine: undefined, numbers: ["1", "2", "3"] },
    { start: "startLine", startLine: 9, numbers: ["9", "10", "11"] },
  ])(
    "counts the line numbers from $start and hides them from a screen reader",
    ({ startLine, numbers }) => {
      render(<CodeBlock code={CODE} lineNumbers startLine={startLine} />);

      for (const [index, number] of numbers.entries()) {
        const shown = screen.getByText(number);
        expect(shown.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(lineOf(LINES[index] ?? "").contains(shown)).toBe(true);
      }
    },
  );

  it("shows no line numbers without lineNumbers", () => {
    render(<CodeBlock code={CODE} startLine={9} />);

    for (const number of ["9", "10", "11"]) {
      expect(screen.queryByText(number)).toBeNull();
    }
  });

  it.each([
    {
      lines: "an added line",
      props: { addedLines: [2] },
      signs: ["", "+", ""],
    },
    {
      lines: "a removed line",
      props: { removedLines: [3] },
      signs: ["", "", "-"],
    },
    {
      lines: "lines counted from startLine",
      props: { startLine: 20, addedLines: [20], removedLines: [22] },
      signs: ["+", "", "-"],
    },
  ])("puts a sign before $lines", ({ props, signs }) => {
    render(<CodeBlock code={CODE} {...props} />);

    expect(signsOfLines()).toEqual(signs);
  });

  it.each([
    { sign: "+", props: { addedLines: [1] } },
    { sign: "-", props: { removedLines: [1] } },
  ])("lets a screen reader read the sign $sign", ({ sign, props }) => {
    render(<CodeBlock code={CODE} {...props} />);

    const shown = screen.getByText(sign);

    expect(shown.closest('[aria-hidden="true"]')).toBeNull();
  });

  it("gives renderLine each line with its index from 0", async () => {
    const writeText = accept();
    stubClipboard(writeText);
    render(
      <CodeBlock
        code={CODE}
        startLine={5}
        renderLine={(line: string, index: number) => (
          <b>{`${index}:${line}`}</b>
        )}
      />,
    );

    for (const text of ["0:alpha", "1:bravo", "2:charlie"]) {
      expect(screen.getByText(text)).toBeDefined();
    }
    await press("Copy");
    expect(writeText).toHaveBeenCalledWith(CODE);
  });

  it("lets the keyboard reach the code area, because it scrolls", async () => {
    render(<CodeBlock code={CODE} hideCopy />);

    await userEvent.setup().tab();

    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement?.textContent).toContain("charlie");
  });
});
