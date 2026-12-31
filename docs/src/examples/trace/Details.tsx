import { CodeBlock, Trace, TraceItem } from "@romardoinog/harmos-ui";

const QUERY = `{
  "author": "Jane Austen",
  "before": 1816
}`;

export default function Details() {
  return (
    <Trace aria-label="Search for a book">
      <TraceItem
        defaultOpen
        title="Searched the library"
        description="Found 3 books"
      >
        <CodeBlock code={QUERY} codeLabel="Input of the search" hideCopy />
      </TraceItem>
      <TraceItem title="Compared the books">
        <p className="text-muted">
          Two of the books are on loan. Emma is free until Friday.
        </p>
      </TraceItem>
      <TraceItem title="Wrote the answer" />
    </Trace>
  );
}
