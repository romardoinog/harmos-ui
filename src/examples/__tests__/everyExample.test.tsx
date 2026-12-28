import { type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { SnackbarProvider, ThemeProvider } from "@romardoinog/harmos-ui";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { SITE_THEME } from "../../constants/siteTheme";

type ExampleModule = { default?: ComponentType };

// The second pattern leaves out the test files, which are no examples.
const modules = import.meta.glob<ExampleModule>(
  ["../*/**/*.tsx", "!../**/*.test.tsx"],
  { eager: false },
);

/** Renders an example inside the providers of the root route, and inside a router for its links. */
async function renderExample(Example: ComponentType): Promise<string> {
  const root = createRootRoute({
    component: () => (
      <ThemeProvider theme={SITE_THEME}>
        <SnackbarProvider>
          <Example />
        </SnackbarProvider>
      </ThemeProvider>
    ),
  });
  const router = createRouter({
    routeTree: root,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return renderToString(<RouterProvider router={router} />);
}

describe("every example", () => {
  it("renders on the server inside the providers of the site, without an error", {
    timeout: 300_000,
  }, async () => {
    const paths = Object.keys(modules).sort();
    const failed: Array<string> = [];

    for (const path of paths) {
      try {
        const Example = (await modules[path]?.())?.default;
        if (Example == null) throw new Error("The file has no default export.");
        await renderExample(Example);
      } catch (error) {
        failed.push(`${path}: ${String(error).split("\n")[0]}`);
      }
    }

    expect(paths.length).toBeGreaterThan(600);
    expect(failed).toEqual([]);
  });
});
