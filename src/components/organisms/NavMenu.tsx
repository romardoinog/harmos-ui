import { type ReactElement, useState } from "react";
import {
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";
import { Link, trimPathRight, useLocation } from "@tanstack/react-router";

import { DOCS_BY_GROUP } from "../../content/componentDocs";
import { DATA_TABLE_DOCS_BY_GROUP } from "../../content/dataTableDocs";
import { GUIDE_DOCS } from "../../content/guideDocs";
import { getPageLink } from "../../utils/getPageLink";
import NavMenuSection from "./NavMenuSection";

interface MenuGroup {
  /** The part of the menu, then the title: `components:Inputs`. Two parts can have groups with one title. */
  key: string;
  title: string;
  items: ReadonlyArray<{ path: string; title: string; link: ReactElement }>;
}

const COMPONENT_MENU: ReadonlyArray<MenuGroup> = [
  {
    key: "components:Guides",
    title: "Guides",
    items: GUIDE_DOCS.map(({ slug, title }) => ({
      path: `/guides/${slug}`,
      title,
      link: <Link {...getPageLink("guide", slug)} />,
    })),
  },
  ...DOCS_BY_GROUP.map(({ group, docs }) => ({
    key: `components:${group}`,
    title: group,
    items: docs.map(({ slug, title }) => ({
      path: `/components/${slug}`,
      title,
      link: <Link to="/components/$slug" params={{ slug }} />,
    })),
  })),
];

const DATA_TABLE_MENU: ReadonlyArray<MenuGroup> = DATA_TABLE_DOCS_BY_GROUP.map(
  ({ group, docs }) => ({
    key: `data-table:${group}`,
    title: group,
    items: docs.map(({ slug, title }) => ({
      path: `/data-table/${slug}`,
      title,
      link: <Link {...getPageLink("dataTable", slug)} />,
    })),
  }),
);

const ALL_GROUPS: ReadonlyArray<MenuGroup> = [
  ...COMPONENT_MENU,
  ...DATA_TABLE_MENU,
];

/** The key of the category "Data table", which holds the groups of `DATA_TABLE_MENU`. */
const DATA_TABLE_KEY = "data-table";

function isDataTablePath(pathname: string): boolean {
  return /^\/data-table(\/|$)/.test(pathname);
}

interface NavMenuGroupProps {
  group: MenuGroup;
  isOpen: boolean;
  pathname: string;
  onToggle: (open: boolean) => void;
  onNavigate?: () => void;
}

function NavMenuGroup({
  group,
  isOpen,
  pathname,
  onToggle,
  onNavigate,
}: NavMenuGroupProps) {
  return (
    <NavMenuSection
      title={group.title}
      isOpen={isOpen}
      isActive={group.items.some(({ path }) => path === pathname)}
      onToggle={onToggle}
    >
      <List className="px-0 pt-0.5 pb-2">
        {group.items.map(({ path, title, link }) => (
          <ListItem key={path} disablePadding>
            <ListItemButton
              dense
              selected={pathname === path}
              onClick={onNavigate}
              render={link}
            >
              <ListItemText primary={title} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </NavMenuSection>
  );
}

interface OverviewLinkProps
  extends Pick<NavMenuGroupProps, "pathname" | "onNavigate"> {
  path: "/components" | "/data-table";
}

/** The link to the overview of the components or of the data table, above the groups. */
function OverviewLink({ path, pathname, onNavigate }: OverviewLinkProps) {
  return (
    <List className="px-0 py-0">
      <ListItem disablePadding>
        <ListItemButton
          dense
          selected={pathname === path}
          onClick={onNavigate}
          // Without `exact`, the link calls itself the current page on every page below it.
          render={<Link to={path} activeOptions={{ exact: true }} />}
        >
          <ListItemText primary="Overview" />
        </ListItemButton>
      </ListItem>
    </List>
  );
}

/** The collapsed parts of the menu, and the function that opens or closes one. */
interface NavGroups {
  /** The keys of groups, and `data-table` for the category. */
  closedGroups: ReadonlySet<string>;
  onToggleGroup: (groupKey: string, open: boolean) => void;
}

/**
 * Keeps the collapsed parts of the menu, and opens the category and the group of the new page after a navigation.
 * The category "Data table" starts closed, except on a data table page.
 * Call it in a component that stays mounted: the drawer on a phone unmounts `NavMenu` when it closes, and state inside `NavMenu` would be lost.
 */
export function useNavGroups(): NavGroups {
  // As in `NavMenu`: the path without the slash at its end.
  const pathname = trimPathRight(useLocation().pathname);
  const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(
    () => new Set(isDataTablePath(pathname) ? [] : [DATA_TABLE_KEY]),
  );
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Expand the parts for the new route when navigation happens, without reopening parts manually collapsed on the same route.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    const next = new Set(closedGroups);
    if (isDataTablePath(pathname)) next.delete(DATA_TABLE_KEY);
    const activeGroup = ALL_GROUPS.find(({ items }) =>
      items.some(({ path }) => path === pathname),
    );
    if (activeGroup != null) next.delete(activeGroup.key);
    if (next.size < closedGroups.size) setClosedGroups(next);
  }

  function handleToggleGroup(groupKey: string, open: boolean) {
    setClosedGroups((prev) => {
      const next = new Set(prev);
      if (open) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  }

  return { closedGroups, onToggleGroup: handleToggleGroup };
}

interface NavMenuProps extends NavGroups {
  onNavigate?: () => void;
}

/** The menu of every docs page. The parent keeps the collapsed parts with `useNavGroups`. */
export default function NavMenu({
  closedGroups,
  onToggleGroup,
  onNavigate,
}: NavMenuProps) {
  // A static host can add a slash when it serves `components/button/index.html`. Without the
  // slash, the path equals the path of its menu item.
  const pathname = trimPathRight(useLocation().pathname);

  const renderGroup = (group: MenuGroup) => (
    <NavMenuGroup
      key={group.key}
      group={group}
      isOpen={!closedGroups.has(group.key)}
      pathname={pathname}
      onToggle={(open) => onToggleGroup(group.key, open)}
      onNavigate={onNavigate}
    />
  );

  return (
    <nav aria-label="Pages" className="flex flex-col gap-1 px-1.5">
      <OverviewLink
        path="/components"
        pathname={pathname}
        onNavigate={onNavigate}
      />
      {COMPONENT_MENU.map(renderGroup)}
      <NavMenuSection
        title="Data table"
        isOpen={!closedGroups.has(DATA_TABLE_KEY)}
        isActive={isDataTablePath(pathname)}
        onToggle={(open) => onToggleGroup(DATA_TABLE_KEY, open)}
        // Opens in one step: `DocsLayout` scrolls to the open page right after a navigation and needs the full height.
        panelClassName="duration-0"
      >
        <div className="flex flex-col gap-1 ps-3 pt-0.5">
          <OverviewLink
            path="/data-table"
            pathname={pathname}
            onNavigate={onNavigate}
          />
          {DATA_TABLE_MENU.map(renderGroup)}
        </div>
      </NavMenuSection>
    </nav>
  );
}
