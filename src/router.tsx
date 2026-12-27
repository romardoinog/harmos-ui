import { createRouter } from "@tanstack/react-router";

import ErrorView from "./components/templates/ErrorView";
import { routeTree } from "./routeTree.gen";

/** Creates the router with the addresses of the site. The build and a test call it once per page. */
export function getRouter() {
  return createRouter({
    routeTree,
    defaultPreload: "intent",
    scrollRestoration: true,
    // Without it, a page whose code fails to load shows the screen of the router library.
    defaultErrorComponent: ErrorView,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
