import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Backdrop from "./Backdrop";

afterEach(cleanup);

describe("Backdrop", () => {
  it("shows its children while it is open and removes them after", async () => {
    const { rerender } = render(
      <Backdrop open={false}>Loading rooms</Backdrop>,
    );
    expect(screen.queryByText("Loading rooms")).toBeNull();

    rerender(<Backdrop open>Loading rooms</Backdrop>);
    expect(await screen.findByText("Loading rooms")).toBeDefined();

    rerender(<Backdrop open={false}>Loading rooms</Backdrop>);
    await waitFor(() => expect(screen.queryByText("Loading rooms")).toBeNull());
  });

  it("reports a press on it and leaves the closing to the app", async () => {
    const onClick = vi.fn();
    render(
      <Backdrop open onClick={onClick}>
        Loading rooms
      </Backdrop>,
    );

    await userEvent.setup().click(screen.getByText("Loading rooms"));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Loading rooms")).toBeDefined();
  });
});
