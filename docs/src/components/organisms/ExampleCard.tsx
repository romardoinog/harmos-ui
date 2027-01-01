import { type CSSProperties, Suspense, use, useId, useState } from "react";
import { Paper, Skeleton, Typography } from "@romardoinog/harmos-ui";

import useExampleLoad, {
  type LoadingExample,
} from "../../hooks/useExampleLoad";
import { type ExampleDoc } from "../../types/docs.types";
import { type ExampleHeight } from "../../types/page.types";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineText from "../atoms/InlineText";
import CodeBlock from "../molecules/CodeBlock";
import ExampleCardBar from "../molecules/ExampleCardBar";
import LoadBoundary from "../molecules/LoadBoundary";
import SectionTitle from "../molecules/SectionTitle";

const BOX_CLASSES = {
  component: "flex-wrap items-center p-5 sm:p-8",
  // A `DataTable`, or a `div` around it, takes the full width. A button above it keeps its size.
  dataTable: "flex-col items-start p-3 sm:p-5 [&>div]:w-full",
} as const;

/** The kind of example. A data table needs more room than a component. */
export type ExampleKind = keyof typeof BOX_CLASSES;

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
  kind,
}: {
  loadingExample: LoadingExample;
  kind: ExampleKind;
}) {
  const { Component, code } = use(loadingExample);
  const codeId = useId();
  const [isCodeOpen, setIsCodeOpen] = useState(false);
  return (
    <Paper className="overflow-hidden">
      {/* The background of a page, so that a card or a panel in the example stands out. */}
      <div className={`flex gap-4 bg-surface ${BOX_CLASSES[kind]}`}>
        <Component />
      </div>
      <ExampleCardBar
        codeId={codeId}
        isOpen={isCodeOpen}
        onToggle={() => setIsCodeOpen(!isCodeOpen)}
      />
      <div id={codeId} hidden={!isCodeOpen} className="border-t border-line">
        {/* The card is the frame. The corners of the card keep the focus ring of the code in view. */}
        <CodeBlock code={code} isShort className="rounded-b-3xl" />
      </div>
    </Paper>
  );
}

/** One example of a page: what it shows, then a card with the running component and its code. */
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
  const { ref, loadingExample } = useExampleLoad<HTMLElement>(folder, file);
  const placeholder = <ExamplePlaceholder height={height} kind={kind} />;
  let demo = placeholder;
  if (loadingExample != null) {
    demo = (
      <LoadBoundary title="This example did not load">
        <Suspense fallback={placeholder}>
          <RunningExample loadingExample={loadingExample} kind={kind} />
        </Suspense>
      </LoadBoundary>
    );
  }
  return (
    <section ref={ref} id={file} className="flex flex-col gap-3">
      <SectionTitle id={file} title={title}>
        <Typography variant="h6" render={<h2 />}>
          {title}
        </Typography>
      </SectionTitle>
      <Typography color="muted" variant="body2">
        <InlineText text={text} />
      </Typography>
      {demo}
    </section>
  );
}
