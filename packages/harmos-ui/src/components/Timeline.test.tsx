import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Timeline, { TimelineItem } from "./Timeline";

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

describe("TimelineItem", () => {
  it("shows the opposite content before its content, and each event in its place", () => {
    render(
      <Timeline>
        <TimelineItem oppositeContent="09:00">Check-in</TimelineItem>
        <TimelineItem>Check-out</TimelineItem>
      </Timeline>,
    );

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["09:00Check-in", "Check-out"]);
  });

  it("shows its icon and hides it from a screen reader", () => {
    render(
      <Timeline>
        <TimelineItem icon={<img src="/key.png" alt="Key" />}>
          Check-in
        </TimelineItem>
      </Timeline>,
    );

    expect(screen.getByRole("img", { hidden: true })).toBeDefined();
    expect(screen.queryByRole("img")).toBeNull();
  });
});
