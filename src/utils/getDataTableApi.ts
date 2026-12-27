import { NAME_TABLES } from "../constants/nameTables";
import { PAGES_BY_NAME } from "../content/dataTableDocs";
import { API } from "../generated/api";
import {
  type ApiProp,
  type ApiTable,
  type DataTablePageApi,
  type PageLink,
} from "../types/api.types";
import { type DataTableDoc } from "../types/docs.types";
import { pickMembers } from "./pickMembers";

/** The page that lists every name of the data table. */
const REFERENCE_SLUG = "reference";

function getMembers(owner: string): ReadonlyArray<ApiProp> {
  return API.components[owner]?.props ?? API.types[owner]?.members ?? [];
}

/** Links an event to the page of its callback: `rowClick` to the page of `onRowClick`. */
function getEventPages(
  events: ReadonlyArray<ApiProp>,
): ReadonlyMap<string, PageLink> {
  const pages = new Map<string, PageLink>();
  for (const { name } of events) {
    const callback = `on${name.charAt(0).toUpperCase()}${name.slice(1)}`;
    const page = PAGES_BY_NAME.props.get(callback) ?? null;
    if (page != null) pages.set(name, page);
  }
  return pages;
}

function sortByName(members: ReadonlyArray<ApiProp>): ReadonlyArray<ApiProp> {
  return members.toSorted((a, b) => a.name.localeCompare(b.name));
}

/** Returns the tables with every column option, method and event. */
function getAllTables(): ReadonlyArray<ApiTable> {
  const tables: Array<ApiTable> = [];
  for (const { kind, id, title, description, owner } of NAME_TABLES) {
    // The page shows the props with the section of the component `DataTable`.
    if (kind === "props") continue;
    const members = sortByName(getMembers(owner));
    const pages = PAGES_BY_NAME[kind];
    tables.push({ id, title, description, owner, members, code: null, pages });
  }
  const events = sortByName(getMembers("DataTableEvents"));
  tables.push({
    id: "api-events",
    title: "Events",
    description:
      "Call `apiRef.current?.subscribeEvent(name, handler)` in an effect. The handler receives the value below, and then the browser event or null. The call returns a function that ends the subscription.",
    owner: "DataTableEvents",
    members: events,
    code: null,
    pages: getEventPages(events),
  });
  return tables;
}

/** Returns one table per kind of name that the page lists, and one per type. */
function getOwnTables(doc: DataTableDoc): ReadonlyArray<ApiTable> {
  const tables: Array<ApiTable> = [];
  for (const { kind, id, title, description, owner } of NAME_TABLES) {
    const members = pickMembers(getMembers(owner), doc[kind] ?? []);
    if (members.length === 0) continue;
    tables.push({
      id,
      title,
      description,
      owner,
      members,
      code: null,
      pages: null,
    });
  }
  for (const name of doc.types ?? []) {
    const type = API.types[name] ?? null;
    if (type == null) continue;
    const { description, members, code } = type;
    tables.push({
      id: `api-${name}`,
      title: name,
      description,
      owner: name,
      members,
      code,
      pages: null,
    });
  }
  return tables;
}

/** Returns the API tables of a data table page. */
export function getDataTableApi(doc: DataTableDoc): DataTablePageApi {
  if (doc.slug === REFERENCE_SLUG) {
    return { tables: getAllTables(), propPages: PAGES_BY_NAME.props };
  }
  return { tables: getOwnTables(doc), propPages: null };
}
