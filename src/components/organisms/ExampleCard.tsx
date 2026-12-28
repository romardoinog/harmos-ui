import {
  type CSSProperties,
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
import { type ExampleHeight } from "../../types/page.types";
import { loadExample } from "../../utils/loadExample";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import ExampleCardBar from "../molecules/ExampleCardBar";
import LoadBoundary from "../molecules/LoadBoundary";

const BOX_CLASSES = {
  component: "flex-wrap items-center p-5 sm:p-8",
  // A `DataTable`, or a `div` around it, takes the full width. A button above it keeps its size.
  dataTable: "flex-col items-start p-3 sm:p-5 [&>div]:w-full",
} as const;

/** The kind of example. A data table needs more room than a component. */
export type ExampleKind = keyof typeof BOX_CLASSES;

type LoadingExample = ReturnType<typeof loadExample>;

/**
 * The widths in pixels that the preview can take beside the full width: a phone and a tablet.
 * The smallest comes first, because `useFittingWidths` keeps the start of the list.
 */
const PREVIEW_WIDTHS = [390, 768] as const;

/**
 * An example starts to load 1500 pixels before it is in view. A table with a server shows ten grey rows
 * for up to 1200 milliseconds, and its height changes when its rows arrive. The distance gives it time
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

/** Returns the `PREVIEW_WIDTHS` that fit in an element, and follows its size. The first render gets none. */
function useFittingWidths(ref: RefObject<HTMLElement | null>) {
  // The state is a count and not the width in pixels, so a resize renders the example again only
  // when an option appears or disappears.
  const [count, setCount] = useState(0);
  // A layout effect measures before the first paint, so the width switch does not appear late.
  useLayoutEffect(() => {
    const element = ref.current;
    if (element == null) return;
    const measure = () => {
      const available = element.clientWidth;
      setCount(PREVIEW_WIDTHS.filter((option) => option <= available).length);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return PREVIEW_WIDTHS.slice(0, count);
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
  const widths = useFittingWidths(rootRef);
  const isPreview = tab === "preview";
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
  height,
}: {
  /** The folder of the example inside `src/examples`. */
  folder: string;
  example: ExampleDoc;
  kind: ExampleKind;
  /** The measured height of the example. Null for one that nobody has measured yet. */
  height: ExampleHeight | null;
}) {
  const { file, title, text } = example;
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
      <Typography variant="h6" render={<h2 />}>
        {title}
      </Typography>
      <Typography color="muted" variant="body2">
        <InlineText text={text} />
      </Typography>
      {demo}
    </section>
  );
}
