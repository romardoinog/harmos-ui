import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import SvgIcon from "./SvgIcon";

afterEach(cleanup);

const PATH = "M5 12h14";

describe("SvgIcon", () => {
  it("is decoration without titleAccess", () => {
    const { container } = render(
      <SvgIcon>
        <path d={PATH} />
      </SvgIcon>,
    );

    const icon = container.querySelector("svg");

    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.querySelector("title")).toBeNull();
    expect(icon?.querySelector("path")?.getAttribute("d")).toBe(PATH);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("is a picture with the name of titleAccess", () => {
    render(
      <SvgIcon titleAccess="Paid">
        <path d={PATH} />
      </SvgIcon>,
    );

    const icon = screen.getByRole("img", { name: "Paid" });

    expect(icon.querySelector("path")?.getAttribute("d")).toBe(PATH);
  });

  it.each([
    { given: undefined, viewBox: "0 0 24 24" },
    { given: "0 0 16 16", viewBox: "0 0 16 16" },
  ])(
    "draws in the box $viewBox if the app gives the box $given",
    ({ given, viewBox }) => {
      const box = given == null ? {} : { viewBox: given };
      render(<SvgIcon titleAccess="Paid" {...box} />);

      expect(screen.getByRole("img").getAttribute("viewBox")).toBe(viewBox);
    },
  );
});
