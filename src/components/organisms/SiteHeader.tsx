import { useState } from "react";
import {
  AppBar,
  Button,
  Drawer,
  IconButton,
  Toolbar,
} from "@romardoinog/harmos-ui";
import { Link, useMatches } from "@tanstack/react-router";

import useColorMode from "../../hooks/useColorMode";
import { getPageLink } from "../../utils/getPageLink";
import Logo from "../atoms/Logo";
import NavMenu, { useNavGroups } from "./NavMenu";
import PackageMenu from "./PackageMenu";
import SearchDialog from "./SearchDialog";

import { Menu, Moon, Sun } from "lucide-react";

function PhoneMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const navGroups = useNavGroups();
  return (
    <>
      <IconButton
        aria-label="Open the menu"
        edge="start"
        size="small"
        onClick={() => setIsOpen(true)}
        className="lg:hidden"
      >
        <Menu />
      </IconButton>
      <Drawer aria-label="Menu" open={isOpen} onClose={() => setIsOpen(false)}>
        <NavMenu {...navGroups} onNavigate={() => setIsOpen(false)} />
      </Drawer>
    </>
  );
}

/** The links to the parts of the site. `path` starts the address of every page in a part. */
const HEADER_LINKS = [
  {
    title: "Components",
    path: "/components",
    link: <Link to="/components" activeOptions={{ exact: true }} />,
  },
  {
    title: "Data table",
    path: "/data-table",
    link: <Link to="/data-table" activeOptions={{ exact: true }} />,
  },
  {
    title: "Guides",
    path: "/guides",
    // The guides have no overview, so the link opens the first one.
    link: (
      <Link
        {...getPageLink("guide", "installation")}
        activeOptions={{ exact: true }}
      />
    ),
  },
] as const;

function HeaderLinks() {
  const openPath = useMatches({
    select: (matches) => {
      // The router sets `_notFound` on the root match when no route has the address. The build
      // writes one `404.html` for every such address, so the page must not follow the address.
      if (matches[0]?._notFound === true) return "";
      return matches.at(-1)?.fullPath ?? "";
    },
  });
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {HEADER_LINKS.map(({ title, path, link }) => {
        const isActive = openPath.startsWith(path);
        return (
          <Button
            key={path}
            color="secondary"
            size="small"
            // "true" marks the open part of the site. On the page of the link itself, the router sets "page".
            aria-current={isActive ? "true" : undefined}
            className={isActive ? "bg-ink/6" : "text-muted"}
            render={link}
          >
            {title}
          </Button>
        );
      })}
    </nav>
  );
}

/** The app bar: the menu on a phone, the logo, the package, the links, the search and dark mode. */
export default function SiteHeader() {
  const { isDark, toggle } = useColorMode();
  return (
    <AppBar>
      <Toolbar>
        <PhoneMenu />
        <div className="flex items-center gap-1">
          <Link
            to="/"
            aria-label="Harmos UI, home page"
            className="rounded-lg pointer-coarse:p-2"
          >
            {/* The background is the one of the light and dark switch under a mouse. */}
            <span className="grid size-7 place-items-center rounded-lg bg-ink/10">
              <Logo className="size-3.5" />
            </span>
          </Link>
          <PackageMenu />
        </div>
        <HeaderLinks />
        <div className="ms-auto flex items-center gap-1 sm:gap-2">
          <SearchDialog />
          <IconButton
            aria-label={isDark ? "Use light mode" : "Use dark mode"}
            size="small"
            onClick={toggle}
          >
            {isDark ? <Sun /> : <Moon />}
          </IconButton>
        </div>
      </Toolbar>
    </AppBar>
  );
}
