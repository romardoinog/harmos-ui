import { DATA_TABLE_PACKAGE } from "../constants/packages";
import { API } from "../generated/api";
import {
  type ApiComponent,
  type ApiFunction,
  type DataTablePageApi,
} from "../types/api.types";

/** The components and functions of a page. */
export interface PageExports {
  /** `DataTable` with every prop. Only the page with all names has it. */
  main: ApiComponent | null;
  components: ReadonlyArray<ApiComponent>;
  functions: ReadonlyArray<ApiFunction>;
}

/** Finds the components and functions that a page lists by name. `dataTableApi` is null on a component page. */
export function getExports(
  names: ReadonlyArray<string>,
  dataTableApi: DataTablePageApi | null,
): PageExports {
  const components: Array<ApiComponent> = [];
  const functions: Array<ApiFunction> = [];
  let main: ApiComponent | null = null;
  for (const name of names) {
    // Both packages have a `Toolbar`, and a page means the one of its own package.
    const ownComponent =
      dataTableApi == null
        ? null
        : API.components[`${DATA_TABLE_PACKAGE}/${name}`];
    const component = ownComponent ?? API.components[name] ?? null;
    const item = API.functions[name] ?? null;
    if (item != null) functions.push(item);
    if (component == null) continue;
    if (dataTableApi == null || name !== "DataTable") {
      components.push(component);
    } else if (dataTableApi.propPages != null) main = component;
  }
  return { main, components, functions };
}
