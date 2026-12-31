import {
  Button,
  SnackbarProvider,
  ThemeProvider,
  Typography,
} from "@romardoinog/harmos-ui";
import { Outlet } from "@tanstack/react-router";

import { SITE_THEME } from "../../constants/siteTheme";
import { SKIP_TARGET } from "../../constants/skipTarget";
import { PACKAGE_VERSIONS } from "../../constants/versions";
import SiteHeader from "../organisms/SiteHeader";

/** The versions that the site documents, as the footer shows them. */
const VERSION_LINE = `HARMOS UI ${PACKAGE_VERSIONS["harmos-ui"]} · Data table ${PACKAGE_VERSIONS["harmos-ui-data-table"]}`;

/** The frame of every page: the theme of the site, the skip link, the app bar, and the footer with the copyright and the versions. */
export default function SiteLayout() {
  return (
    <ThemeProvider theme={SITE_THEME}>
      <SnackbarProvider>
        <Button
          variant="contained"
          // A plain link and not the one of the router, because the browser then moves the focus to the target.
          href={`#${SKIP_TARGET.id}`}
          // `not-sr-only` also resets the position and the padding, so both come back on focus.
          // The app bar has `z-30`.
          className="sr-only fixed start-4 top-3 z-40 focus-visible:not-sr-only focus-visible:fixed focus-visible:px-4 focus-visible:py-1.5"
        >
          Skip to content
        </Button>
        <SiteHeader />
        <Outlet />
        {/* The height is a setting in `styles.css`, because `NotFoundView` takes it off the height of the screen. */}
        <footer className="flex min-h-(--site-footer-height) flex-col items-center justify-center border-t border-line px-4 py-6 text-center sm:px-6">
          <Typography variant="body2" color="muted">
            Copyright © 2026 Romar George Doinog. All rights reserved.
          </Typography>
          <Typography variant="body2" color="muted">
            {VERSION_LINE}
          </Typography>
        </footer>
      </SnackbarProvider>
    </ThemeProvider>
  );
}
