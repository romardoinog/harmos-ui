import { type ReactNode } from "react";
import {
  createMemoryHistory,
  RouterContextProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";

import { getRouter } from "../router";

/**
 * Renders one component inside the router of the site, without the page around it. The router
 * stands at `path`, and `router.history.location` shows where a press went.
 */
export async function renderInRouter(ui: ReactNode, path = "/") {
  const router = getRouter();
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) });
  await router.load();
  render(<RouterContextProvider router={router}>{ui}</RouterContextProvider>);
  return router;
}
