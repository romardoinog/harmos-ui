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

import GuideText from "./GuideText";

/**
 * Renders a guide in a router with the base path `/base`. Only a link of the router gets that
 * path in front, so the HTML tells it from a plain link.
 */
async function render(text: string, folder?: string): Promise<string> {
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => (
      <SnackbarProvider>
        <GuideText text={text} folder={folder} />
      </SnackbarProvider>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute]),
    basepath: "/base",
    history: createMemoryHistory({ initialEntries: ["/base/"] }),
  });
  await router.load();
  return renderToString(<RouterProvider router={router} />).replaceAll(
    "<!-- -->",
    "",
  );
}

describe("a link in a guide", () => {
  it.each([
    [
      "a page of the site opens through the router",
      "/guides/theme",
      "/base/guides/theme",
    ],
    [
      "a Markdown file loads in the browser",
      "/components/button.md",
      "/components/button.md",
    ],
    [
      "another site loads in the browser",
      "https://example.com/a",
      "https://example.com/a",
    ],
  ])("to %s", async (_, url, href) => {
    expect(await render(`[the link](${url})`)).toContain(`href="${href}"`);
  });

  it("to a file beside the guide leads to the folder of the guide", async () => {
    const html = await render("[examples](./EXAMPLES.md)", "/harmos-ui");

    expect(html).toContain('href="/harmos-ui/EXAMPLES.md"');
  });

  it("with a script address loses the address", async () => {
    const html = await render("[bad](javascript:alert(1))");

    expect(html).toContain("bad");
    expect(html).not.toContain("javascript:");
  });
});

describe("the parts of a guide", () => {
  it("give each heading the id that the table of contents links to", async () => {
    const html = await render("## Set the `theme` prop\n\n### Dark mode");

    expect(html).toMatch(/<h2\b[^>]*\bid="set-the-theme-prop"/);
    expect(html).toMatch(/<h3\b[^>]*\bid="dark-mode"/);
  });

  it.each([
    ["##", "h2"],
    ["###", "h3"],
  ])(
    "keep inline code as code in a %s heading, with the other words in Title Case",
    async (marks, tag) => {
      const html = await render(`${marks} Set the \`theme\` prop`);

      const heading = html.match(
        new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)</${tag}>`),
      );
      const attributes = heading?.[1] ?? "";
      const content = heading?.[2] ?? "";

      expect(content).toMatch(/<code\b[^>]*>theme<\/code>/);
      expect(content.replace(/<[^>]+>/g, "")).toBe("Set the theme Prop");
      expect(attributes).toContain('id="set-the-theme-prop"');
    },
  );

  it("colour a code block by its language, and give it a copy button", async () => {
    const html = await render("```tsx\nconst a = 1;\n```");

    expect(html).toMatch(/<pre\b/);
    expect(html).toContain(">const</span>");
    expect(html).toContain('aria-label="Copy the code"');
  });

  it("leave a code block without a language plain", async () => {
    const html = await render("```\nconst a = 1;\n```");

    expect(html).toContain(">const a = 1;</span>");
  });
});
