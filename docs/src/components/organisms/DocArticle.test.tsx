// @vitest-environment happy-dom
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { loadPage } from "../../utils/loadPage";
import ErrorView from "../templates/ErrorView";
import DocArticle from "./DocArticle";

// The `import()` of `LazyGuideText` rejects, as it does when the browser cannot load the file. The
// component keeps the result of its first load, so this file has no test that loads the real one.
vi.mock("./GuideText", () => {
  throw new Error("GuideText did not load");
});

afterEach(cleanup);

/**
 * Renders the article as the page of a route that has the error view of the site, so an error
 * that no part of the article catches shows that view.
 */
async function renderArticle() {
  const page = await loadPage("data-table", "data-source");
  if (page == null) throw new Error("The data source page has no data");
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => (
      <SnackbarProvider>
        <DocArticle
          page={page}
          folder={`data-table/${page.doc.slug}`}
          kind="dataTable"
        />
      </SnackbarProvider>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
    defaultErrorComponent: ErrorView,
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return page;
}

describe("an article whose longer text fails to load", () => {
  it("shows the message in place of the text and keeps the examples and the API", async () => {
    const page = await renderArticle();

    expect(await screen.findByText("This text did not load")).toBeDefined();
    expect(document.getElementById("server-contract")).toBeNull();

    expect(page.doc.examples.length).toBeGreaterThan(0);
    for (const { file } of page.doc.examples) {
      expect(document.getElementById(file)?.querySelector("h2")).toBeTruthy();
    }

    expect(
      screen.getByRole("heading", { level: 2, name: "API Reference" }),
    ).toBeDefined();
    expect(page.api.tables.length).toBeGreaterThan(0);
    for (const { id } of page.api.tables) {
      expect(document.getElementById(id)).not.toBeNull();
    }

    expect(
      screen.queryByRole("heading", { name: "This page did not load" }),
    ).toBeNull();
  });
});
