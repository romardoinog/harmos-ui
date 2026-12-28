import {
  DATA_TABLE_SECTIONS,
  type DataTableGroupName,
  GROUPS,
  type GroupName,
} from "../constants/groups";
import { COMPONENT_PAGES, DATA_TABLE_PAGES } from "../generated/pageList";
import { type ListedPage } from "../types/page.types";

/** The component pages per group, for the menu and the start page. */
export const COMPONENT_PAGES_BY_GROUP: ReadonlyArray<{
  group: GroupName;
  docs: ReadonlyArray<ListedPage<GroupName>>;
}> = GROUPS.map((group) => ({
  group,
  docs: COMPONENT_PAGES.filter((page) => page.group === group),
}));

/** One section of the data table pages, with its groups and their pages. */
interface DataTableSection {
  title: string;
  groups: ReadonlyArray<{
    group: DataTableGroupName;
    docs: ReadonlyArray<ListedPage<DataTableGroupName>>;
  }>;
}

/** The data table pages by section and group, for the menu and the overviews. */
export const DATA_TABLE_PAGES_BY_SECTION: ReadonlyArray<DataTableSection> =
  DATA_TABLE_SECTIONS.map(({ title, groups }) => ({
    title,
    groups: groups.map((group) => ({
      group,
      docs: DATA_TABLE_PAGES.filter((page) => page.group === group),
    })),
  }));
