import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Message, { MessageGroup } from "../Message";

afterEach(cleanup);

const message = (number: number) => (
  <Message
    key={number}
    avatar={<img src="/ana.png" alt={`Avatar ${number}`} />}
  >
    Text {number}
  </Message>
);

const shownAvatars = () =>
  screen.queryAllByRole("img").map((image) => image.getAttribute("alt"));

describe("Message", () => {
  it("shows the avatar, the header, the content and the footer", () => {
    render(
      <Message
        avatar={<img src="/ana.png" alt="Ana" />}
        header="Ana, 9:00"
        footer="Read"
      >
        Hello
      </Message>,
    );

    expect(screen.getByRole("img", { name: "Ana" })).toBeDefined();
    for (const text of ["Ana, 9:00", "Hello", "Read"]) {
      expect(screen.getByText(text)).toBeDefined();
    }
  });
});

describe("MessageGroup", () => {
  it("shows the avatar of the last message only, and all the texts", () => {
    render(<MessageGroup>{[1, 2, 3].map(message)}</MessageGroup>);

    expect(shownAvatars()).toEqual(["Avatar 3"]);
    for (const number of [1, 2, 3]) {
      expect(screen.getByText(`Text ${number}`)).toBeDefined();
    }
  });

  it("shows the avatar of a group with one message", () => {
    render(<MessageGroup>{message(1)}</MessageGroup>);

    expect(shownAvatars()).toEqual(["Avatar 1"]);
  });

  it("moves the avatar to a message that comes in", () => {
    const group = (numbers: ReadonlyArray<number>) => (
      <MessageGroup>{numbers.map(message)}</MessageGroup>
    );
    const { rerender } = render(group([1, 2]));

    rerender(group([1, 2, 3]));

    expect(shownAvatars()).toEqual(["Avatar 3"]);
  });

  it("finds the last message when an empty child follows it", () => {
    render(
      <MessageGroup>
        {message(1)}
        {message(2)}
        {false}
      </MessageGroup>,
    );

    expect(shownAvatars()).toEqual(["Avatar 2"]);
  });
});
