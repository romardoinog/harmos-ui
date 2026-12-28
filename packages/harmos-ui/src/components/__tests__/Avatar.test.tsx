import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import Avatar, { AvatarGroup } from "../Avatar";

afterEach(cleanup);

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
});
