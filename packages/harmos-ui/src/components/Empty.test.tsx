import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Empty from "./Empty";

afterEach(cleanup);

describe("Empty title", () => {
  it("is a heading of level 2 by default", () => {
    render(<Empty title="No rooms" />);

    expect(
      screen.getByRole("heading", { level: 2, name: "No rooms" }),
    ).toBeDefined();
  });

  it.each([2, 3, 4, 5, 6] as const)(
    "is a heading of level %i with headingLevel",
    (level) => {
      render(<Empty title="No rooms" headingLevel={level} />);

      expect(
        screen.getByRole("heading", { level, name: "No rooms" }),
      ).toBeDefined();
    },
  );

  it("keeps headingLevel off the DOM", () => {
    const { container } = render(<Empty title="No rooms" headingLevel={4} />);

    const attributes = [...container.querySelectorAll("*")].flatMap((element) =>
      element.getAttributeNames(),
    );

    expect(attributes).not.toContain("headinglevel");
  });
});

describe("Empty content", () => {
  it("shows its icon, its title, its description and its actions in this order", () => {
    const { container } = render(
      <Empty title="No rooms" description="Add the first one." icon={<i>#</i>}>
        <button type="button">Add</button>
      </Empty>,
    );

    expect(container.textContent).toBe("#No roomsAdd the first one.Add");
    // The description is no part of the heading.
    expect(screen.getByRole("heading").textContent).toBe("No rooms");
    expect(screen.getByRole("button", { name: "Add" })).toBeDefined();
  });

  it("shows only its title without the other parts", () => {
    const { container } = render(<Empty title="No rooms" />);

    expect(container.textContent).toBe("No rooms");
  });
});
