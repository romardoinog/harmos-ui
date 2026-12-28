import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";
import { Link, trimPathRight, useLocation } from "@tanstack/react-router";

import {
  NAV_CATEGORIES,
  type NavPage,
  type NavSection,
} from "../../content/navCategories";
import { type NavGroups } from "../../hooks/useNavGroups";
import { getPageLink } from "../../utils/getPageLink";
import NavMenuSection from "./NavMenuSection";

interface NavPagesProps {
  pages: ReadonlyArray<NavPage>;
  pathname: string;
  onNavigate?: () => void;
}

const NavPages = ({ pages, pathname, onNavigate }: NavPagesProps) => (
  <List className="px-0 py-0">
    {pages.map(({ kind, slug, title, path }) => (
      <ListItem key={path} disablePadding>
        <ListItemButton
          dense
          selected={pathname === path}
          onClick={onNavigate}
          render={
            <Link
              {...getPageLink(kind, slug)}
              // Without `exact`, an overview calls itself the current page on every page below it.
              activeOptions={{ exact: kind === "overview" }}
            />
          }
        >
          <ListItemText primary={title} />
        </ListItemButton>
      </ListItem>
    ))}
  </List>
);

interface NavMenuProps extends NavGroups {
  onNavigate?: () => void;
}

interface NavPartProps extends NavMenuProps {
  section: NavSection;
  pathname: string;
}

/** The pages and the groups of one section, below its title. */
const NavPart = ({ section, openKeys, onToggle, ...shared }: NavPartProps) => (
  <>
    {section.title == null ? null : (
      <p className="px-3 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">
        {section.title}
      </p>
    )}
    {section.pages.length === 0 ? null : (
      <NavPages pages={section.pages} {...shared} />
    )}
    {section.groups.map(({ key, title, pages }) => (
      <NavMenuSection
        key={key}
        level="group"
        title={title}
        isOpen={openKeys.has(key)}
        onToggle={(open) => onToggle(key, open)}
      >
        <NavPages pages={pages} {...shared} />
      </NavMenuSection>
    ))}
  </>
);

/** The menu of every docs page. The parent keeps the open parts with `useNavGroups`. */
export default function NavMenu(props: NavMenuProps) {
  const { openKeys, onToggle } = props;
  // A static host can add a slash when it serves `components/button/index.html`. Without the
  // slash, the path equals the path of its menu item.
  const pathname = trimPathRight(useLocation().pathname);
  return (
    <nav aria-label="Pages" className="flex flex-col gap-3 px-1.5">
      {NAV_CATEGORIES.map(({ key, title, sections }) => (
        <NavMenuSection
          key={key}
          level="category"
          title={title}
          isOpen={openKeys.has(key)}
          onToggle={(open) => onToggle(key, open)}
        >
          {sections.map((section) => (
            <NavPart
              key={section.title ?? "top"}
              section={section}
              pathname={pathname}
              {...props}
            />
          ))}
        </NavMenuSection>
      ))}
    </nav>
  );
}
