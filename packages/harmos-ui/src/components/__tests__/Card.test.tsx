import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CardActions, CardContent, CardHeader } from "../Card";

afterEach(cleanup);

describe("CardHeader title", () => {
  it("is a heading of level 2 by default", () => {
    render(<CardHeader title="Invoices" />);

    expect(
      screen.getByRole("heading", { level: 2, name: "Invoices" }),
    ).toBeDefined();
  });

  it.each([2, 3, 4, 5, 6] as const)(
    "is a heading of level %i with headingLevel",
    (level) => {
      render(<CardHeader title="Invoices" headingLevel={level} />);

      expect(
        screen.getByRole("heading", { level, name: "Invoices" }),
      ).toBeDefined();
    },
  );

  it("keeps headingLevel off the DOM", () => {
    const { container } = render(
      <CardHeader title="Invoices" headingLevel={4} />,
    );

    const attributes = [...container.querySelectorAll("*")].flatMap((element) =>
      element.getAttributeNames(),
    );

    expect(attributes).not.toContain("headinglevel");
  });
});

describe("CardActions", () => {
  it("has the side padding of CardContent and CardHeader", () => {
    const root = render(<CardActions />).container.firstElementChild;
    if (!root) throw new Error("no root element");
    const classes = [...root.classList];

    expect(classes).toEqual(
      expect.arrayContaining(["px-(--card-padding)", "pb-(--card-padding)"]),
    );
    expect(classes).not.toContain("px-4");
    expect(classes).not.toContain("pb-4");

    const content = render(<CardContent />).container.firstElementChild;
    if (content == null) throw new Error("no content element");

    expect([...content.classList]).toContain("p-(--card-padding)");
  });
});
