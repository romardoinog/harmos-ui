import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import NumberField from "../NumberField";

afterEach(cleanup);

describe("NumberField", () => {
  it("names the textbox with aria-label", () => {
    render(<NumberField aria-label="Amount" />);

    expect(screen.getByRole("textbox", { name: "Amount" })).toBeDefined();
  });
});
