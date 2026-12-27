import { type ComponentProps, useEffect, useState } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Button from "../Button";
import IconButton from "../IconButton";
import Tooltip from "../Tooltip";

afterEach(cleanup);

/**
 * A child with its own state that reports each mount. The name of `reportMount` must not start with
 * `on`: the tooltip wraps such a prop, so the effect would run again on each render.
 */
function Counter({
  reportMount,
  onClick,
  ...props
}: ComponentProps<"button"> & { reportMount: () => void }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    reportMount();
  }, [reportMount]);
  return (
    <button
      {...props}
      type="button"
      onClick={(event) => {
        onClick?.(event);
        setCount((current) => current + 1);
      }}
    >
      Count {count}
    </button>
  );
}

/** A child that names itself inside and then spreads its props. */
function DeleteButton(props: ComponentProps<"button">) {
  return <button type="button" aria-label="Delete room" {...props} />;
}

/** A child that describes itself inside and then spreads its props. */
function HintedButton(props: ComponentProps<"button">) {
  return (
    <button type="button" aria-describedby="hint" {...props}>
      Save
    </button>
  );
}

describe("Tooltip", () => {
  it("names a child without text and aria-label while it is closed", () => {
    render(
      <Tooltip title="Delete">
        <IconButton>
          <svg />
        </IconButton>
      </Tooltip>,
    );

    expect(screen.getByRole("button", { name: "Delete" })).toBeDefined();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("names a child whose only content is a hidden icon", () => {
    render(
      <Tooltip title="Delete">
        <IconButton>
          <svg aria-hidden="true" />
        </IconButton>
      </Tooltip>,
    );

    expect(screen.getByRole("button", { name: "Delete" })).toBeDefined();
  });

  it("keeps the aria-label of the child as its name", () => {
    render(
      <Tooltip title="Saves the draft">
        <IconButton aria-label="Delete">
          <svg />
        </IconButton>
      </Tooltip>,
    );

    expect(screen.getByRole("button", { name: "Delete" })).toBeDefined();
  });

  it.each([
    { kind: "an empty title", title: "" },
    { kind: "a title that is an element", title: <b>Removes the room</b> },
  ])("keeps the name that the child sets inside, with $kind", ({ title }) => {
    render(
      <Tooltip title={title}>
        <DeleteButton />
      </Tooltip>,
    );

    expect(screen.getByRole("button", { name: "Delete room" })).toBeDefined();
  });

  it("keeps the aria-describedby that the child sets inside while closed", () => {
    render(
      <Tooltip title="Saves the draft">
        <HintedButton />
      </Tooltip>,
    );

    expect(screen.getByRole("button").getAttribute("aria-describedby")).toBe(
      "hint",
    );
  });

  it("keeps the text of the child as its name", () => {
    render(
      <Tooltip title="Saves the draft">
        <Button>Save</Button>
      </Tooltip>,
    );

    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
  });

  it("describes a child with text while it is open", async () => {
    render(
      <Tooltip title="Saves the draft" open>
        <Button>Save</Button>
      </Tooltip>,
    );

    expect(
      await screen.findByRole("button", {
        name: "Save",
        description: "Saves the draft",
      }),
    ).toBeDefined();
  });

  it("gives the open popup the role tooltip", async () => {
    render(
      <Tooltip title="Saves the draft" open>
        <Button>Save</Button>
      </Tooltip>,
    );

    const popup = await screen.findByRole("tooltip");

    expect(popup.textContent).toBe("Saves the draft");
  });

  it("shows no popup for an empty title, also when open", () => {
    render(
      <Tooltip title="" open>
        <Button>Save</Button>
      </Tooltip>,
    );

    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("keeps the state of the child while the title changes", async () => {
    const onMount = vi.fn();
    const tooltip = (title: string) => (
      <Tooltip title={title}>
        <Counter reportMount={onMount} />
      </Tooltip>
    );
    const { rerender } = render(tooltip(""));
    const shown = () => screen.getByRole("button").textContent;
    await userEvent.setup().click(screen.getByRole("button"));
    expect(shown()).toBe("Count 1");

    rerender(tooltip("Delete"));
    expect(shown()).toBe("Count 1");

    rerender(tooltip(""));
    expect(shown()).toBe("Count 1");
    expect(onMount).toHaveBeenCalledTimes(1);
  });
});
