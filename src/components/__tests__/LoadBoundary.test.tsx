import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import LoadBoundary from "../molecules/LoadBoundary";

const TITLE = "This example did not load";

/** The server renderer never calls an error boundary, so the test sets the state by hand. */
function renderFailed(title: string = TITLE): string {
  const boundary = new LoadBoundary({
    title,
    children: <p>The child</p>,
  });
  boundary.state = LoadBoundary.getDerivedStateFromError();
  return renderToString(boundary.render());
}

describe("LoadBoundary", () => {
  it("an error leads to the state that shows the message", () => {
    expect(LoadBoundary.getDerivedStateFromError()).toEqual({ hasError: true });
  });

  it("shows the title that it got in place of the children after an error", () => {
    const html = renderFailed();

    expect(html).toContain(TITLE);
    expect(html).not.toContain("The child");
  });

  it("shows another title when it gets another title", () => {
    expect(renderFailed("The code did not load")).toContain(
      "The code did not load",
    );
  });

  it("shows the button that loads the page again after an error", () => {
    const buttons = Array.from(
      renderFailed().matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g),
      (match) => (match[1] ?? "").replace(/<[^>]+>/g, ""),
    );

    expect(buttons).toEqual(["Load the page again"]);
  });

  it("renders its children when there is no error", () => {
    const children = <p>The child</p>;
    const boundary = new LoadBoundary({ title: TITLE, children });

    expect(boundary.render()).toBe(children);
    expect(renderToString(boundary.render())).toBe("<p>The child</p>");
    expect(renderToString(boundary.render())).not.toContain(TITLE);
  });
});
