import { type ReactElement, useState } from "react";
import {
  Button,
  Collapsible,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from "@romardoinog/harmos-ui";
import { Link, trimPathRight, useLocation } from "@tanstack/react-router";

import { getSectionId, SECTIONS } from "../../constants/sections";
import { DOCS_BY_GROUP } from "../../content/componentDocs";
import { DATA_TABLE_DOCS_BY_GROUP } from "../../content/dataTableDocs";
import { GUIDE_DOCS } from "../../content/guideDocs";
import useSectionId from "../../hooks/useSectionId";
import { getPageLink } from "../../utils/getPageLink";

import { ChevronDown } from "lucide-react";

interface MenuGroup {
  title: string;
  items: ReadonlyArray<{ path: string; title: string; link: ReactElement }>;
}

const COMPONENT_MENU: ReadonlyArray<MenuGroup> = [
  {
    title: "Guides",
    items: GUIDE_DOCS.map(({ slug, title }) => ({
      path: `/guides/${slug}`,
      title,
      link: <Link {...getPageLink("guide", slug)} />,
    })),
  },
  ...DOCS_BY_GROUP.map(({ group, docs }) => ({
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
    title: group,
    items: docs.map(({ slug, title }) => ({
      path: `/data-table/${slug}`,
      title,
      link: <Link {...getPageLink("dataTable", slug)} />,
    })),
  }),
);

const MENUS = {
  components: COMPONENT_MENU,
  "data-table": DATA_TABLE_MENU,
} as const;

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
  const isActive = group.items.some(({ path }) => path === pathname);
  return (
    <Collapsible
      open={isOpen}
      onChange={(_, open) => onToggle(open)}
      trigger={
        <Button
          fullWidth
          color="secondary"
          size="small"
          className={`group justify-between text-start text-xs font-semibold ${isActive ? "text-ink" : "text-muted"}`}
          endIcon={
            <ChevronDown className="transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none" />
          }
        >
          {group.title}
        </Button>
      }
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
    </Collapsible>
  );
}

/** The link to the first page of the open half, above the groups. */
function OverviewLink({
  pathname,
  onNavigate,
}: Pick<NavMenuGroupProps, "pathname" | "onNavigate">) {
  const sectionId = useSectionId();
  const { path } = SECTIONS.find(({ id }) => id === sectionId) ?? SECTIONS[0];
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

/** The collapsed groups of a menu, and the function that opens or closes one. */
interface NavGroups {
  /** Keys in the form `components:Guides`: the id of the half, then the title of the group. */
  closedGroups: ReadonlySet<string>;
  onToggleGroup: (groupKey: string, open: boolean) => void;
}

/**
 * Keeps the collapsed groups of a menu, and opens the group of the new page after a navigation.
 * Call it in a component that stays mounted: the drawer on a phone unmounts `NavMenu` when it closes, and state inside `NavMenu` would be lost.
 */
export function useNavGroups(): NavGroups {
  // As in `NavMenu`: the path without the slash at its end.
  const pathname = trimPathRight(useLocation().pathname);
  const [closedGroups, setClosedGroups] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Expand the group for the new route when navigation happens, without reopening groups manually collapsed on the same route.
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    const sectionId = getSectionId(pathname);
    const activeGroup = MENUS[sectionId].find((group) =>
      group.items.some((item) => item.path === pathname),
    );
    const activeKey =
      activeGroup == null ? null : `${sectionId}:${activeGroup.title}`;
    if (activeKey != null && closedGroups.has(activeKey)) {
      const next = new Set(closedGroups);
      next.delete(activeKey);
      setClosedGroups(next);
    }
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

/** The menu of the open half of the site. The parent keeps the collapsed groups with `useNavGroups`. */
export default function NavMenu({
  closedGroups,
  onToggleGroup,
  onNavigate,
}: NavMenuProps) {
  // A static host can add a slash when it serves `components/button/index.html`. Without the
  // slash, the path equals the path of its menu item.
  const pathname = trimPathRight(useLocation().pathname);
  const sectionId = useSectionId();

  return (
    <nav aria-label="Pages" className="flex flex-col gap-1 px-1.5">
      <OverviewLink pathname={pathname} onNavigate={onNavigate} />
      {MENUS[sectionId].map((group) => {
        const groupKey = `${sectionId}:${group.title}`;
        return (
          <NavMenuGroup
            key={groupKey}
            group={group}
            isOpen={!closedGroups.has(groupKey)}
            pathname={pathname}
            onToggle={(open) => onToggleGroup(groupKey, open)}
            onNavigate={onNavigate}
          />
        );
      })}
    </nav>
  );
}
