import { Suspense } from "react";
import { Typography } from "@romardoinog/harmos-ui";

import { type PageDoc } from "../../types/docs.types";
import { type PageApi, type PageData } from "../../types/page.types";
import { getToc } from "../../utils/getToc";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineText from "../atoms/InlineText";
import PageHead from "../atoms/PageHead";
import CodeBlock from "../molecules/CodeBlock";
import LoadBoundary from "../molecules/LoadBoundary";
import PageToc, { PageTocPicker, type TocItem } from "../molecules/PageToc";
import SectionLink from "../molecules/SectionLink";
import ApiSection from "./ApiSection";
import ApiTableSection from "./ApiTableSection";
import ExampleCard, { type ExampleKind } from "./ExampleCard";
import FunctionSection from "./FunctionSection";
import LazyGuideText from "./LazyGuideText";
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

function ArticleGuide({ text }: { text: string }) {
  return (
    <LoadBoundary title="This text did not load">
      {/* `loadPage` loads the component before the page renders, so nobody sees a fallback. */}
      <Suspense fallback={null}>
        <div className="flex flex-col gap-4">
          <LazyGuideText text={text} />
        </div>
      </Suspense>
    </LoadBoundary>
  );
}

const API_TITLE = toTitleCase("API reference");

function ArticleApi({ api }: { api: PageApi }) {
  const { main, propPages, tables, components, functions } = api;
  return (
    <>
      <div className="group flex items-center gap-1">
        <Typography variant="h4" render={<h2 id="api" />}>
          {API_TITLE}
        </Typography>
        <SectionLink id="api" title={API_TITLE} />
      </div>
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

const toTocItem = ({ name }: { name: string }): TocItem => ({
  id: `api-${name}`,
  title: toTitleCase(name),
  depth: 1,
});

/** The entries of the API in the list "On This Page": the heading, then each section below it. */
const getApiToc = (api: PageApi): ReadonlyArray<TocItem> => {
  const { main, tables, components, functions } = api;
  const entries: ReadonlyArray<TocItem> = [
    ...(main == null ? [] : [toTocItem(main)]),
    ...tables.map(
      ({ id, title }): TocItem => ({
        id,
        title: toTitleCase(title),
        depth: 1,
      }),
    ),
    ...[...components, ...functions].map(toTocItem),
  ];
  if (entries.length === 0) return entries;
  // The heading comes before its sections: `useCurrentHeading` reads the ids in page order.
  return [{ id: "api", title: API_TITLE, depth: 0 }, ...entries];
};

interface DocArticleProps {
  page: PageData;
  /** The folder of the examples inside `src/examples`. */
  folder: string;
  kind: ExampleKind;
}

/** The body of a page: what it is about, the examples, the longer text if there is one, then the API. */
export default function DocArticle({ page, folder, kind }: DocArticleProps) {
  const { doc, api, exampleHeights } = page;
  const isDataTable = kind === "dataTable";
  const apiToc = getApiToc(api);
  const exampleToc = doc.examples.map(
    ({ file, title }): TocItem => ({
      id: file,
      title: toTitleCase(title),
      depth: 0,
    }),
  );
  const guide = doc.guide ?? null;
  const guideToc = guide == null ? [] : getToc(guide);
  const toc = [...exampleToc, ...guideToc, ...apiToc];
  const pageTitle = toTitleCase(doc.title);
  let headTitle = pageTitle;
  if (isDataTable) {
    headTitle = `${pageTitle} | ${toTitleCase("Data table")}`;
  }
  return (
    <div className="flex gap-12">
      {/* Both packages have a page "Pagination", so the title of a data table page names its package. */}
      <PageHead title={headTitle} description={doc.summary} />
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
        {guide == null ? null : <ArticleGuide text={guide} />}
        {apiToc.length === 0 ? null : <ArticleApi api={api} />}
      </article>
      <PageToc items={toc} />
    </div>
  );
}
