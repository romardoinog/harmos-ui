import {
  type ApiComponent,
  type ApiProp,
  type ApiTable,
  type DataTablePageApi,
  type PageLink,
} from "../types/api.types";
import {
  type ApiRow,
  type PageApi,
  type PageComponent,
  type PageLinks,
  type PageTable,
} from "../types/page.types";
import { getBuiltWithLinks } from "./getBuiltWithLinks";
import { getExports } from "./getExports";
import { getImportCode } from "./getImportCode";
import { getPropInfo } from "./getPropInfo";

const toRows = (
  owner: string,
  props: ReadonlyArray<ApiProp>,
): ReadonlyArray<ApiRow> => {
  return props.map((prop) => ({ ...prop, ...getPropInfo(owner, prop) }));
};

const toPageComponent = (component: ApiComponent): PageComponent => {
  return {
    ...component,
    props: toRows(component.name, component.props),
    builtWith: getBuiltWithLinks(component.builtWith),
  };
};

/** Keeps only the link of each page, because the map can hold whole pages. */
const toPageLinks = (
  pages: ReadonlyMap<string, PageLink> | null,
): PageLinks | null => {
  if (pages == null) return null;
  const links: Record<string, PageLink> = {};
  for (const [name, { slug, title }] of pages) links[name] = { slug, title };
  return links;
};

const toPageTable = (table: ApiTable): PageTable => {
  const { id, title, description, code, owner, members, pages } = table;
  return {
    id,
    title,
    description,
    code,
    members: toRows(owner, members),
    pages: toPageLinks(pages),
  };
};

/**
 * Returns the API that one page shows, with the text of each name. `dataTableApi` is null on a
 * component page. It reads the API of both packages and every component page, so only a script
 * and a test call it.
 */
export function getPageApi(
  names: ReadonlyArray<string>,
  dataTableApi: DataTablePageApi | null,
): PageApi {
  const { main, components, functions } = getExports(names, dataTableApi);
  return {
    importCode: getImportCode(names, dataTableApi != null),
    main: main == null ? null : toPageComponent(main),
    propPages: toPageLinks(dataTableApi?.propPages ?? null),
    tables: (dataTableApi?.tables ?? []).map(toPageTable),
    components: components.map(toPageComponent),
    functions,
  };
}
