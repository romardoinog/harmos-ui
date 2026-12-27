import { SnackbarProvider, ThemeProvider } from "@romardoinog/harmos-ui";
import { Outlet } from "@tanstack/react-router";

import { SITE_THEME } from "../../constants/siteTheme";
import SiteHeader from "../organisms/SiteHeader";

/** The frame of every page: the theme of the site and the app bar. */
export default function SiteLayout() {
  return (
    <ThemeProvider theme={SITE_THEME}>
      <SnackbarProvider>
        <SiteHeader />
        <Outlet />
      </SnackbarProvider>
    </ThemeProvider>
  );
}
