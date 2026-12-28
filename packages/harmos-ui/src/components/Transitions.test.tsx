import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { Collapse, Fade, Grow, Slide, Zoom } from "./Transitions";

afterEach(cleanup);

/** Finds the field only while it is visible, because a role query skips hidden elements. */
const shownField = () => screen.queryByRole("textbox", { name: "Note" });
/** Finds the field in the page, also while it is hidden. */
const fieldInPage = () =>
  screen.queryByRole("textbox", { name: "Note", hidden: true });

describe.each([
  { name: "Fade", Transition: Fade },
  { name: "Grow", Transition: Grow },
  { name: "Zoom", Transition: Zoom },
  { name: "Slide", Transition: Slide },
  { name: "Collapse", Transition: Collapse },
])("$name", ({ Transition }) => {
  const transition = (isShown: boolean, keepMounted?: boolean) => (
    <Transition in={isShown} keepMounted={keepMounted}>
      <input aria-label="Note" />
    </Transition>
  );

  it("shows its children with in and removes them without it", async () => {
    const { rerender } = render(transition(false));
    expect(fieldInPage()).toBeNull();

    rerender(transition(true));
    expect(shownField()).not.toBeNull();

    rerender(transition(false));
    await waitFor(() => expect(fieldInPage()).toBeNull());
  });

  it("keeps hidden children in the page from the start with keepMounted", () => {
    render(transition(false, true));

    expect(fieldInPage()).not.toBeNull();
    expect(shownField()).toBeNull();
  });

  it("keeps the state of its children while they are hidden with keepMounted", async () => {
    const { rerender } = render(transition(true, true));
    const field = screen.getByRole<HTMLInputElement>("textbox", {
      name: "Note",
    });
    await userEvent.setup().type(field, "Two beds");

    rerender(transition(false, true));
    await waitFor(() => expect(shownField()).toBeNull());
    expect(fieldInPage()).toBe(field);

    rerender(transition(true, true));
    expect(shownField()).toBe(field);
    expect(field.value).toBe("Two beds");
  });
});
