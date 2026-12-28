import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Timeline from "../Timeline";

afterEach(cleanup);

describe("Timeline role", () => {
  it("is an explicit list", () => {
    render(<Timeline />);

    expect(screen.getByRole("list").getAttribute("role")).toBe("list");
  });

  it("takes the role of the app", () => {
    render(<Timeline role="feed" />);

    expect(screen.getByRole("feed").tagName).toBe("OL");
    expect(screen.queryByRole("list")).toBeNull();
  });
});
