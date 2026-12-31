import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Skeleton, { type SkeletonProps } from "./Skeleton";

afterEach(cleanup);

const renderShape = (props: SkeletonProps = {}) => {
  const shape = render(<Skeleton {...props} />).container.querySelector("span");
  if (shape == null) throw new Error("no root element");
  return shape;
};

describe("Skeleton", () => {
  it("is hidden from a screen reader", () => {
    expect(renderShape().getAttribute("aria-hidden")).toBe("true");
  });

  it.each<{
    name: string;
    props: SkeletonProps;
    size: { width: string; height: string };
  }>([
    {
      name: "no size of its own",
      props: {},
      size: { width: "", height: "" },
    },
    {
      name: "a number in pixels",
      props: { width: 120, height: 16 },
      size: { width: "120px", height: "16px" },
    },
    {
      name: "a CSS length as it is",
      props: { width: "50%", height: "2rem" },
      size: { width: "50%", height: "2rem" },
    },
    {
      name: "the size of style before width",
      props: { width: 120, height: 16, style: { width: 80 } },
      size: { width: "80px", height: "16px" },
    },
  ])("takes $name", ({ props, size }) => {
    const { width, height } = renderShape(props).style;

    expect({ width, height }).toEqual(size);
  });
});
