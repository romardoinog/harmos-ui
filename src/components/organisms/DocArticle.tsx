import { Typography } from "@romardoinog/harmos-ui";

import { API } from "../../generated/api";
import {
  type ApiComponent,
  type ApiFunction,
  type DataTablePageApi,
} from "../../types/api.types";
import { type PageDoc } from "../../types/docs.types";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import PageToc, { PageTocPicker } from "../molecules/PageToc";
import ApiSection from "./ApiSection";
import ApiTableSection from "./ApiTableSection";
import ExampleCard from "./ExampleCard";
import FunctionSection from "./FunctionSection";

const DATA_TABLE = "@romardoinog/harmos-ui-data-table";

/** The components and functions of a page. */
interface PageExports {
  /** `DataTable` with every prop. Only the page with all names has it. */
  main: ApiComponent | null;
  components: ReadonlyArray<ApiComponent>;
  functions: ReadonlyArray<ApiFunction>;
}

function getExports(
  names: ReadonlyArray<string>,
  dataTableApi: DataTablePageApi | null,
): PageExports {
  const components: Array<ApiComponent> = [];
  const functions: Array<ApiFunction> = [];
  let main: ApiComponent | null = null;
  for (const name of names) {
    // Both packages have a `Toolbar`, and a page means the one of its own package.
    const ownComponent =
      dataTableApi == null ? null : API.components[`${DATA_TABLE}/${name}`];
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

/** Writes the import of the first exports of a page. More than three would hide the main one. */
function getImportCode(
  api: ReadonlyArray<string>,
  isDataTable: boolean,
): string | null {
  const [main = null] = api;
  if (main == null) return null;
  const { packageName } = API.components[main] ??
    API.functions[main] ?? { packageName: "@romardoinog/harmos-ui" };
  const names = api.slice(0, 3).join(", ");
  return `import { ${names} } from "${isDataTable ? DATA_TABLE : packageName}";`;
}

function ArticleHeader({
  doc,
  importCode,
}: {
  doc: PageDoc<string>;
  importCode: string | null;
}) {
  return (
    <header className="flex flex-col gap-3">
      <Typography variant="overline" color="muted">
        {doc.group}
      </Typography>
      <Typography variant="h3" render={<h1 />}>
        {doc.title}
      </Typography>
      <Typography color="muted">
        <InlineText text={doc.summary} />
      </Typography>
      {importCode == null ? null : <CodeBlock code={importCode} />}
    </header>
  );
}

function ArticleApi({
  main,
  components,
  functions,
  dataTableApi,
}: PageExports & { dataTableApi: DataTablePageApi | null }) {
  return (
    <>
      <Typography variant="h4" render={<h2 id="api" />}>
        API
      </Typography>
      {main == null ? null : (
        <ApiSection
          component={main}
          propPages={dataTableApi?.propPages ?? null}
        />
      )}
      {dataTableApi?.tables.map((table) => (
        <ApiTableSection key={table.id} table={table} />
      ))}
      {components.map((component) => (
        <ApiSection key={component.name} component={component} />
      ))}
      {functions.map((item) => (
        <FunctionSection key={item.name} item={item} />
      ))}
    </>
  );
}

const toTocItem = ({ name }: { name: string }) => ({
  id: `api-${name}`,
  title: `${name} API`,
});

/** The body of a page: what it is about, the examples, then the API. */
export default function DocArticle({
  doc,
  folder,
  dataTableApi = null,
}: {
  doc: PageDoc<string>;
  /** The folder of the examples inside `src/examples`. */
  folder: string;
  /** The names that a page of the data table explains. */
  dataTableApi?: DataTablePageApi | null;
}) {
  const isDataTable = dataTableApi != null;
  const pageExports = getExports(doc.api, dataTableApi);
  const { main, components, functions } = pageExports;
  const apiToc = [
    ...(main == null ? [] : [toTocItem(main)]),
    ...(dataTableApi?.tables ?? []).map(({ id, title }) => ({ id, title })),
    ...[...components, ...functions].map(toTocItem),
  ];
  const exampleToc = doc.examples.map(({ file, title }) => ({
    id: file,
    title,
  }));
  const toc = [...exampleToc, ...apiToc];
  return (
    <div className="flex gap-12">
      <title>{`${doc.title} | Harmos UI`}</title>
      <article
        key={doc.slug}
        // An example with a data table needs more room than one with a component.
        className={`mx-auto flex min-w-0 flex-1 flex-col gap-10 ${isDataTable ? "max-w-4xl" : "max-w-3xl"}`}
      >
        <PageTocPicker items={toc} />
        <ArticleHeader
          doc={doc}
          importCode={getImportCode(doc.api, isDataTable)}
        />
        {doc.examples.map((example) => (
          <ExampleCard
            key={example.file}
            folder={folder}
            example={example}
            kind={isDataTable ? "dataTable" : "component"}
          />
        ))}
        {apiToc.length === 0 ? null : (
          <ArticleApi {...pageExports} dataTableApi={dataTableApi} />
        )}
      </article>
      <PageToc items={toc} />
    </div>
  );
}
