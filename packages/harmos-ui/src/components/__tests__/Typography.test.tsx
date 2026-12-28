import { type ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Typography from "../Typography";

afterEach(cleanup);

const hasBlock = (props: ComponentProps<typeof Typography>) => {
  render(
    <Typography variant="caption" {...props}>
      Total
    </Typography>,
  );
  return screen.getByText("Total").classList.contains("block");
};

const BLOCK_PROPS = [
  { given: "noWrap", props: { noWrap: true } },
  { given: "gutterBottom", props: { gutterBottom: true } },
  { given: 'align="center"', props: { align: "center" } },
] as const;

describe("Typography caption", () => {
  it.each(BLOCK_PROPS)("is a block with $given", ({ props }) => {
    expect(hasBlock(props)).toBe(true);
  });

  it("stays in the line without these props", () => {
    expect(hasBlock({})).toBe(false);
  });

  it.each(BLOCK_PROPS)(
    "leaves the display to an own render with $given",
    ({ props }) => {
      expect(hasBlock({ ...props, render: <div /> })).toBe(false);
    },
  );
});
