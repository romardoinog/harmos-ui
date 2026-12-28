import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Card, {
  CardActionArea,
  CardActions,
  CardContent,
  CardHeader,
  CardMedia,
} from "./Card";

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

describe("CardHeader parts", () => {
  it("shows its avatar, its title, its subheader and its action in this order", () => {
    const { container } = render(
      <CardHeader
        title="Invoices"
        subheader="Due in May"
        avatar={<i>#</i>}
        action={<button type="button">Pay</button>}
      />,
    );

    expect(container.textContent).toBe("#InvoicesDue in MayPay");
    // The subheader is no part of the heading.
    expect(screen.getByRole("heading").textContent).toBe("Invoices");
    expect(screen.getByRole("button", { name: "Pay" })).toBeDefined();
  });

  it("shows only its title without the other parts", () => {
    const { container } = render(<CardHeader title="Invoices" />);

    expect(container.textContent).toBe("Invoices");
  });
});

describe("Card", () => {
  it("puts its content in the element of render", () => {
    render(
      <Card render={<section aria-label="Invoice 7" />}>
        <CardMedia src="/invoice.png" alt="Scan" />
        <CardContent>Paid</CardContent>
      </Card>,
    );

    const card = screen.getByRole("region", { name: "Invoice 7" });

    expect(card.textContent).toBe("Paid");
    expect(card.contains(screen.getByRole("img", { name: "Scan" }))).toBe(true);
  });
});

describe("CardActionArea", () => {
  it("is one button with its content, and calls onClick once on a press", async () => {
    const onClick = vi.fn();
    render(
      <CardActionArea onClick={onClick}>
        <CardHeader title="Invoices" />
      </CardActionArea>,
    );

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "Invoices" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
