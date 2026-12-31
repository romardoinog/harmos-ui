import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import AspectRatio, { type AspectRatioProps } from "./AspectRatio";

afterEach(cleanup);

describe("AspectRatio", () => {
  it.each<{ name: string; props: AspectRatioProps; ratio: number }>([
    { name: "16 / 9 by default", props: {}, ratio: 16 / 9 },
    { name: "the one of ratio", props: { ratio: 2 }, ratio: 2 },
    {
      name: "the one of style before the one of ratio",
      props: { ratio: 2, style: { aspectRatio: 3 } },
      ratio: 3,
    },
  ])("has a ratio of $name", ({ props, ratio }) => {
    render(
      <AspectRatio {...props} role="group" aria-label="Map">
        <img src="/map.png" alt="Manila" />
      </AspectRatio>,
    );

    const box = screen.getByRole("group", { name: "Map" });

    expect(Number.parseFloat(box.style.aspectRatio)).toBeCloseTo(ratio);
    expect(box.contains(screen.getByRole("img", { name: "Manila" }))).toBe(
      true,
    );
  });
});
