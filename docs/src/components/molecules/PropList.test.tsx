import { type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { type PageLink } from "../../types/api.types";
import { type ApiRow } from "../../types/page.types";
import PropList from "./PropList";

/** The links need a router, so the list renders as the only page of one. */
async function render(node: ReactNode): Promise<string> {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <SnackbarProvider>{node}</SnackbarProvider>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return renderToString(<RouterProvider router={router} />).replaceAll(
    "<!-- -->",
    "",
  );
}

function getText(html: string): string {
  return html.replace(/<[^>]+>/g, "");
}

function getProp(name: string, values: Partial<ApiRow> = {}): ApiRow {
  return {
    name,
    label: name,
    type: "string",
    isRequired: false,
    defaultValue: null,
    description: "",
    ...values,
  };
}

describe("a list of props", () => {
  it("marks a required prop", async () => {
    const html = await render(
      <PropList
        id="api-Modal"
        props={[getProp("open", { isRequired: true })]}
      />,
    );

    expect(html).toContain('id="api-Modal-open"');
    expect(getText(html)).toContain("Required");
  });

  it("does not mark an optional prop, and shows no default or page without one", async () => {
    const text = getText(
      await render(<PropList id="api-Button" props={[getProp("size")]} />),
    );

    expect(text).not.toContain("Required");
    expect(text).not.toContain("Default:");
    expect(text).not.toContain("Page:");
  });

  it("shows the type, the default and the description, then its children", async () => {
    const prop = getProp("size", {
      type: "number",
      defaultValue: "4",
      description: "Set `rows` too.",
    });

    const html = await render(
      <PropList id="api-Button" props={[prop]}>
        <p>After the rows</p>
      </PropList>,
    );

    expect(getText(html)).toContain("number");
    expect(getText(html)).toContain("Default: 4");
    expect(getText(html)).toMatch(/Set rows too\..*After the rows/);
  });

  it("lets a long name break only between its words", async () => {
    const html = await render(
      <PropList id="x" props={[getProp("onRowClick")]} />,
    );

    expect(html).toContain("on<wbr/>Row<wbr/>Click");
  });

  it("shows a note only on the row of its name", async () => {
    const text = getText(
      await render(
        <PropList
          id="x"
          props={[getProp("minRows"), getProp("label")]}
          notes={new Map([["minRows", "Only with `multiline`."]])}
        />,
      ),
    );

    expect(text.split("Only with multiline.")).toHaveLength(2);
    expect(text.indexOf("Only with multiline.")).toBeLessThan(
      text.indexOf("label"),
    );
  });

  it.each([
    ["its own page", "filterModel", "/data-table/filtering", "Filtering"],
    [
      "the page of its group",
      "history.undo",
      "/data-table/undo-redo",
      "Undo and Redo",
    ],
    [
      "its own page before the one of its group",
      "history.add",
      "/data-table/control",
      "Control",
    ],
  ])("links a name to %s", async (_, name, href, title) => {
    const pages: Record<string, PageLink> = {
      filterModel: { slug: "filtering", title: "Filtering" },
      history: { slug: "undo-redo", title: "Undo and redo" },
      "history.add": { slug: "control", title: "Control" },
    };

    const html = await render(
      <PropList id="x" props={[getProp(name)]} pages={pages} />,
    );

    expect(html).toContain(`href="${href}"`);
    expect(getText(html)).toContain(`Page: ${title}`);
  });

  it("shows the label of a row, and keeps its name in the id and in the page lookup", async () => {
    const html = await render(
      <PropList
        id="api-SortItem"
        props={[getProp("sort", { label: "sort?" })]}
        pages={{ sort: { slug: "sorting", title: "Sorting" } }}
      />,
    );

    expect(getText(html)).toContain("sort?");
    expect(html).toContain('id="api-SortItem-sort"');
    expect(getText(html)).toContain("Page: Sorting");
  });

  it("shows no page for a name that the pages do not hold", async () => {
    const text = getText(
      await render(
        <PropList
          id="x"
          props={[getProp("history.undo")]}
          pages={{ filterModel: { slug: "filtering", title: "Filtering" } }}
        />,
      ),
    );

    expect(text).not.toContain("Page:");
  });
});
