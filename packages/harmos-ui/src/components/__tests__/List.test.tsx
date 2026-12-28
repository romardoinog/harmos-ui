import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import List from "../List";

afterEach(cleanup);

describe("List role", () => {
  it("is an explicit list", () => {
    render(<List />);

    expect(screen.getByRole("list").getAttribute("role")).toBe("list");
  });

  it("takes the role of the app", () => {
    render(<List role="menu" />);

    expect(screen.getByRole("menu").tagName).toBe("UL");
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("keeps the role of the element in render", () => {
    render(<List render={<nav />} />);

    expect(screen.getByRole("navigation").tagName).toBe("NAV");
    expect(screen.queryByRole("list")).toBeNull();
  });
});
