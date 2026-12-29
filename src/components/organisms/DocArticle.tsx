import { Typography } from "@romardoinog/harmos-ui";

import { type PageDoc } from "../../types/docs.types";
import { type PageApi, type PageData } from "../../types/page.types";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineText from "../atoms/InlineText";
import PageHead from "../atoms/PageHead";
import CodeBlock from "../molecules/CodeBlock";
import PageToc, { PageTocPicker } from "../molecules/PageToc";
import ApiSection from "./ApiSection";
import ApiTableSection from "./ApiTableSection";
import ExampleCard, { type ExampleKind } from "./ExampleCard";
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
        {toTitleCase(doc.group)}
      </Typography>
      <PageTitle title={toTitleCase(doc.title)} />
      <Typography color="muted">
        <InlineText text={doc.summary} />
      </Typography>
      {importCode == null ? null : <CodeBlock code={importCode} />}
    </header>
  );
}

function ArticleApi({ api }: { api: PageApi }) {
  const { main, propPages, tables, components, functions } = api;
  return (
    <>
      <Typography variant="h4" render={<h2 id="api" />}>
        API
      </Typography>
      {main == null ? null : (
        <ApiSection component={main} propPages={propPages} />
      )}
      {tables.map((table) => (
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
  title: toTitleCase(`${name} API`),
});

interface DocArticleProps {
  page: PageData;
  /** The folder of the examples inside `src/examples`. */
  folder: string;
  kind: ExampleKind;
}

/** The body of a page: what it is about, the examples, then the API. */
export default function DocArticle({ page, folder, kind }: DocArticleProps) {
  const { doc, api, exampleHeights } = page;
  const isDataTable = kind === "dataTable";
  const { main, tables, components, functions } = api;
  const apiToc = [
    ...(main == null ? [] : [toTocItem(main)]),
    ...tables.map(({ id, title }) => ({ id, title: toTitleCase(title) })),
    ...[...components, ...functions].map(toTocItem),
  ];
  const exampleToc = doc.examples.map(({ file, title }) => ({
    id: file,
    title: toTitleCase(title),
  }));
  const toc = [...exampleToc, ...apiToc];
  const pageTitle = toTitleCase(doc.title);
  return (
    <div className="flex gap-12">
      {/* Both packages have a page "Pagination", so the title of a data table page names its package. */}
      <PageHead
        title={
          isDataTable
            ? `${pageTitle} | ${toTitleCase("Data table")}`
            : pageTitle
        }
        description={doc.summary}
      />
      <article
        key={doc.slug}
        // An example with a data table needs more room than one with a component.
        className={`mx-auto flex min-w-0 flex-1 flex-col gap-10 ${isDataTable ? "max-w-4xl" : "max-w-3xl"}`}
      >
        <PageTocPicker items={toc} />
        <ArticleHeader doc={doc} importCode={api.importCode} />
        {doc.examples.map((example) => (
          <ExampleCard
            key={example.file}
            folder={folder}
            example={example}
            kind={kind}
            height={exampleHeights[example.file] ?? null}
          />
        ))}
        {apiToc.length === 0 ? null : <ArticleApi api={api} />}
      </article>
      <PageToc items={toc} />
    </div>
  );
}
