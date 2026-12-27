import { type ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Collapsible from "../Collapsible";

afterEach(cleanup);

function Details(
  props: Partial<Omit<ComponentProps<typeof Collapsible>, "trigger">>,
) {
  return (
    <Collapsible trigger={<button type="button">Details</button>} {...props}>
      <p>Hidden text</p>
      <input aria-label="Note" />
    </Collapsible>
  );
}

const trigger = () => screen.getByRole("button", { name: "Details" });
const isExpanded = () => trigger().getAttribute("aria-expanded");

describe("Collapsible", () => {
  it("starts closed", () => {
    render(<Details />);

    expect(isExpanded()).toBe("false");
    expect(screen.queryByText("Hidden text")).toBeNull();
  });

  it("opens and closes with the trigger", async () => {
    const user = userEvent.setup();
    render(<Details />);

    await user.click(trigger());
    expect(isExpanded()).toBe("true");
    expect(screen.getByText("Hidden text")).toBeDefined();

    await user.click(trigger());
    expect(isExpanded()).toBe("false");
    expect(screen.queryByText("Hidden text")).toBeNull();
  });

  it.each(["{Enter}", " "])("opens with the key %j", async (key) => {
    const user = userEvent.setup();
    render(<Details />);

    await user.tab();
    await user.keyboard(key);

    expect(isExpanded()).toBe("true");
    expect(screen.getByText("Hidden text")).toBeDefined();
  });

  it("points from the trigger to the open block", async () => {
    const user = userEvent.setup();
    render(<Details />);

    await user.click(trigger());

    const id = trigger().getAttribute("aria-controls") ?? "";
    expect(document.getElementById(id)?.textContent).toContain("Hidden text");
  });

  it("starts open with defaultOpen and can be closed", async () => {
    const user = userEvent.setup();
    render(<Details defaultOpen />);
    expect(screen.getByText("Hidden text")).toBeDefined();

    await user.click(trigger());

    expect(screen.queryByText("Hidden text")).toBeNull();
  });

  it("gives onChange the event and the new state", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Details onChange={onChange} />);

    await user.click(trigger());
    await user.click(trigger());

    expect(onChange.mock.calls).toEqual([
      [expect.any(Event), true],
      [expect.any(Event), false],
    ]);
  });

  it("follows the open prop and not the press", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<Details open={false} onChange={onChange} />);

    await user.click(trigger());
    expect(onChange).toHaveBeenCalledWith(expect.any(Event), true);
    expect(screen.queryByText("Hidden text")).toBeNull();

    rerender(<Details open onChange={onChange} />);
    expect(screen.getByText("Hidden text")).toBeDefined();
    expect(isExpanded()).toBe("true");

    await user.click(trigger());
    expect(onChange).toHaveBeenLastCalledWith(expect.any(Event), false);
    expect(screen.getByText("Hidden text")).toBeDefined();
  });

  it("does not open while disabled", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Details disabled onChange={onChange} />);

    await user.click(trigger());

    expect(screen.queryByText("Hidden text")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("forgets what was typed once it closes", async () => {
    const user = userEvent.setup();
    render(<Details defaultOpen />);
    await user.type(screen.getByRole("textbox", { name: "Note" }), "draft");

    await user.click(trigger());
    await user.click(trigger());

    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("");
  });

  it("keeps the content, hidden, with keepMounted", async () => {
    const user = userEvent.setup();
    render(<Details keepMounted />);

    expect(screen.getByText("Hidden text").closest("[hidden]")).not.toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();

    await user.click(trigger());
    await user.type(screen.getByRole("textbox", { name: "Note" }), "draft");
    await user.click(trigger());
    await user.click(trigger());

    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("draft");
  });
});
