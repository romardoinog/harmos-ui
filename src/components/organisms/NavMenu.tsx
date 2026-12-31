import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";
import { Link, trimPathRight, useLocation } from "@tanstack/react-router";

import {
  NAV_CATEGORIES,
  type NavGroup,
  type NavPage,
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
          // A weaker tint than the one of the current page, so the two look different side by side.
          className={
            pathname === path
              ? undefined
              : "hover:bg-(--tone-text)/5 hover:text-(--tone-text)"
          }
          render={
            <Link
              {...getPageLink(kind, slug)}
              // Without `exact`, an overview calls itself the current page on every page below it.
              activeOptions={{ exact: kind === "overview" }}
            />
          }
        >
          <ListItemText
            primary={title}
            // A label can be longer than the menu, and a cut label does not tell where its link goes.
            classes={{ primary: "whitespace-normal wrap-anywhere" }}
          />
        </ListItemButton>
      </ListItem>
    ))}
  </List>
);

interface NavMenuProps extends NavGroups {
  onNavigate?: () => void;
}

interface NavPartProps extends NavMenuProps {
  group: NavGroup;
  level: "category" | "group";
  pathname: string;
}

/** One title of the menu, with its pages and then its groups. */
const NavPart = ({ group, level, ...shared }: NavPartProps) => {
  const { openKeys, onToggle, pathname, onNavigate } = shared;
  const { key, title, pages, groups } = group;
  return (
    <NavMenuSection
      level={level}
      title={title}
      isOpen={openKeys.has(key)}
      onToggle={(open) => onToggle(key, open)}
    >
      {pages.length === 0 ? null : (
        <NavPages pages={pages} pathname={pathname} onNavigate={onNavigate} />
      )}
      {groups.map((child) => (
        <NavPart key={child.key} group={child} level="group" {...shared} />
      ))}
    </NavMenuSection>
  );
};

/** The menu of every docs page. The parent keeps the open parts with `useNavGroups`. */
export default function NavMenu(props: NavMenuProps) {
  // A static host can add a slash when it serves `components/button/index.html`. Without the
  // slash, the path equals the path of its menu item.
  const pathname = trimPathRight(useLocation().pathname);
  return (
    <nav aria-label="Pages" className="flex flex-col gap-3 px-1.5">
      {NAV_CATEGORIES.map((category) => (
        <NavPart
          key={category.key}
          group={category}
          level="category"
          pathname={pathname}
          {...props}
        />
      ))}
    </nav>
  );
}
