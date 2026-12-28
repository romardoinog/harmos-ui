import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Marker from "../Marker";

afterEach(cleanup);

const icon = <span>icon</span>;

describe("Marker", () => {
  it("shows its icon and text, and is no status", () => {
    render(<Marker icon={icon}>Yesterday</Marker>);

    expect(screen.getByText("icon")).toBeDefined();
    expect(screen.getByText("Yesterday")).toBeDefined();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("is a status with a spinner in place of the icon while loading", () => {
    render(
      <Marker icon={icon} loading>
        Thinking
      </Marker>,
    );

    expect(screen.getByRole("status").textContent).toContain("Thinking");
    expect(screen.queryByText("icon")).toBeNull();
  });

  it("brings the icon back after loading", () => {
    const marker = (loading: boolean) => (
      <Marker icon={icon} loading={loading}>
        Thinking
      </Marker>
    );
    const { rerender } = render(marker(true));

    rerender(marker(false));

    expect(screen.getByText("icon")).toBeDefined();
  });

  it("shows the result in the same status element after loading", () => {
    const { rerender } = render(<Marker loading>Thinking</Marker>);
    const status = screen.getByRole("status");

    rerender(<Marker>Searched 3 files</Marker>);

    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe("Searched 3 files");
  });

  it("becomes a status when loading starts later, and stays one after it", () => {
    const { rerender } = render(<Marker>Waiting</Marker>);

    expect(screen.queryByRole("status")).toBeNull();

    rerender(<Marker loading>Thinking</Marker>);

    expect(screen.getByRole("status").textContent).toBe("Thinking");

    rerender(<Marker>Searched 3 files</Marker>);

    expect(screen.getByRole("status").textContent).toBe("Searched 3 files");
  });

  it.each(["text", "outlined", "divider"] as const)(
    "shows its text as variant %s",
    (variant) => {
      render(<Marker variant={variant}>Yesterday</Marker>);

      expect(screen.getByText("Yesterday")).toBeDefined();
    },
  );

  it("is the element of render", async () => {
    const onClick = vi.fn();
    render(
      <Marker render={<button type="button" onClick={onClick} />}>
        3 new messages
      </Marker>,
    );

    await userEvent
      .setup()
      .click(screen.getByRole("button", { name: "3 new messages" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    { loading: true, statuses: ["3 new messages"] },
    { loading: false, statuses: [] },
  ])(
    "stays a link while loading is $loading, with a status only while loading",
    ({ loading, statuses }) => {
      render(
        <Marker loading={loading} render={<a href="/messages" />}>
          3 new messages
        </Marker>,
      );

      const link = screen.getByRole("link", { name: "3 new messages" });

      expect(link.getAttribute("href")).toBe("/messages");
      expect(
        within(link)
          .queryAllByRole("status")
          .map((status) => status.textContent),
      ).toEqual(statuses);
    },
  );
});
