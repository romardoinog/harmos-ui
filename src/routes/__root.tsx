import { type ReactNode } from "react";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import NotFoundView from "../components/templates/NotFoundView";
import SiteLayout from "../components/templates/SiteLayout";
import { MODE_SCRIPT } from "../constants/colorMode";
import styles from "../styles.css?url";

const RootDocument = ({ children }: { children: ReactNode }) => (
  // The script of the colour mode sets `data-theme` on this element before React reads the document.
  <html lang="en" suppressHydrationWarning>
    <head>
      <HeadContent />
    </head>
    <body>
      {children}
      <Scripts />
    </body>
  </html>
);

/** Root route: the HTML document, and the frame of every page. Each page sets its own title. */
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
      {
        name: "description",
        content:
          "The documentation of Harmos UI, a design system for React, built on Base UI and Tailwind CSS.",
      },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
    scripts: [{ children: MODE_SCRIPT }],
  }),
  shellComponent: RootDocument,
  component: SiteLayout,
  notFoundComponent: NotFoundView,
});
