import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Chip, { type ChipProps } from "./Chip";

afterEach(cleanup);

function classList(element: Element | null) {
  if (!(element instanceof HTMLElement)) {
    throw new Error("Expected an HTMLElement");
  }
  return [...element.classList];
}

function renderChip(props: Omit<ChipProps, "label">) {
  const { container } = render(<Chip label="Paid" {...props} />);
  const root = container.firstElementChild;
  const label = root?.firstElementChild ?? null;
  const remove = screen.queryByRole("button", { name: "Remove" });
  return {
    root: classList(root),
    label: classList(label),
    remove: remove === null ? null : classList(remove),
  };
}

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

  it.each([
    { size: "xs", rootHeight: "h-5", labelPadding: "px-1.5" },
    { size: "sm", rootHeight: "h-6", labelPadding: "px-2" },
    { size: "md", rootHeight: "h-8", labelPadding: "px-3" },
    { size: undefined, rootHeight: "h-8", labelPadding: "px-3" },
    { size: "lg", rootHeight: "h-10", labelPadding: "px-4" },
  ] as const)(
    "uses $rootHeight and $labelPadding for size $size",
    ({ size, rootHeight, labelPadding }) => {
      const classes = renderChip({ size });

      expect(classes.root).toContain(rootHeight);
      expect(classes.label).toContain(labelPadding);
    },
  );

  it.each([
    {
      size: "xs",
      deleteSize: "size-4",
      deleteMargin: "me-1",
      labelEndPadding: "pe-0.5",
    },
    {
      size: "sm",
      deleteSize: "size-5",
      deleteMargin: "me-1.25",
      labelEndPadding: "pe-0.75",
    },
    {
      size: "md",
      deleteSize: "size-5",
      deleteMargin: "me-2.5",
      labelEndPadding: "pe-1",
    },
    {
      size: "lg",
      deleteSize: "size-6",
      deleteMargin: "me-3.25",
      labelEndPadding: "pe-1.25",
    },
  ] as const)(
    "styles the delete button and label end padding for size $size",
    ({ size, deleteSize, deleteMargin, labelEndPadding }) => {
      const classes = renderChip({ size, onDelete: vi.fn() });

      expect(classes.remove).toContain(deleteSize);
      expect(classes.remove).toContain(deleteMargin);
      expect(classes.label).toContain(labelEndPadding);
    },
  );

  it.each([
    { longSize: "small", shortSize: "sm" },
    { longSize: "medium", shortSize: "md" },
    { longSize: "large", shortSize: "lg" },
  ] as const)(
    "gives the same classes for size $longSize and size $shortSize",
    ({ longSize, shortSize }) => {
      const shortClasses = renderChip({ size: shortSize, onDelete: vi.fn() });
      cleanup();
      const longClasses = renderChip({ size: longSize, onDelete: vi.fn() });

      expect(longClasses).toEqual(shortClasses);
    },
  );

  it("keeps a coarse-pointer min height on a clickable xs chip", () => {
    const classes = renderChip({ size: "xs", onClick: vi.fn() });

    expect(classes.root).toContain("pointer-coarse:min-h-11");
  });

  it("uses the taller coarse-pointer hit area on the xs delete button", () => {
    const xsClasses = renderChip({ size: "xs", onDelete: vi.fn() });
    cleanup();
    const smClasses = renderChip({ size: "sm", onDelete: vi.fn() });

    expect(xsClasses.remove).toContain("pointer-coarse:after:-inset-y-3.5");
    expect(xsClasses.remove).not.toContain("pointer-coarse:after:-inset-y-3");
    expect(smClasses.remove).toContain("pointer-coarse:after:-inset-y-3");
    expect(xsClasses.remove).toContain("pointer-coarse:after:-inset-x-2.5");
    expect(xsClasses.remove).not.toContain("pointer-coarse:after:-inset-x-2");
    expect(smClasses.remove).toContain("pointer-coarse:after:-inset-x-2");
    expect(smClasses.remove).not.toContain("pointer-coarse:after:-inset-x-2.5");
  });

  it("dims a disabled lg chip", () => {
    const { container } = render(<Chip label="Paid" size="lg" disabled />);
    const root = classList(container.firstElementChild);

    expect(root).toContain("opacity-50");
  });

  it("accepts lg and large size props", () => {
    const lg = <Chip label="Paid" size="lg" />;
    const large = <Chip label="Paid" size="large" />;

    render(lg);
    cleanup();
    render(large);
  });
});
