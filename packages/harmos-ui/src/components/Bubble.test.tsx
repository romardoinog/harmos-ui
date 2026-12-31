import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Bubble, { BubbleGroup } from "./Bubble";

afterEach(cleanup);

describe("Bubble", () => {
  it("shows its reactions after its text", () => {
    render(
      <Bubble role="article" reactions={<button type="button">2 likes</button>}>
        On my way
      </Bubble>,
    );

    const bubble = screen.getByRole("article");

    expect(bubble.textContent).toBe("On my way2 likes");
    // The reactions stand outside the box of the text.
    expect(screen.getByText("On my way").textContent).toBe("On my way");
    expect(
      within(bubble).getByRole("button", { name: "2 likes" }),
    ).toBeDefined();
  });

  it("shows only its text without reactions", () => {
    render(<Bubble role="article">On my way</Bubble>);

    const bubble = screen.getByRole("article");

    expect(bubble.textContent).toBe("On my way");
    expect(bubble.childElementCount).toBe(1);
  });
});

describe("Bubble with reactions that draw nothing", () => {
  it.each([
    { name: "false", reactions: false },
    { name: "an empty text", reactions: "" },
  ])("shows only its text if reactions is $name", ({ reactions }) => {
    render(
      <Bubble role="article" reactions={reactions}>
        On my way
      </Bubble>,
    );

    const bubble = screen.getByRole("article");

    expect(bubble.textContent).toBe("On my way");
    expect(bubble.childElementCount).toBe(1);
  });
});

describe("BubbleGroup", () => {
  it("holds the bubbles in their order, with the role and the name of the app", () => {
    render(
      <BubbleGroup role="group" aria-label="Ada">
        <Bubble role="article">On my way</Bubble>
        <Bubble role="article">Five minutes</Bubble>
      </BubbleGroup>,
    );

    const group = screen.getByRole("group", { name: "Ada" });

    expect(
      within(group)
        .getAllByRole("article")
        .map((bubble) => bubble.textContent),
    ).toEqual(["On my way", "Five minutes"]);
  });
});
