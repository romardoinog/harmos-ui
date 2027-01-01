import {
  type CSSProperties,
  Suspense,
  use,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Paper, Skeleton, Typography } from "@romardoinog/harmos-ui";

import { type ExampleDoc } from "../../types/docs.types";
import { type ExampleHeight } from "../../types/page.types";
import { loadExample } from "../../utils/loadExample";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import ExampleCardBar from "../molecules/ExampleCardBar";
import LoadBoundary from "../molecules/LoadBoundary";
import SectionLink from "../molecules/SectionLink";

const BOX_CLASSES = {
  component: "flex-wrap items-center p-5 sm:p-8",
  // A `DataTable`, or a `div` around it, takes the full width. A button above it keeps its size.
  dataTable: "flex-col items-start p-3 sm:p-5 [&>div]:w-full",
} as const;

/** The kind of example. A data table needs more room than a component. */
export type ExampleKind = keyof typeof BOX_CLASSES;

type LoadingExample = ReturnType<typeof loadExample>;

/**
 * An example starts to load 1500 pixels before it is in view. A table with a server shows grey rows for
 * up to 1200 milliseconds, and its height can change when its rows arrive. The distance gives it time
 * to do that before the reader sees it.
 */
const LOAD_MARGIN = "1500px 0px";

/**
 * The examples that came near the viewport since the site opened. When the reader goes back to a
 * page, they render at once, so the page has its old height and the router restores the scroll position.
 */
const openedExamples = new Set<string>();

/** The height of the box for an example without a measured height. */
const DEFAULT_HEIGHT: ExampleHeight = { phone: 320, wide: 320 };

/**
 * Where the box takes the height of a wide window. A data table picks cards by its own width and
 * not by the one of the window. It shows its columns from 672 pixels on, and the padding and the
 * borders around it take 44 pixels.
 */
const WIDE_CLASSES = {
  component: "md:h-(--wide-height)",
  dataTable: "@min-[716px]:h-(--wide-height)",
} as const satisfies Record<ExampleKind, string>;

/** A grey box as high as the example that takes its place, so the page does not move when it loads. */
const ExamplePlaceholder = ({
  height,
  kind,
}: {
  height: ExampleHeight | null;
  kind: ExampleKind;
}) => {
  const { phone, wide } = height ?? DEFAULT_HEIGHT;
  // The build does not know the width of the window, so the HTML holds both heights and CSS picks one.
  const heights: CSSProperties & Record<`--${string}`, string> = {
    "--phone-height": `${phone}px`,
    "--wide-height": `${wide}px`,
  };
  const box = (
    <Skeleton
      variant="rounded"
      width="100%"
      style={heights}
      // The corner of the `Paper` that takes its place.
      className={`h-(--phone-height) rounded-3xl ${WIDE_CLASSES[kind]}`}
    />
  );
  if (kind === "component") return box;
  return <div className="@container">{box}</div>;
};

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
  const [tab, setTab] = useState("preview");
  const isPreview = tab === "preview";
  return (
    <div className="flex flex-col gap-3">
      <ExampleCardBar id={id} title={title} tab={tab} onTabChange={setTab} />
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
          <Paper className="overflow-hidden">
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
  height,
}: {
  /** The folder of the example inside `src/examples`. */
  folder: string;
  example: ExampleDoc;
  kind: ExampleKind;
  /** The measured height of the example. Null for one that nobody has measured yet. */
  height: ExampleHeight | null;
}) {
  const { file, title: rawTitle, text } = example;
  const title = toTitleCase(rawTitle);
  const exampleKey = `${folder}/${file}`;
  const sectionRef = useRef<HTMLElement>(null);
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
  const placeholder = <ExamplePlaceholder height={height} kind={kind} />;
  let demo = placeholder;
  if (loadingExample != null) {
    demo = (
      <LoadBoundary title="This example did not load">
        <Suspense fallback={placeholder}>
          <RunningExample
            loadingExample={loadingExample}
            title={title}
            kind={kind}
          />
        </Suspense>
      </LoadBoundary>
    );
  }
  return (
    <section ref={sectionRef} id={file} className="flex flex-col gap-3">
      <div className="group flex items-center gap-1 wrap-anywhere">
        <Typography variant="h6" render={<h2 />}>
          {title}
        </Typography>
        <SectionLink id={file} title={title} />
      </div>
      <Typography color="muted" variant="body2">
        <InlineText text={text} />
      </Typography>
      {demo}
    </section>
  );
}
