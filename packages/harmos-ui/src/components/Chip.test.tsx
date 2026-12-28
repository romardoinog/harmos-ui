import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Chip from "./Chip";

afterEach(cleanup);

describe("Chip", () => {
  it("is plain text without onClick and onDelete", () => {
    const { container } = render(<Chip icon={<i>#</i>} label="Paid" />);

    expect(container.textContent).toBe("#Paid");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("is a button with its icon and its label with onClick", async () => {
    const onClick = vi.fn();
    render(<Chip icon={<i>#</i>} label="Paid" onClick={onClick} />);

    const button = screen.getByRole("button");
    await userEvent.setup().click(button);

    expect(button.textContent).toBe("#Paid");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    { deleteLabel: undefined, name: "Remove" },
    { deleteLabel: "Remove Paid", name: "Remove Paid" },
  ])(
    "calls only onDelete on a press of the button $name",
    async ({ deleteLabel, name }) => {
      const onClick = vi.fn();
      const onDelete = vi.fn();
      render(
        <Chip
          label="Paid"
          onClick={onClick}
          onDelete={onDelete}
          deleteLabel={deleteLabel}
        />,
      );

      await userEvent.setup().click(screen.getByRole("button", { name }));

      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
    },
  );

  it("has only the delete button without onClick", () => {
    render(<Chip label="Paid" onDelete={vi.fn()} />);

    expect(screen.getAllByRole("button")).toEqual([
      screen.getByRole("button", { name: "Remove" }),
    ]);
  });

  it("does nothing on a press of its buttons while disabled", async () => {
    const onClick = vi.fn();
    const onDelete = vi.fn();
    render(
      <Chip label="Paid" disabled onClick={onClick} onDelete={onDelete} />,
    );
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    await user.click(screen.getByRole("button", { name: "Paid" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(onClick).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });
});
