import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import Rating from "../Rating";

afterEach(cleanup);

const star = (value: number) =>
  screen.getByRole("radio", { name: `${value} of 5 stars` });

const filledStars = () =>
  screen
    .getAllByRole("radio")
    .filter((radio) => radio.hasAttribute("data-filled")).length;

describe("Rating", () => {
  it("names the fourth star by its value and the number of stars", () => {
    render(<Rating aria-label="Score" />);

    expect(star(4)).toBe(screen.getAllByRole("radio")[3]);
  });

  it("fills the stars up to the hovered one until the pointer leaves", async () => {
    render(<Rating aria-label="Score" defaultValue={2} />);
    const user = userEvent.setup();

    await user.hover(star(4));
    expect(filledStars()).toBe(4);

    await user.unhover(star(4));
    expect(filledStars()).toBe(2);
  });

  it("keeps its filled stars on hover while disabled", async () => {
    render(<Rating aria-label="Score" defaultValue={2} disabled />);

    await userEvent.setup().hover(star(4));

    expect(filledStars()).toBe(2);
  });

  it("is one picture with a part of a star while read-only", () => {
    render(<Rating readOnly value={3.5} />);

    expect(screen.getByRole("img", { name: "3.5 of 5 stars" })).toBeDefined();
    expect(screen.queryByRole("radio")).toBeNull();
  });
});
