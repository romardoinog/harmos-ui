import { type ReactNode } from "react";
import headingFont from "@fontsource-variable/google-sans-flex/files/google-sans-flex-latin-rond-normal.woff2?url";
import textFont from "@fontsource-variable/mona-sans/files/mona-sans-latin-wght-normal.woff2?url";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";

import RootNotFoundView from "../components/templates/RootNotFoundView";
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

/** Root route: the HTML document, and the frame of every page. Each page sets its own title and description. */
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, viewport-fit=cover",
      },
    ],
    links: [
      { rel: "stylesheet", href: styles },
      // The browser finds a font only after it has read the styles. These lines load the two fonts
      // of the first screen with the styles, so no text changes its font and its width after the
      // first paint.
      ...[headingFont, textFont].map((href) => ({
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href,
        crossOrigin: "anonymous" as const,
      })),
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
    scripts: [{ children: MODE_SCRIPT }],
  }),
  shellComponent: RootDocument,
  component: SiteLayout,
  notFoundComponent: RootNotFoundView,
});
