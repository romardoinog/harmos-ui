import { type Api, type ApiProp } from "../src/types/api.types";
import { type DataTableDoc, type PageDoc } from "../src/types/docs.types";
import { pickMembers } from "../src/utils/pickMembers";

import { readdirSync } from "node:fs";

const CONTENT = new URL("../src/content/", import.meta.url);

/** Loads the pages of a content folder. The site uses `import.meta.glob`, which exists only in Vite. */
export async function readPages<Doc>(
  folder: "components" | "data-table",
): Promise<ReadonlyArray<Doc>> {
  const base = new URL(`${folder}/`, CONTENT);
  const files = readdirSync(base).filter(
    (file) => file.endsWith(".ts") && !file.endsWith(".test.ts"),
  );
  return Promise.all(
    files.map(async (file) => {
      const page: { default: Doc } = await import(new URL(file, base).href);
      return page.default;
    }),
  );
}

/**
 * Returns one message for each name in the `api` list of a page that no package exports. The page
 * leaves out such a name, so without this check a removed export would vanish from its page.
 */
export function findWrongExports(
  pages: ReadonlyArray<Pick<PageDoc<string>, "slug" | "api">>,
  { components, functions }: Api,
): ReadonlyArray<string> {
  return pages.flatMap(({ slug, api }) =>
    api
      .filter((name) => components[name] == null && functions[name] == null)
      .map((name) => `Page "${slug}": no package exports "${name}".`),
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
