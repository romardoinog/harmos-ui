import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getRouter } from "./router";
import { type PageData } from "./types/page.types";
import { loadPage } from "./utils/loadPage";

// The real loader runs. A test makes a later call fail, as a request without a network does.
vi.mock("./utils/loadPage", async (importOriginal) => {
  const original = await importOriginal<typeof import("./utils/loadPage")>();
  return { loadPage: vi.fn(original.loadPage) };
});

const HOUR = 60 * 60 * 1000;

/** The address of a page of each folder. */
const ROUTES = {
  components: "/components/$slug",
  "data-table": "/data-table/$slug",
} as const;

type Folder = keyof typeof ROUTES;

/**
 * Opens an address with the options of `getRouter()`, as a browser does. Without `isServer: false`,
 * a router outside a browser ignores `navigate` and keeps no data. There is no `window` here, so it
 * also needs an origin and no scroll restoration.
 */
async function openSite(path: string) {
  const router = createRouter({
    ...getRouter().options,
    history: createMemoryHistory({ initialEntries: [path] }),
    isServer: false,
    origin: "http://localhost",
    scrollRestoration: false,
  });
  await router.load();
  return router;
}

type Site = Awaited<ReturnType<typeof openSite>>;

function goTo(router: Site, folder: Folder, slug: string): Promise<void> {
  return router.navigate({ to: ROUTES[folder], params: { slug } });
}

/** A reload in the background ends after the navigation, so give it some turns of the event loop. */
async function waitForBackgroundLoads(): Promise<void> {
  for (let step = 0; step < 20; step += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

function passOneHour(): void {
  vi.setSystemTime(Date.now() + HOUR);
}

function failNextLoad(): void {
  vi.mocked(loadPage).mockRejectedValueOnce(new Error("Failed to fetch"));
}

function countLoads(slug: string): number {
  return vi.mocked(loadPage).mock.calls.filter((call) => call[1] === slug)
    .length;
}

/** The status and the slug of the page that the router shows. */
function getShownPage(router: Site) {
  const match = router.state.matches.at(-1);
  const data = match?.loaderData as PageData | null | undefined;
  return { status: match?.status, slug: data?.doc.slug };
}

describe("the data of a page during a visit", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.mocked(loadPage).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["components" as const, "button", "checkbox"],
    ["data-table" as const, "sorting", "filtering"],
  ])(
    "shows a page of %s again without a new load, an hour after the visitor left it: %s",
    async (folder, first, second) => {
      const router = await openSite(`/${folder}/${first}`);
      await goTo(router, folder, second);
      passOneHour();
      failNextLoad();

      await goTo(router, folder, first);
      await waitForBackgroundLoads();

      expect(getShownPage(router)).toEqual({ status: "success", slug: first });
      expect(countLoads(first)).toBe(1);
    },
  );

  it("keeps the data of a page that was open for an hour before the visitor left it", async () => {
    const router = await openSite("/components/button");
    passOneHour();
    await goTo(router, "components", "checkbox");
    failNextLoad();

    await goTo(router, "components", "button");
    await waitForBackgroundLoads();

    expect(getShownPage(router)).toEqual({ status: "success", slug: "button" });
    expect(countLoads("button")).toBe(1);
  });

  it("does not load the open page again for a link to itself", async () => {
    const router = await openSite("/components/button");
    passOneHour();

    await goTo(router, "components", "button");
    await waitForBackgroundLoads();

    expect(countLoads("button")).toBe(1);
  });

  it("does not load a visited page again for the preload of a link to it", async () => {
    const router = await openSite("/components/button");
    await goTo(router, "components", "checkbox");
    passOneHour();

    await router.preloadRoute({
      to: ROUTES.components,
      params: { slug: "button" },
    });
    await waitForBackgroundLoads();

    expect(countLoads("button")).toBe(1);
  });
});
