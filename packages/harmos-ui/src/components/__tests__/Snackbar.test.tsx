import {
  cleanup,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import SnackbarProvider, { useSnackbar } from "../Snackbar";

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
