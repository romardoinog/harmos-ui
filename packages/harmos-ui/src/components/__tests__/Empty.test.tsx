import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Empty from "../Empty";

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
