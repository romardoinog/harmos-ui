import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Avatar, { AvatarGroup } from "./Avatar";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** jsdom loads no picture, so this stands in for the loader: a width of 0 is a failed load. */
const stubPictureLoad = (naturalWidth: number) =>
  vi.stubGlobal(
    "Image",
    class {
      complete = true;
      naturalWidth = naturalWidth;
    },
  );

describe("Avatar without a picture", () => {
  it("is a picture named by alt", () => {
    render(<Avatar alt="Ada Lovelace">AL</Avatar>);

    expect(screen.getByRole("img", { name: "Ada Lovelace" })).toBeDefined();
  });

  it("shows its children as plain text without alt", () => {
    render(<Avatar>AL</Avatar>);

    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("AL")).toBeDefined();
  });
});

describe("AvatarGroup", () => {
  it("shows only the number of the avatars with max 0", () => {
    const { container } = render(
      <AvatarGroup max={0}>
        <Avatar>AL</Avatar>
        <Avatar>GH</Avatar>
        <Avatar>KJ</Avatar>
      </AvatarGroup>,
    );

    expect(container.textContent).toBe("+3");
  });

  it.each([
    { count: 5, max: 3, text: "AB+3" },
    { count: 3, max: 3, text: "ABC" },
    { count: 6, max: undefined, text: "ABCD+2" },
    { count: 5, max: undefined, text: "ABCDE" },
  ])("shows $text for $count avatars with max $max", ({ count, max, text }) => {
    const { container } = render(
      <AvatarGroup max={max}>
        {["A", "B", "C", "D", "E", "F"].slice(0, count).map((initial) => (
          <Avatar key={initial}>{initial}</Avatar>
        ))}
      </AvatarGroup>,
    );

    expect(container.textContent).toBe(text);
  });
});

describe("Avatar with a picture", () => {
  it("shows the picture in place of its children after the load", () => {
    stubPictureLoad(40);
    render(
      <Avatar src="/ada.png" alt="Ada Lovelace">
        AL
      </Avatar>,
    );

    const picture = screen.getByRole("img", { name: "Ada Lovelace" });

    expect(picture.getAttribute("src")).toBe("/ada.png");
    expect(screen.queryByText("AL")).toBeNull();
  });

  it("keeps its children and the name of the person after a failed load", () => {
    stubPictureLoad(0);
    render(
      <Avatar src="/ada.png" alt="Ada Lovelace">
        AL
      </Avatar>,
    );

    const fallback = screen.getByRole("img", { name: "Ada Lovelace" });

    expect(fallback.textContent).toBe("AL");
  });
});

describe("Avatar without a picture and children", () => {
  it("shows an icon that a screen reader skips", () => {
    const { container } = render(<Avatar />);

    const icon = container.querySelector("svg");

    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("Avatar size classes", () => {
  it.each([
    { size: "small", expected: ["size-8", "text-xs"] },
    { size: "medium", expected: ["size-10", "text-sm"] },
    { size: "large", expected: ["size-14", "text-lg"] },
  ] as const)(
    "keeps origin/main classes for size $size",
    ({ size, expected }) => {
      const { container } = render(<Avatar size={size}>AL</Avatar>);
      const root = container.firstElementChild;
      expect(root).not.toBeNull();
      if (!root) return;
      const classes = [...root.classList];

      for (const token of expected) {
        expect(classes).toContain(token);
      }
    },
  );
});
