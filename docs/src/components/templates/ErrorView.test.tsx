import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ErrorView from "./ErrorView";

describe("the view of a page that failed", () => {
  const html = renderToString(<ErrorView />);

  it("has its own title and a first level heading", () => {
    expect(html).toContain("<title>Page not loaded | HARMOS UI</title>");
    expect(html).toMatch(/<h1\b[^>]*>This page did not load<\/h1>/);
  });

  it("offers to load the page again", () => {
    expect(html).toMatch(/<button\b[^>]*>(<[^>]+>)*Load the page again/);
  });
});
