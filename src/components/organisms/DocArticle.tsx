import { Typography } from "@romardoinog/harmos-ui";

import { type DataTablePageApi } from "../../types/api.types";
import { type PageDoc } from "../../types/docs.types";
import { getExports, type PageExports } from "../../utils/getExports";
import { getImportCode } from "../../utils/getImportCode";
import InlineText from "../atoms/InlineText";
import PageHead from "../atoms/PageHead";
import CodeBlock from "../molecules/CodeBlock";
import PageToc, { PageTocPicker } from "../molecules/PageToc";
import ApiSection from "./ApiSection";
import ApiTableSection from "./ApiTableSection";
import ExampleCard from "./ExampleCard";
import FunctionSection from "./FunctionSection";
import PageTitle from "./PageTitle";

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
      <PageTitle title={doc.title} />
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
      {/* Both packages have a page "Pagination", so the title of a data table page names its package. */}
      <PageHead
        title={isDataTable ? `${doc.title} | Data table` : doc.title}
        description={doc.summary}
      />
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
