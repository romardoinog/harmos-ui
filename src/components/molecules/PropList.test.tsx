import { type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { type ApiProp, type PageLink } from "../../types/api.types";
import PropList from "./PropList";

/** The links need a router, so the list renders as the only page of one. */
async function render(node: ReactNode): Promise<string> {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => node,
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

function getProp(name: string, values: Partial<ApiProp> = {}): ApiProp {
  return {
    name,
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
        owner="Modal"
        props={[getProp("open", { isRequired: true })]}
      />,
    );

    expect(html).toContain('id="api-Modal-open"');
    expect(getText(html)).toContain("Required");
  });

  it("does not mark an optional prop, and shows no default or page without one", async () => {
    const text = getText(
      await render(
        <PropList id="api-Button" owner="Button" props={[getProp("size")]} />,
      ),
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
      <PropList id="api-Button" owner="Button" props={[prop]}>
        <p>After the rows</p>
      </PropList>,
    );

    expect(getText(html)).toContain("number");
    expect(getText(html)).toContain("Default: 4");
    expect(getText(html)).toMatch(/Set rows too\..*After the rows/);
  });

  it("lets a long name break only between its words", async () => {
    const html = await render(
      <PropList id="x" owner="Button" props={[getProp("onRowClick")]} />,
    );

    expect(html).toContain("on<wbr/>Row<wbr/>Click");
  });

  it("shows a note only on the row of its name", async () => {
    const text = getText(
      await render(
        <PropList
          id="x"
          owner="TextField"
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
      "Undo and redo",
    ],
    [
      "its own page before the one of its group",
      "history.add",
      "/data-table/control",
      "Control",
    ],
  ])("links a name to %s", async (_, name, href, title) => {
    const pages = new Map<string, PageLink>([
      ["filterModel", { slug: "filtering", title: "Filtering" }],
      ["history", { slug: "undo-redo", title: "Undo and redo" }],
      ["history.add", { slug: "control", title: "Control" }],
    ]);

    const html = await render(
      <PropList
        id="x"
        owner="DataTableApi"
        props={[getProp(name)]}
        pages={pages}
      />,
    );

    expect(html).toContain(`href="${href}"`);
    expect(getText(html)).toContain(`Page: ${title}`);
  });
});
