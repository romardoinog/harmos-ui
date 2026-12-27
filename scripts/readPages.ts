import { type Api, type ApiProp } from "../src/types/api.types";
import { type DataTableDoc } from "../src/types/docs.types";
import { pickMembers } from "../src/utils/pickMembers";

import { readdirSync } from "node:fs";

const FOLDER = new URL("../src/content/data-table/", import.meta.url);

/** Loads the data table pages. The site uses `import.meta.glob`, which exists only in Vite. */
export async function readPages(): Promise<ReadonlyArray<DataTableDoc>> {
  const files = readdirSync(FOLDER).filter((file) => file.endsWith(".ts"));
  return Promise.all(
    files.map(async (file) => {
      const page: { default: DataTableDoc } = await import(
        new URL(file, FOLDER).href
      );
      return page.default;
    }),
  );
}

/** Returns one message for each name on a page that the data table does not have. */
export function findWrongNames(
  pages: ReadonlyArray<DataTableDoc>,
  { components, types }: Api,
): ReadonlyArray<string> {
  const messages: Array<string> = [];
  for (const { slug, props, columnOptions, methods, types: names } of pages) {
    const check = (
      kind: string,
      members: ReadonlyArray<ApiProp>,
      used: ReadonlyArray<string> = [],
    ) => {
      for (const name of used) {
        if (pickMembers(members, [name]).length > 0) continue;
        messages.push(`Page "${slug}": there is no ${kind} "${name}".`);
      }
    };
    check("prop of DataTable", components.DataTable?.props ?? [], props);
    check("column option", types.DataTableColumn?.members ?? [], columnOptions);
    check("method of apiRef", types.DataTableApi?.members ?? [], methods);
    for (const name of names ?? []) {
      if (types[name] != null) continue;
      messages.push(`Page "${slug}": there is no exported type "${name}".`);
    }
  }
  return messages;
}
