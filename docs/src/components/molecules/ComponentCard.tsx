import { Suspense, use } from "react";
import { Link, Paper, Skeleton, Typography } from "@romardoinog/harmos-ui";
import { Link as RouterLink } from "@tanstack/react-router";

import useExampleLoad, {
  type LoadingExample,
} from "../../hooks/useExampleLoad";
import { type ComponentCardData } from "../../types/page.types";
import { getPageLink } from "../../utils/getPageLink";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineText from "../atoms/InlineText";
import LoadBoundary from "./LoadBoundary";

/**
 * A card starts to load 400 pixels before it is in view. Its tile has a fixed height, so a late
 * example moves nothing, and the short distance keeps most of the 90 examples unloaded until a
 * reader scrolls to them.
 */
const CARD_LOAD_MARGIN = "400px 0px";

/**
 * The running example in the middle of the tile. One that is higher than the tile starts at its top
 * edge, because an auto margin never moves content out at the top. One that is wider starts at the
 * start edge, because `justify-center-safe` centres only what fits.
 */
const TileExample = ({
  loadingExample,
}: {
  loadingExample: LoadingExample;
}) => {
  const { Component } = use(loadingExample);
  return (
    <div className="my-auto flex shrink-0 flex-wrap items-center justify-center-safe gap-4 p-4">
      <Component />
    </div>
  );
};

/**
 * One component on the overview: a tile with a running example of it, and its name, which links to
 * its page. The tile shows the summary if the page has no example or the example fails.
 */
export default function ComponentCard({
  card,
}: {
  card: ComponentCardData<string>;
}) {
  const { slug, title, summary, example } = card;
  const { ref, loadingExample } = useExampleLoad<HTMLDivElement>(
    slug,
    example,
    CARD_LOAD_MARGIN,
  );
  const text = (
    <Typography color="muted" variant="body2" className="my-auto p-4">
      <InlineText text={summary} />
    </Typography>
  );
  const placeholder = <Skeleton variant="rectangular" height="100%" />;
  let preview = placeholder;
  if (example == null) preview = text;
  else if (loadingExample != null) {
    preview = (
      <LoadBoundary fallback={text}>
        <Suspense fallback={placeholder}>
          <TileExample loadingExample={loadingExample} />
        </Suspense>
      </LoadBoundary>
    );
  }
  return (
    <Paper ref={ref} className="relative overflow-hidden">
      {/* `inert` keeps the focus and the press out of the example, and `relative isolate` keeps its
          positioned parts inside the tile and under the link. */}
      <div
        inert
        aria-hidden="true"
        className="relative isolate flex h-40 flex-col overflow-hidden bg-surface"
      >
        {preview}
      </div>
      <div className="border-t border-line px-4 py-3 text-sm font-medium">
        {/* The link covers the card. The tile is not inside it, so no control sits in a link. */}
        <Link
          color="inherit"
          className="after:absolute after:inset-0"
          render={<RouterLink {...getPageLink("component", slug)} />}
        >
          {toTitleCase(title)}
        </Link>
      </div>
    </Paper>
  );
}
