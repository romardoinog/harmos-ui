import {
  BottomNavigation,
  BottomNavigationAction,
} from "@romardoinog/harmos-ui";
import { Link, useLocation } from "@tanstack/react-router";

import { House, PanelBottom, PanelTop } from "lucide-react";

export default function RouterLinks() {
  const { pathname } = useLocation();
  return (
    <BottomNavigation
      aria-label="Pages of this site"
      position="static"
      value={pathname}
      className="w-full max-w-sm"
    >
      <BottomNavigationAction
        value="/"
        label="Start"
        icon={<House />}
        render={<Link to="/" activeOptions={{ exact: true }} />}
      />
      <BottomNavigationAction
        value="/components/bottom-navigation"
        label="This page"
        icon={<PanelBottom />}
        render={
          <Link to="/components/$slug" params={{ slug: "bottom-navigation" }} />
        }
      />
      <BottomNavigationAction
        value="/components/tabs"
        label="Tabs"
        icon={<PanelTop />}
        render={<Link to="/components/$slug" params={{ slug: "tabs" }} />}
      />
    </BottomNavigation>
  );
}
