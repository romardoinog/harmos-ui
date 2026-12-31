import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import ScrollArea, { type ScrollAreaProps } from "./ScrollArea";

afterEach(cleanup);

const cases: Array<{
  name: string;
  props: Pick<ScrollAreaProps, "orientation">;
}> = [
  { name: "by default", props: {} },
  { name: "with orientation vertical", props: { orientation: "vertical" } },
  { name: "with orientation horizontal", props: { orientation: "horizontal" } },
  { name: "with orientation both", props: { orientation: "both" } },
];

describe("ScrollArea", () => {
  it.each(cases)("shows each of its children once $name", ({ props }) => {
    render(
      <ScrollArea {...props}>
        <p>First room</p>
        <button type="button">Book the room</button>
      </ScrollArea>,
    );

    expect(screen.getAllByText("First room")).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: "Book the room" }),
    ).toHaveLength(1);
  });
});
