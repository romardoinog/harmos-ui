import { renderToString } from "react-dom/server";
import { SnackbarProvider } from "@romardoinog/harmos-ui";
import {
  createMemoryHistory,
  RouterContextProvider,
} from "@tanstack/react-router";
import { Window } from "happy-dom";
import { describe, expect, it } from "vitest";

import ApiSection from "../components/organisms/ApiSection";
import { getRouter } from "../router";
import { type PageComponent } from "../types/page.types";
import { renderPage } from "./renderPage";

const LABEL = "Built with:";

/** Parses the body of an HTML string. The tests stay in the `node` environment. */
const parseBody = (html: string) => {
  const { body } = new Window().document;
  body.innerHTML = html.match(/<body\b[^>]*>([\s\S]*)<\/body>/)?.[1] ?? html;
  return body;
};

/** Renders one API section inside the router of the site, without the page around it. */
const renderSection = async (builtWith: PageComponent["builtWith"]) => {
  const component: PageComponent = {
    name: "Sample",
    description: "A sample component.",
    packageName: "@romardoinog/harmos-ui",
    props: [],
    elements: [],
    parts: [],
    looks: [],
    themeName: null,
    builtWith,
  };
  const router = getRouter();
  router.update({ history: createMemoryHistory({ initialEntries: ["/"] }) });
  await router.load();
  return parseBody(
    renderToString(
      <RouterContextProvider router={router}>
        <SnackbarProvider>
          <ApiSection component={component} />
        </SnackbarProvider>
      </RouterContextProvider>,
    ),
  );
};

describe("the Built with line of an API section", () => {
  it.each([
    [
      "/components/date-picker",
      "DatePicker",
      "Calendar",
      "/components/calendar#api-Calendar",
    ],
    ["/components/speed-dial", "SpeedDial", "Fab", "/components/fab#api-Fab"],
  ])("on %s links the %s section to %s", async (path, owner, name, href) => {
    const body = parseBody(await renderPage(path));
    const section = body.querySelector(`[id="api-${owner}"]`);

    expect(section).not.toBeNull();
    expect(section?.textContent).toContain(LABEL);
    const link = section?.querySelector(`a[href="${href}"]`);
    expect(link?.textContent).toBe(name);
  });

  it("on /components/card is in the Card section and not in the CardContent section", async () => {
    const body = parseBody(await renderPage("/components/card"));
    const card = body.querySelector('[id="api-Card"]');
    const content = body.querySelector('[id="api-CardContent"]');

    expect(card).not.toBeNull();
    expect(card?.textContent).toContain(LABEL);
    const link = card?.querySelector('a[href="/components/paper#api-Paper"]');
    expect(link?.textContent).toBe("Paper");
    expect(content).not.toBeNull();
    expect(content?.textContent).not.toContain(LABEL);
  });

  it("is shown only for a component that has something to list", async () => {
    const listed = await renderSection([
      { name: "Calendar", href: "/components/calendar#api-Calendar" },
    ]);
    expect(listed.textContent).toContain(LABEL);

    const empty = await renderSection([]);
    expect(empty.textContent).toContain("A sample component.");
    expect(empty.textContent).not.toContain(LABEL);
  });
});
