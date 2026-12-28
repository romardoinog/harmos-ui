import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import SnackbarProvider, {
  type SnackbarOptions,
  useSnackbar,
} from "./Snackbar";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Shows a message on each press and reports each of its renders. */
function SaveButton({ onRender }: { onRender?: () => void }) {
  const { enqueueSnackbar } = useSnackbar();
  onRender?.();
  return (
    <button
      type="button"
      // 0 keeps the message, so no timer runs on after the test.
      onClick={() => enqueueSnackbar({ message: "Saved", autoHideDuration: 0 })}
    >
      Save
    </button>
  );
}

describe("useSnackbar", () => {
  it("does not render its component again for a message", async () => {
    const user = userEvent.setup();
    const onRender = vi.fn();
    render(
      <SnackbarProvider>
        <SaveButton onRender={onRender} />
      </SnackbarProvider>,
    );
    const save = screen.getByRole("button", { name: "Save" });
    const renders = onRender.mock.calls.length;

    await user.click(save);
    await screen.findByRole("dialog");
    expect(onRender).toHaveBeenCalledTimes(renders);
    await user.click(save);

    expect(await screen.findAllByRole("dialog")).toHaveLength(2);
    expect(onRender).toHaveBeenCalledTimes(renders);
  });

  it("throws outside a provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(() => useSnackbar())).toThrow(
      "useSnackbar must be used inside a SnackbarProvider.",
    );
  });
});

describe("SnackbarProvider", () => {
  it("names the toast with its message", async () => {
    render(
      <SnackbarProvider>
        <SaveButton />
      </SnackbarProvider>,
    );

    await userEvent.setup().click(screen.getByRole("button", { name: "Save" }));

    const toast = await screen.findByRole("dialog", { name: "Saved" });
    expect(within(toast).getByText("Saved")).toBeDefined();
  });
});

/** Renders a provider and returns a function that shows messages, and `closeSnackbar`. */
const renderSnackbars = (closeLabel?: string) => {
  const { result } = renderHook(() => useSnackbar(), {
    wrapper: ({ children }) => (
      <SnackbarProvider closeLabel={closeLabel}>{children}</SnackbarProvider>
    ),
  });
  const { enqueueSnackbar, closeSnackbar } = result.current;
  /** Shows one message that stays, and returns its id. */
  const show = (options: SnackbarOptions) => {
    let id = "";
    act(() => {
      id = enqueueSnackbar({ autoHideDuration: 0, ...options });
    });
    return id;
  };
  return { show, enqueueSnackbar, closeSnackbar };
};

const getToast = (name: string) => screen.getByRole("dialog", { name });

const expectNoMessage = (name: string) =>
  waitFor(() => expect(screen.queryByRole("dialog", { name })).toBeNull());

describe("SnackbarProvider action", () => {
  it("runs onClick once and closes only its own message", async () => {
    const onClick = vi.fn();
    const { show } = renderSnackbars();
    show({ message: "Saved" });
    show({ message: "Deleted", action: { label: "Undo", onClick } });

    await userEvent
      .setup()
      .click(within(getToast("Deleted")).getByRole("button", { name: "Undo" }));

    await expectNoMessage("Deleted");
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(getToast("Saved")).toBeDefined();
  });

  it("does not run onClick when the person closes the message", async () => {
    const onClick = vi.fn();
    const { show } = renderSnackbars("Dismiss");
    show({ message: "Saved" });
    show({ message: "Deleted", action: { label: "Undo", onClick } });

    await userEvent
      .setup()
      .click(
        within(getToast("Deleted")).getByRole("button", { name: "Dismiss" }),
      );

    await expectNoMessage("Deleted");
    expect(onClick).not.toHaveBeenCalled();
    expect(getToast("Saved")).toBeDefined();
  });

  it("leaves only the close button in a message without an action", () => {
    const { show } = renderSnackbars();
    show({ message: "Saved" });

    const buttons = within(getToast("Saved")).getAllByRole("button");

    expect(buttons).toEqual([screen.getByRole("button", { name: "Close" })]);
  });
});

describe("SnackbarProvider severity", () => {
  it("interrupts a screen reader for an error", () => {
    const { show } = renderSnackbars();
    show({ message: "Not saved", severity: "error" });

    expect(screen.getByRole("alert").textContent).toBe("Not saved");
    // The alert above speaks for the message, so the message itself is hidden until it has focus.
    const toast = screen.getByRole("alertdialog", { hidden: true });
    expect(within(toast).getByText("Not saved")).toBeDefined();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([undefined, "success", "info", "warning"] as const)(
    "does not interrupt a screen reader for the severity %s",
    (severity) => {
      const { show } = renderSnackbars();
      show({ message: "Saved", severity });

      expect(getToast("Saved")).toBeDefined();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByRole("alertdialog", { hidden: true })).toBeNull();
    },
  );
});

describe("closeSnackbar", () => {
  it("closes only the message with the id", async () => {
    const { show, closeSnackbar } = renderSnackbars();
    const id = show({ message: "Saved" });
    show({ message: "Sent" });

    act(() => closeSnackbar(id));

    await expectNoMessage("Saved");
    expect(getToast("Sent")).toBeDefined();
  });

  it("closes every message without an id", async () => {
    const { show, closeSnackbar } = renderSnackbars();
    show({ message: "Saved" });
    show({ message: "Sent" });

    act(() => closeSnackbar());

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("SnackbarProvider autoHideDuration", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const pass = (milliseconds: number) =>
    act(() => vi.advanceTimersByTimeAsync(milliseconds));

  it.each([
    { title: "after 5 seconds by default", options: {}, duration: 5000 },
    {
      title: "after the time of the app",
      options: { autoHideDuration: 2000 },
      duration: 2000,
    },
  ])("removes the message $title", async ({ options, duration }) => {
    vi.useFakeTimers();
    const { enqueueSnackbar } = renderSnackbars();
    act(() => {
      enqueueSnackbar({ message: "Saved", ...options });
    });

    await pass(duration - 1);
    expect(getToast("Saved")).toBeDefined();

    // The rest of the time covers the frames in which the message leaves.
    await pass(100);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the message with the time 0", async () => {
    vi.useFakeTimers();
    const { show } = renderSnackbars();
    show({ message: "Saved", autoHideDuration: 0 });

    await pass(60_000);

    expect(getToast("Saved")).toBeDefined();
  });
});
