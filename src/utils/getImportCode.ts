import { DATA_TABLE_PACKAGE } from "../constants/packages";
import { API } from "../generated/api";

/** Writes the import of the first exports of a page. More than three would hide the main one. */
export function getImportCode(
  api: ReadonlyArray<string>,
  isDataTable: boolean,
): string | null {
  const [main = null] = api;
  if (main == null) return null;
  const { packageName } = API.components[main] ??
    API.functions[main] ?? { packageName: "@romardoinog/harmos-ui" };
  const names = api.slice(0, 3).join(", ");
  return `import { ${names} } from "${isDataTable ? DATA_TABLE_PACKAGE : packageName}";`;
}
