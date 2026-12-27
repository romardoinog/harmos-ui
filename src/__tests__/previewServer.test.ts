import { type PreviewServer, preview } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG_FILE = fileURLToPath(
  new URL("../../static.config.ts", import.meta.url),
);
const NOT_FOUND_PAGE = "<h1>This page does not exist</h1>";
/** The files of a small build without `404.html`. */
const PAGE_FILES: Readonly<Record<string, string>> = {
  "index.html": "home page",
  "components/index.html": "components page",
  "components/button/index.html": "button page",
  "llms.txt": "guide for agents",
};
/** The files of a small build, as `bun run build` writes them into `dist/client`. */
const BUILD_FILES: Readonly<Record<string, string>> = {
  ...PAGE_FILES,
  "404.html": NOT_FOUND_PAGE,
};

/** Writes the files into `dist/client` of a new temp folder and returns that folder. */
function writeBuild(files: Readonly<Record<string, string>>): string {
  const folder = mkdtempSync(join(tmpdir(), "preview-server-"));
  for (const [name, content] of Object.entries(files)) {
    const file = join(folder, "dist/client", name);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return folder;
}

/** Starts the preview server of the repo for the build in `root`. */
async function startServer(root: string) {
  const server = await preview({
    configFile: CONFIG_FILE,
    root,
    logLevel: "silent",
    // Port 0: the system picks a free port.
    preview: { port: 0, host: "127.0.0.1" },
  });
  const address = server.httpServer.address();
  if (address === null || typeof address === "string") {
    throw new Error("The preview server has no port");
  }
  return { server, port: address.port };
}

async function stopServer(
  server: PreviewServer | null,
  folder: string | null,
): Promise<void> {
  await server?.close();
  if (folder != null) rmSync(folder, { recursive: true, force: true });
}

interface RawAnswer {
  status: number | null;
  location: string | null;
  body: string;
}

/** Sends the path as written, because `fetch` resolves `..` before it sends. */
function getRaw(port: number, path: string): Promise<RawAnswer> {
  return new Promise((resolve, reject) => {
    const options = { host: "127.0.0.1", port, path, agent: false };
    const sent = request(options, (response) => {
      let body = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => {
        body += chunk;
      });
      response.on("error", reject);
      response.on("end", () => {
        const status = response.statusCode ?? null;
        const location = response.headers.location ?? null;
        resolve({ status, location, body });
      });
    });
    sent.on("error", reject);
    sent.end();
  });
}

let fixtureFolder: string | null = null;
let server: PreviewServer | null = null;
let port = 0;
let origin = "";

beforeAll(async () => {
  fixtureFolder = writeBuild(BUILD_FILES);
  ({ server, port } = await startServer(fixtureFolder));
  origin = `http://127.0.0.1:${port}`;
});

afterAll(async () => {
  await stopServer(server, fixtureFolder);
});

describe("the preview server", () => {
  it.each([
    { address: "an unknown address", path: "/no-such-page" },
    {
      address: "an unknown address below a real folder",
      path: "/components/no-such-page/",
    },
    { address: "a path that starts with two slashes", path: "//components" },
  ])(
    "answers $address with the not-found page of the site",
    async ({ path }) => {
      const response = await fetch(`${origin}${path}`, { redirect: "manual" });

      expect(response.status).toBe(404);
      expect(await response.text()).toBe(NOT_FOUND_PAGE);
      expect(response.headers.get("content-type")).toContain("text/html");
      expect(response.headers.get("location")).toBeNull();
    },
  );

  it.each([
    { address: "a query", path: "/no-such-page?a=1" },
    { address: "the name of an HTML file", path: "/no-such-page.html" },
  ])(
    "answers an unknown address with $address with the not-found page",
    async ({ path }) => {
      const response = await fetch(`${origin}${path}`, { redirect: "manual" });

      expect(response.status).toBe(404);
      expect(await response.text()).toBe(NOT_FOUND_PAGE);
    },
  );

  it.each([
    { address: "a path with `..`", path: "/x/../components" },
    { address: "two slashes and a query", path: "//components?a=1" },
  ])("gives no redirect to $address", async ({ path }) => {
    const answer = await getRaw(port, path);

    expect(answer.status).toBe(404);
    expect(answer.body).toBe(NOT_FOUND_PAGE);
    expect(answer.location).toBeNull();
  });
});

describe("the preview server with a page or a file", () => {
  it.each([
    { path: "/components/button", location: "/components/button/" },
    { path: "/components?a=1", location: "/components/?a=1" },
  ])("sends $path to $location", async ({ path, location }) => {
    const response = await fetch(`${origin}${path}`, { redirect: "manual" });

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(location);
  });

  it.each([
    { path: "/components/button/", body: "button page" },
    { path: "/", body: "home page" },
    { path: "/llms.txt", body: "guide for agents" },
    { path: "/404.html", body: NOT_FOUND_PAGE },
  ])("answers $path with its file", async ({ path, body }) => {
    const response = await fetch(`${origin}${path}`, { redirect: "manual" });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(body);
  });
});

describe("the preview server of a build without `404.html`", () => {
  let folder: string | null = null;
  let bareServer: PreviewServer | null = null;
  let bareOrigin = "";

  beforeAll(async () => {
    folder = writeBuild(PAGE_FILES);
    const started = await startServer(folder);
    bareServer = started.server;
    bareOrigin = `http://127.0.0.1:${started.port}`;
  });

  afterAll(async () => {
    await stopServer(bareServer, folder);
  });

  it("answers an unknown address with an empty 404", async () => {
    const url = `${bareOrigin}/no-such-page`;
    const response = await fetch(url, { redirect: "manual" });

    expect(response.status).toBe(404);
    expect(await response.text()).toBe("");
  });
});
