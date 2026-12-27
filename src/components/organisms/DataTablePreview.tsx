import { lazy, Suspense } from "react";
import { Skeleton, Link as TextLink, Typography } from "@romardoinog/harmos-ui";
import { ClientOnly, Link } from "@tanstack/react-router";

import { getPageLink } from "../../utils/getPageLink";

// The data table is its own package, so the home page loads it after the first paint.
const Orders = lazy(() => import("../../examples/home/Orders"));

/**
 * The heights in pixels of the switch, the space below it and a table with 5 rows. A box below
 * `@2xl` shows cards. A card is 213 high, but the table counts 264 until the card comes near the
 * view, so the 1396 is for 3 measured cards and 2 others. Below 19rem, the footer has a second line.
 */
const PLACEHOLDER_HEIGHTS = "h-[1436px] @min-[19rem]:h-[1396px] @2xl:h-[444px]";

const PLACEHOLDER = (
  // The table picks cards by its own width and not by the one of the screen, so this box does too.
  <div className="@container">
    <Skeleton
      variant="rounded"
      width="100%"
      // The corner is the one of the table that takes its place.
      className={`rounded-3xl ${PLACEHOLDER_HEIGHTS}`}
    />
  </div>
);

/** A running data table with orders, and a link to the page about compact cards. */
export default function DataTablePreview() {
  return (
    <div className="flex flex-col gap-4">
      {/* The HTML file of the build holds the placeholder. Without `ClientOnly`, the build would wait
          for the table and write it into the file, and the page would need its code before the first paint. */}
      <ClientOnly fallback={PLACEHOLDER}>
        <Suspense fallback={PLACEHOLDER}>
          <Orders />
        </Suspense>
      </ClientOnly>
      <Typography variant="body2" color="muted">
        A card shows every column. For a compact card, see{" "}
        <TextLink
          underline="always"
          render={<Link {...getPageLink("dataTable", "list-view")} />}
        >
          List view and cards
        </TextLink>
        .
      </Typography>
    </div>
  );
}
