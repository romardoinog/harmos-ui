// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import CodeBlock from "./CodeBlock";

const REFUSED =
  "The browser did not copy the code. Select the code and copy it yourself.";

/** 30 lines, so a short block cuts it. */
const CODE = Array.from({ length: 30 }, (_, index) => `row-${index + 1}.`).join(
  "\n",
);

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.restoreAllMocks();
});

/** Replaces the clipboard of the browser with one that only has `writeText`. */
const stubClipboard = (writeText: (text: string) => Promise<void>) => {
  const spy = vi.fn(writeText);
  vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
    writeText: spy,
  } as unknown as Clipboard);
  return spy;
};

/** Plain text keeps each line in one piece. */
const renderShortBlock = () => {
  render(
    <SnackbarProvider>
      <CodeBlock code={CODE} language="text" isShort />
    </SnackbarProvider>,
  );
};

const pressCopy = async (name = "Copy the code") => {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
};

const getShownText = () => document.querySelector("pre")?.textContent ?? "";

describe("the copy button of a block of code", () => {
  it("writes the whole code to the clipboard while the block shows 16 lines", async () => {
    const writeText = stubClipboard(async () => {});
    renderShortBlock();

    expect(getShownText()).toContain("row-16.");
    expect(getShownText()).not.toContain("row-17.");

    await pressCopy();

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(CODE);
  });

  it("is named Copied for 1500 ms after a press", async () => {
    stubClipboard(async () => {});
    renderShortBlock();
    vi.useFakeTimers();

    await pressCopy();

    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });

    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(screen.getByRole("button", { name: "Copy the code" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("stays named Copied for 1500 ms after the last press", async () => {
    stubClipboard(async () => {});
    renderShortBlock();
    vi.useFakeTimers();

    await pressCopy();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    await pressCopy("Copied");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });

    expect(screen.getByRole("button", { name: "Copied" })).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    expect(screen.getByRole("button", { name: "Copy the code" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("shows a message and keeps its name if the browser refuses", async () => {
    stubClipboard(async () => {
      throw new Error("The browser refuses");
    });
    renderShortBlock();

    await pressCopy();

    expect((await screen.findAllByText(REFUSED)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
    expect(
      document.querySelector('button[aria-label="Copy the code"]'),
    ).not.toBeNull();
  });
});

describe("a short block of code", () => {
  it("shows the rest after a press on Show all, and drops the button", () => {
    renderShortBlock();

    expect(getShownText()).not.toContain("row-30.");

    fireEvent.click(screen.getByRole("button", { name: "Show all 30 lines" }));

    expect(getShownText()).toContain("row-30.");
    expect(
      screen.queryByRole("button", { name: "Show all 30 lines" }),
    ).toBeNull();
  });
});
