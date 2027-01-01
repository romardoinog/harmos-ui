import { useState } from "react";
import {
  AppBar,
  Drawer,
  DrawerClose,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
} from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { HEADER_ICON_BUTTON } from "../../constants/headerButton";
import { REPOSITORY } from "../../constants/site";
import useColorMode from "../../hooks/useColorMode";
import useNavGroups from "../../hooks/useNavGroups";
import { showActiveEntry } from "../../utils/showActiveEntry";
import GitHubIcon from "../atoms/GitHubIcon";
import Logo from "../atoms/Logo";
import NavMenu from "./NavMenu";
import SearchDialog from "./SearchDialog";

import { Menu, Moon, Sun, X } from "lucide-react";

/** Scrolls the drawer to the open page. React calls it when the menu mounts, which is each time the drawer opens. */
function showEntryInDrawer(scrollBox: HTMLDivElement | null) {
  if (scrollBox != null) showActiveEntry(scrollBox);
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
        // The menu scrolls in its own box, so the close button stays in view.
        classes={{ content: "flex flex-col overflow-hidden" }}
      >
        <div className="flex justify-end px-3 py-2">
          <DrawerClose
            render={
              <IconButton
                aria-label="Close the menu"
                size="small"
                className={HEADER_ICON_BUTTON}
              />
            }
          >
            <X />
          </DrawerClose>
        </div>
        <div
          ref={showEntryInDrawer}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1.5 pb-3"
        >
          <NavMenu {...navGroups} onNavigate={() => setIsOpen(false)} />
        </div>
        {/* Below the box that scrolls, so the link stays in view like the close button. */}
        <div className="border-t border-line px-3 py-2">
          <MenuGitHubLink />
        </div>
      </Drawer>
    </>
  );
}

/** The link to the repository on GitHub, as an icon in the app bar. */
const GitHubLink = () => {
  return (
    <IconButton
      aria-label={`Open ${REPOSITORY.name} on GitHub`}
      size="small"
      render={<a href={REPOSITORY.href} />}
      // On the narrowest phones, the bar has no room for a third button on this side. The menu has the link there.
      className={`${HEADER_ICON_BUTTON} max-[22.5rem]:hidden`}
    >
      <GitHubIcon />
    </IconButton>
  );
};

/** The same link as an item of the phone menu, so the narrowest phones have it too. */
const MenuGitHubLink = () => {
  return (
    <ListItemButton dense render={<a href={REPOSITORY.href} />}>
      <ListItemIcon>
        <GitHubIcon />
      </ListItemIcon>
      <ListItemText
        primary={`${REPOSITORY.name} on GitHub`}
        // As in `NavMenu`: on the narrowest phones the text is longer than the menu, and a cut text does not name GitHub.
        classes={{ primary: "whitespace-normal wrap-anywhere" }}
      />
    </ListItemButton>
  );
};

/** The app bar: the menu on a phone, the link to the home page, the search, the link to GitHub and dark mode. */
export default function SiteHeader() {
  const { isDark, toggle } = useColorMode();
  return (
    <AppBar>
      <Toolbar>
        <PhoneMenu />
        <Link
          to="/"
          // On the narrowest phones, the smaller text leaves room for the search and the switch.
          // `text-accent` is cobalt, and in dark mode a lighter cobalt that stays readable.
          className="flex items-center gap-2 rounded-lg font-heading font-semibold whitespace-nowrap text-accent max-[22.5rem]:text-sm pointer-coarse:py-2"
        >
          {/* The background is the one of the light and dark switch under a mouse. */}
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10">
            <Logo className="size-3.5" />
          </span>
          HARMOS UI
        </Link>
        <div className="ms-auto flex items-center gap-2">
          <SearchDialog />
          <GitHubLink />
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
