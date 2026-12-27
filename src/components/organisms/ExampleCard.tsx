import { Suspense, use, useEffect, useRef, useState } from "react";
import { Paper, Skeleton, Typography } from "@romardoinog/harmos-ui";

import { type ExampleDoc } from "../../types/docs.types";
import { loadExample } from "../../utils/loadExample";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";

const BOX_CLASSES = {
  component: "flex-wrap items-center p-5 sm:p-8",
  // A `DataTable`, or a `div` around it, takes the full width. A button above it keeps its size.
  dataTable: "flex-col items-start p-3 sm:p-5 [&>div]:w-full",
} as const;

/** The kind of example. A data table needs more room than a component. */
export type ExampleKind = keyof typeof BOX_CLASSES;

/** An example starts to load 600 pixels before it is in view, so it is often ready when the reader reaches it. */
const LOAD_MARGIN = "600px 0px";

/**
 * The examples that came near the viewport since the site opened. When the reader goes back to a
 * page, they render at once, so the page has its old height and the router restores the scroll position.
 */
const openedExamples = new Set<string>();

const PLACEHOLDER = (
  <Skeleton
    variant="rounded"
    height={320}
    width="100%"
    // The corner of the `Paper` that takes its place.
    className="rounded-3xl"
  />
);

function RunningExample({
  folder,
  file,
  kind,
}: {
  folder: string;
  file: string;
  kind: ExampleKind;
}) {
  const { Component, code } = use(loadExample(folder, file));
  return (
    <Paper className="overflow-hidden">
      {/* The background of a page, so that a card or a panel in the example stands out. */}
      <div className={`flex gap-4 bg-surface ${BOX_CLASSES[kind]}`}>
        <Component />
      </div>
      <CodeBlock code={code} isShort className="border-t border-line" />
    </Paper>
  );
}

/** One example of a page: what it shows, the running component, and its code. */
export default function ExampleCard({
  folder,
  example,
  kind,
}: {
  /** The folder of the example inside `src/examples`. */
  folder: string;
  example: ExampleDoc;
  kind: ExampleKind;
}) {
  const { file, title, text } = example;
  const exampleKey = `${folder}/${file}`;
  const sectionRef = useRef<HTMLElement>(null);
  const [isOpened, setIsOpened] = useState(() =>
    openedExamples.has(exampleKey),
  );
  useEffect(() => {
    const section = sectionRef.current;
    if (isOpened || section == null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        openedExamples.add(exampleKey);
        setIsOpened(true);
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [exampleKey, isOpened]);
  let demo = PLACEHOLDER;
  if (isOpened) {
    demo = (
      <Suspense fallback={PLACEHOLDER}>
        <RunningExample folder={folder} file={file} kind={kind} />
      </Suspense>
    );
  }
  return (
    <section ref={sectionRef} id={file} className="flex flex-col gap-3">
      <Typography variant="h6" render={<h3 />}>
        {title}
      </Typography>
      <Typography color="muted" variant="body2">
        <InlineText text={text} />
      </Typography>
      {demo}
    </section>
  );
}
