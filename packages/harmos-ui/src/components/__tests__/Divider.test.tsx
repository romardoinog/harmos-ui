import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Divider from "../Divider";

afterEach(cleanup);

describe("Divider", () => {
  it.each(["horizontal", "vertical"] as const)(
    "is no separator with a text, so a screen reader reads the text: %s",
    (orientation) => {
      render(<Divider orientation={orientation}>or</Divider>);

      expect(screen.getByText("or")).toBeDefined();
      expect(screen.queryByRole("separator")).toBeNull();
    },
  );

  it("is a separator without a text", () => {
    render(<Divider />);

    expect(screen.getByRole("separator")).toBeDefined();
  });
});
