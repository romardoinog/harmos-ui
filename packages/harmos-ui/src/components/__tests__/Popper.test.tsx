import { useState } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Dialog, { DialogTitle } from "../Dialog";
import Popper from "../Popper";

afterEach(cleanup);

/** A dialog with an own list of suggestions that the app keeps open. */
function DialogWithPopper({ onClose }: { onClose: () => void }) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  return (
    <Dialog defaultOpen disableBackdropClose onClose={onClose}>
      <DialogTitle>Invite</DialogTitle>
      <input ref={setAnchor} aria-label="Name" />
      <Popper open anchorEl={anchor}>
        <button type="button">Ada Lovelace</button>
      </Popper>
    </Dialog>
  );
}

/** Opens both and waits until the dialog has taken the focus. */
const openBoth = async () => {
  const onClose = vi.fn();
  render(<DialogWithPopper onClose={onClose} />);
  const dialog = await screen.findByRole("dialog", { name: "Invite" });
  await waitFor(() =>
    expect(dialog.contains(document.activeElement)).toBe(true),
  );
  // The content of a popper can stand outside the dialog, which hides it from the roles.
  const suggestion = await screen.findByText("Ada Lovelace");
  return { onClose, suggestion };
};

const expectClosed = async (onClose: () => void) => {
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(onClose).toHaveBeenCalledTimes(1);
};

describe("Popper inside a Dialog", () => {
  it("lets one Escape close the dialog while its content has the focus", async () => {
    const { onClose, suggestion } = await openBoth();
    act(() => suggestion.focus());
    expect(document.activeElement).toBe(suggestion);

    await userEvent.setup().keyboard("{Escape}");

    await expectClosed(onClose);
  });
});
