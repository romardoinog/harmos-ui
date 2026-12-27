import {
  type RefObject,
  Suspense,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Paper, Skeleton, Typography } from "@romardoinog/harmos-ui";

import { type ExampleDoc } from "../../types/docs.types";
import { loadExample } from "../../utils/loadExample";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import ExampleBoundary from "../molecules/ExampleBoundary";
import ExampleCardBar from "../molecules/ExampleCardBar";

const BOX_CLASSES = {
  component: "flex-wrap items-center p-5 sm:p-8",
  // A `DataTable`, or a `div` around it, takes the full width. A button above it keeps its size.
  dataTable: "flex-col items-start p-3 sm:p-5 [&>div]:w-full",
} as const;

/** The kind of example. A data table needs more room than a component. */
type ExampleKind = keyof typeof BOX_CLASSES;

type LoadingExample = ReturnType<typeof loadExample>;

/** The widths in pixels that the preview can take beside the full width: a phone and a tablet. */
const PREVIEW_WIDTHS = [390, 768] as const;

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

/** Returns the width of an element in pixels, and follows its changes. The first render gets 0. */
function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0);
  // A layout effect measures before the first paint, so the width switch does not appear late.
  useLayoutEffect(() => {
    const element = ref.current;
    if (element == null) return;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function RunningExample({
  loadingExample,
  title,
  kind,
}: {
  loadingExample: LoadingExample;
  title: string;
  kind: ExampleKind;
}) {
  const { Component, code } = use(loadingExample);
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("preview");
  const [chosenWidth, setChosenWidth] = useState<number | null>(null);
  const availableWidth = useWidth(rootRef);
  const isPreview = tab === "preview";
  const widths = PREVIEW_WIDTHS.filter((option) => option <= availableWidth);
  // If the page gets too narrow for the chosen width, the preview is full until there is room again.
  const width = widths.find((option) => option === chosenWidth) ?? null;
  return (
    <div ref={rootRef} className="flex flex-col gap-3">
      <ExampleCardBar
        id={id}
        title={title}
        tab={tab}
        onTabChange={setTab}
        widths={widths}
        width={width}
        onWidthChange={setChosenWidth}
      />
      {/* One child of the gap, so the preview without a height leaves no second gap above the code. */}
      <div>
        <div
          role="tabpanel"
          id={`${id}-preview`}
          aria-labelledby={`${id}-preview-tab`}
          // `hidden` would give the demo a width of 0: a data table would leave its cards, and each
          // scroll area would go back to its start.
          className={isPreview ? "" : "invisible h-0 overflow-hidden"}
        >
          <Paper
            className="mx-auto max-w-full overflow-hidden"
            style={{ width: width ?? "100%" }}
          >
            {/* The background of a page, so that a card or a panel in the example stands out. */}
            <div className={`flex gap-4 bg-surface ${BOX_CLASSES[kind]}`}>
              <Component />
            </div>
          </Paper>
        </div>
        <div
          role="tabpanel"
          id={`${id}-code`}
          aria-labelledby={`${id}-code-tab`}
          hidden={isPreview}
        >
          <CodeBlock code={code} isShort />
        </div>
      </div>
    </div>
  );
}

/** One example of a page: what it shows, then the running component or its code. */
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
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Null until the example comes near the viewport.
  const [loadingExample, setLoadingExample] = useState<LoadingExample | null>(
    () => (openedExamples.has(exampleKey) ? loadExample(folder, file) : null),
  );
  const isOpened = loadingExample != null;
  useEffect(() => {
    const section = sectionRef.current;
    if (isOpened || section == null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        openedExamples.add(exampleKey);
        setLoadingExample(loadExample(folder, file));
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [exampleKey, folder, file, isOpened]);
  const retry = () => {
    // The Retry button goes away, so the focus moves to the title above the new content.
    headingRef.current?.focus();
    setLoadingExample(loadExample(folder, file));
  };
  let demo = PLACEHOLDER;
  if (loadingExample != null) {
    demo = (
      <ExampleBoundary onRetry={retry}>
        <Suspense fallback={PLACEHOLDER}>
          <RunningExample
            loadingExample={loadingExample}
            title={title}
            kind={kind}
          />
        </Suspense>
      </ExampleBoundary>
    );
  }
  return (
    <section ref={sectionRef} id={file} className="flex flex-col gap-3">
      <Typography variant="h6" render={<h3 ref={headingRef} tabIndex={-1} />}>
        {title}
      </Typography>
      <Typography color="muted" variant="body2">
        <InlineText text={text} />
      </Typography>
      {demo}
    </section>
  );
}
