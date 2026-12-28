import { renderToString } from "react-dom/server";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";

import { COMPONENT_DOCS } from "../content/componentDocs";
import { DATA_TABLE_DOCS } from "../content/dataTableDocs";
import { GUIDE_DOCS } from "../content/guideDocs";
import { getRouter } from "../router";

/** Renders one address to an HTML string without a browser, as the build does. */
export async function renderPage(path: string): Promise<string> {
  const router = getRouter();
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) });
  await router.load();
  return renderToString(<RouterProvider router={router} />);
}

/** Every address that the head and the headings tests check. */
export const PAGE_ADDRESSES: ReadonlyArray<string> = Array.from(
  new Set([
    "/",
    "/components",
    "/data-table",
    "/data-table/agent-guide",
    ...GUIDE_DOCS.map(({ slug }) => `/guides/${slug}`),
    ...COMPONENT_DOCS.map(({ slug }) => `/components/${slug}`),
    ...DATA_TABLE_DOCS.map(({ slug }) => `/data-table/${slug}`),
  ]),
);

/** Renders every address of `PAGE_ADDRESSES`, one after the other, and returns the HTML by address. */
export async function renderAllPages(): Promise<ReadonlyMap<string, string>> {
  const pages = new Map<string, string>();
  for (const address of PAGE_ADDRESSES) {
    pages.set(address, await renderPage(address));
  }
  return pages;
}
