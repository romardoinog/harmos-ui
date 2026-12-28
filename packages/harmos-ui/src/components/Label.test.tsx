import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import Label from "./Label";

afterEach(cleanup);

describe("Label", () => {
  it("names its control, and a press on it moves the focus there", async () => {
    render(
      <>
        <Label htmlFor="email">Email</Label>
        <input id="email" />
      </>,
    );

    await userEvent.setup().click(screen.getByText("Email"));

    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Email" }),
    );
  });

  it("shows a star with required and keeps it out of the name", () => {
    render(
      <>
        <Label htmlFor="email" required>
          Email
        </Label>
        <input id="email" />
      </>,
    );

    expect(screen.getByText("Email").textContent).toBe("Email *");
    expect(screen.getByRole("textbox", { name: "Email" })).toBeDefined();
  });

  it("puts its text and its props in the element of render", () => {
    render(
      <Label id="period" render={<legend />}>
        Period
      </Label>,
    );

    const text = screen.getByText("Period");

    expect(text.tagName).toBe("LEGEND");
    expect(text.id).toBe("period");
  });
});
