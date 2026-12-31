import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Container from "./Container";

afterEach(cleanup);

describe("Container", () => {
  it("is a plain block by default", () => {
    render(<Container id="page">Rooms</Container>);

    const block = screen.getByText("Rooms");

    expect(block.tagName).toBe("DIV");
    expect(block.id).toBe("page");
    expect(block.hasAttribute("role")).toBe(false);
  });

  it("puts its content and its props in the element of render", () => {
    render(
      <Container id="page" render={<main aria-label="Rooms" />}>
        Room 12
      </Container>,
    );

    const main = screen.getByRole("main", { name: "Rooms" });

    expect(main.id).toBe("page");
    expect(main.textContent).toBe("Room 12");
  });
});
