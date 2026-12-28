import { createRef } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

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

describe("Rating after a pick", () => {
  it("fills the stars up to the value from the keyboard while another star has the pointer", async () => {
    render(<Rating aria-label="Score" defaultValue={1} />);
    const user = userEvent.setup();
    await user.hover(star(4));
    expect(filledStars()).toBe(4);

    await user.tab();
    await user.keyboard("{ArrowRight}");

    expect(star(2).getAttribute("aria-checked")).toBe("true");
    expect(filledStars()).toBe(2);
  });

  it.each([true, false])(
    "calls onPointerLeave of the app (readOnly: %s)",
    async (readOnly) => {
      const onPointerLeave = vi.fn();
      render(
        <Rating
          data-testid="score"
          readOnly={readOnly}
          defaultValue={2}
          onPointerLeave={onPointerLeave}
        />,
      );
      const user = userEvent.setup();
      const score = screen.getByTestId("score");

      await user.hover(score);
      expect(onPointerLeave).not.toHaveBeenCalled();
      await user.unhover(score);

      expect(onPointerLeave).toHaveBeenCalledTimes(1);
    },
  );
});

describe("Rating with readOnly", () => {
  const sentScore = () => {
    const form = screen.getByRole<HTMLFormElement>("form", { name: "Review" });
    return new FormData(form).getAll("score");
  };

  it("gives id, data attributes and ref to its element", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Rating readOnly value={3} id="score" data-kind="average" ref={ref} />,
    );

    const picture = screen.getByRole("img", { name: "3 of 5 stars" });

    expect(picture.id).toBe("score");
    expect(picture.getAttribute("data-kind")).toBe("average");
    expect(ref.current).toBe(picture);
  });

  it.each([
    { name: "a value", props: { value: 3.5 }, sent: ["3.5"] },
    { name: "a default value", props: { defaultValue: 4 }, sent: ["4"] },
    { name: "no value", props: {}, sent: [] },
    {
      name: "a value while disabled",
      props: { value: 3.5, disabled: true },
      sent: [],
    },
  ])("sends $sent with $name", ({ props, sent }) => {
    render(
      <form aria-label="Review">
        <Rating readOnly name="score" {...props} />
      </form>,
    );

    expect(sentScore()).toEqual(sent);
  });
});
