import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HoverCard, { type HoverCardProps } from "./HoverCard";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function renderCard(props: Partial<HoverCardProps> = {}) {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  render(
    <HoverCard
      trigger={<a href="/rooms/4">Room 4</a>}
      onOpen={onOpen}
      onClose={onClose}
      {...props}
    >
      Two beds and a balcony
    </HoverCard>,
  );
  const link = screen.getByRole("link", { name: "Room 4" });
  return { link, onOpen, onClose };
}

const card = () => screen.queryByText("Two beds and a balcony");

/** Lets `ms` milliseconds pass, with the renders that they cause. */
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const hover = (link: HTMLElement) => {
  fireEvent.mouseEnter(link);
};
const focus = (link: HTMLElement) => act(() => link.focus());

describe("HoverCard", () => {
  it.each([
    { input: "hover", start: hover, props: {}, delay: 500 },
    { input: "focus", start: focus, props: {}, delay: 500 },
    { input: "hover", start: hover, props: { enterDelay: 80 }, delay: 80 },
    { input: "focus", start: focus, props: { enterDelay: 80 }, delay: 80 },
  ])(
    "opens $delay ms after a $input, with the props $props",
    ({ start, props, delay }) => {
      const { link, onOpen, onClose } = renderCard(props);

      start(link);
      wait(delay - 1);
      expect(card()).toBeNull();
      expect(onOpen).not.toHaveBeenCalled();

      wait(1);
      expect(card()).not.toBeNull();
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it.each([
    { props: {}, delay: 200 },
    { props: { leaveDelay: 60 }, delay: 60 },
  ])(
    "closes $delay ms after the pointer leaves, with the props $props",
    ({ props, delay }) => {
      const { link, onOpen, onClose } = renderCard(props);
      hover(link);
      wait(500);

      fireEvent.mouseLeave(link);
      wait(delay - 1);
      expect(card()).not.toBeNull();
      expect(onClose).not.toHaveBeenCalled();

      wait(1);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onOpen).toHaveBeenCalledTimes(1);
      // The card can stay for a few frames, until its exit animation ends.
      wait(100);
      expect(card()).toBeNull();
    },
  );

  it("closes when the focus leaves the link", () => {
    const { link, onClose } = renderCard();
    focus(link);
    wait(500);
    expect(card()).not.toBeNull();

    act(() => link.blur());
    wait(300);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(card()).toBeNull();
  });

  it("stays closed if the pointer leaves before the delay ends", () => {
    const { link, onOpen, onClose } = renderCard();

    hover(link);
    wait(499);
    fireEvent.mouseLeave(link);
    wait(1000);

    expect(card()).toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("stays open while the pointer moves from the link to the card", () => {
    const { link, onClose } = renderCard();
    hover(link);
    wait(500);

    fireEvent.mouseLeave(link, { relatedTarget: card() });
    wait(1000);

    expect(card()).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("follows open, without a hover", () => {
    const { onOpen } = renderCard({ open: true });

    expect(card()).not.toBeNull();
    expect(onOpen).not.toHaveBeenCalled();
  });
});
