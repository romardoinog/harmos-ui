import { type ReactElement, useState } from "react";
import {
  AppBar,
  Button,
  Drawer,
  IconButton,
  Toolbar,
} from "@romardoinog/harmos-ui";
import { Link, useMatches } from "@tanstack/react-router";

import { HEADER_ICON_BUTTON } from "../../constants/headerButton";
import useColorMode from "../../hooks/useColorMode";
import useIsUnknownPath from "../../hooks/useIsUnknownPath";
import useNavGroups from "../../hooks/useNavGroups";
import { getPageLink } from "../../utils/getPageLink";
import { showActiveEntry } from "../../utils/showActiveEntry";
import Logo from "../atoms/Logo";
import NavMenu from "./NavMenu";
import SearchDialog from "./SearchDialog";

import { Menu, Moon, Sun } from "lucide-react";

/** Scrolls the drawer to the open page. React calls it when the menu mounts, which is each time the drawer opens. */
function showEntryInDrawer(menu: HTMLDivElement | null) {
  // The parent is the content box of the `Drawer`, which scrolls and takes no ref.
  const content = menu?.parentElement ?? null;
  if (content != null) showActiveEntry(content);
}

function PhoneMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const navGroups = useNavGroups();
  return (
    <>
      <IconButton
        aria-label="Open the menu"
        size="small"
        onClick={() => setIsOpen(true)}
        className={`${HEADER_ICON_BUTTON} lg:hidden`}
      >
        <Menu />
      </IconButton>
      <Drawer
        aria-label="Menu"
        open={isOpen}
        onClose={() => setIsOpen(false)}
        // The content of a drawer has no padding, so the menu would touch its edges.
        classes={{ content: "px-1.5 py-3" }}
      >
        <div ref={showEntryInDrawer}>
          <NavMenu {...navGroups} onNavigate={() => setIsOpen(false)} />
        </div>
      </Drawer>
    </>
  );
}

interface HeaderLink {
  title: string;
  /** The address of every page in this part of the site starts with one of these. */
  paths: ReadonlyArray<string>;
  link: ReactElement;
}

/** The links to the parts of the site. */
const HEADER_LINKS: ReadonlyArray<HeaderLink> = [
  {
    title: "Guides",
    paths: ["/guides"],
    // The guides have no overview, so the link opens the first one.
    link: (
      <Link
        {...getPageLink("guide", "installation")}
        activeOptions={{ exact: true }}
      />
    ),
  },
  {
    title: "Components",
    paths: ["/components"],
    link: <Link to="/components" activeOptions={{ exact: true }} />,
  },
  {
    title: "Data table",
    paths: ["/data-table"],
    link: <Link to="/data-table" activeOptions={{ exact: true }} />,
  },
];

function HeaderLinks() {
  const isUnknown = useIsUnknownPath();
  const openPath = useMatches({
    select: (matches) => matches.at(-1)?.fullPath ?? "",
  });
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {HEADER_LINKS.map(({ title, paths, link }) => {
        const isActive =
          !isUnknown && paths.some((path) => openPath.startsWith(path));
        return (
          <Button
            key={title}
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

/** The app bar: the menu on a phone, the link to the home page, the links, the search and dark mode. */
export default function SiteHeader() {
  const { isDark, toggle } = useColorMode();
  return (
    <AppBar>
      <Toolbar>
        <PhoneMenu />
        <Link
          to="/"
          // On the narrowest phones, the smaller text leaves room for the search and the switch.
          className="flex items-center gap-2 rounded-lg font-semibold whitespace-nowrap max-[22.5rem]:text-sm pointer-coarse:py-2"
        >
          {/* The background is the one of the light and dark switch under a mouse. */}
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10">
            <Logo className="size-3.5" />
          </span>
          HARMOS UI
        </Link>
        <HeaderLinks />
        <div className="ms-auto flex items-center gap-2">
          <SearchDialog />
          <IconButton
            aria-label={isDark ? "Use light mode" : "Use dark mode"}
            size="small"
            onClick={toggle}
            className={HEADER_ICON_BUTTON}
          >
            {isDark ? <Sun /> : <Moon />}
          </IconButton>
        </div>
      </Toolbar>
    </AppBar>
  );
}
