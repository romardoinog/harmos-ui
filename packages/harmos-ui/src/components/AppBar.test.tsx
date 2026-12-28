import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import AppBar, { Toolbar } from "./AppBar";

afterEach(cleanup);

describe("AppBar", () => {
  it("is the banner of the page with its toolbar inside", () => {
    render(
      <AppBar aria-label="Balay">
        <Toolbar role="toolbar" aria-label="Rooms">
          <button type="button">Add</button>
        </Toolbar>
      </AppBar>,
    );

    const bar = screen.getByRole("banner", { name: "Balay" });
    const toolbar = within(bar).getByRole("toolbar", { name: "Rooms" });

    expect(within(toolbar).getByRole("button", { name: "Add" })).toBeDefined();
  });
});

describe("Toolbar", () => {
  it("has no role of its own", () => {
    render(<Toolbar>Rooms</Toolbar>);

    const toolbar = screen.getByText("Rooms");

    expect(toolbar.tagName).toBe("DIV");
    expect(toolbar.hasAttribute("role")).toBe(false);
  });
});
