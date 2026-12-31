import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Badge, { type BadgeProps } from "./Badge";

afterEach(cleanup);

/** Draws a badge around the word "Inbox" and returns the element around both. */
const renderBadge = (props: BadgeProps) => {
  const root = render(<Badge {...props}>Inbox</Badge>).container
    .firstElementChild;
  if (root == null) throw new Error("no root element");
  return root;
};

describe("Badge content", () => {
  it.each([
    { name: "a count", props: { badgeContent: 4 }, shown: "4" },
    { name: "a text", props: { badgeContent: "New" }, shown: "New" },
    {
      name: "the default max as it is",
      props: { badgeContent: 99 },
      shown: "99",
    },
    {
      name: "a count over the default max as 99+",
      props: { badgeContent: 100 },
      shown: "99+",
    },
    {
      name: "a count equal to max as it is",
      props: { badgeContent: 9, max: 9 },
      shown: "9",
    },
    {
      name: "a count over max as max and a plus",
      props: { badgeContent: 10, max: 9 },
      shown: "9+",
    },
    {
      name: "a count of 0 with showZero",
      props: { badgeContent: 0, showZero: true },
      shown: "0",
    },
  ])("shows $name after its child", ({ props, shown }) => {
    expect(renderBadge(props).textContent).toBe(`Inbox${shown}`);
  });
});

describe("Badge that is hidden", () => {
  it.each([
    { name: "without content", props: {} },
    { name: "with the content null", props: { badgeContent: null } },
    { name: "with a count of 0", props: { badgeContent: 0 } },
    { name: "without content, with showZero", props: { showZero: true } },
    {
      name: "with invisible and a count",
      props: { badgeContent: 4, invisible: true },
    },
    {
      name: "with invisible and a dot",
      props: { variant: "dot" as const, invisible: true },
    },
  ])("shows only its child $name", ({ props }) => {
    const root = renderBadge(props);

    expect(root.textContent).toBe("Inbox");
    expect(root.childElementCount).toBe(0);
  });
});

describe("Badge as a dot", () => {
  it.each([
    { name: "without content", props: {} },
    { name: "with a count", props: { badgeContent: 120 } },
  ])("shows a mark without text $name", ({ props }) => {
    const root = renderBadge({ ...props, variant: "dot" });

    expect(root.textContent).toBe("Inbox");
    expect(root.childElementCount).toBe(1);
  });
});

describe("Badge with content that draws nothing", () => {
  it.each([
    { name: "false", props: { badgeContent: false } },
    { name: "true", props: { badgeContent: true } },
    { name: "an empty text", props: { badgeContent: "" } },
    {
      name: "false, with showZero",
      props: { badgeContent: false, showZero: true },
    },
    {
      name: "an empty text, with showZero",
      props: { badgeContent: "", showZero: true },
    },
  ])("shows only its child with the content $name", ({ props }) => {
    const root = renderBadge({ ...props, variant: "standard" });

    expect(root.textContent).toBe("Inbox");
    expect(root.childElementCount).toBe(0);
  });
});
