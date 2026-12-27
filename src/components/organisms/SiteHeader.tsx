import { useState } from "react";
import { AppBar, Drawer, IconButton, Toolbar } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import useColorMode from "../../hooks/useColorMode";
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

/** The app bar: the menu on a phone, the logo, the choice of the package, the search and dark mode. */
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
