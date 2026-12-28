import { renderToString } from "react-dom/server";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import NoSsr from "./NoSsr";

afterEach(cleanup);

/** Puts the HTML of the server into the page, as a browser does before React starts. */
function showServerHtml(html: string) {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

describe("NoSsr on the server", () => {
  it("renders the fallback in place of the children", () => {
    const html = renderToString(
      <NoSsr fallback={<p>Loading map</p>}>
        <p>Map of the rooms</p>
      </NoSsr>,
    );

    expect(html).toBe("<p>Loading map</p>");
  });

  it("renders nothing without a fallback", () => {
    expect(renderToString(<NoSsr>Map of the rooms</NoSsr>)).toBe("");
  });

  it("does not call children that are a function", () => {
    const children = vi.fn(() => "Map of the rooms");

    renderToString(<NoSsr>{children}</NoSsr>);

    expect(children).not.toHaveBeenCalled();
  });
});

describe("NoSsr in the browser", () => {
  it.each([
    { kind: "an element", children: <p>Map of the rooms</p> },
    { kind: "a function", children: () => <p>Map of the rooms</p> },
  ])(
    "replaces the fallback of the server with children that are $kind",
    ({ children }) => {
      const app = <NoSsr fallback={<p>Loading map</p>}>{children}</NoSsr>;
      const container = showServerHtml(renderToString(app));
      expect(screen.getByText("Loading map")).toBeDefined();

      render(app, { container, hydrate: true });

      expect(screen.getByText("Map of the rooms")).toBeDefined();
      expect(screen.queryByText("Loading map")).toBeNull();
    },
  );
});
