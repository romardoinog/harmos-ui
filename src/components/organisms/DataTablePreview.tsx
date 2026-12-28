import { lazy, Suspense } from "react";
import { Skeleton, Link as TextLink, Typography } from "@romardoinog/harmos-ui";
import { ClientOnly, Link } from "@tanstack/react-router";

import { getPageLink } from "../../utils/getPageLink";
import LoadBoundary from "../molecules/LoadBoundary";

// The data table is its own package, so the home page loads it after the first paint.
const Orders = lazy(() => import("../../examples/home/Orders"));

/**
 * The heights in pixels of the switch, the space below it and a table with 5 rows, as the table
 * first draws them. A box below `@2xl` shows cards. A card is 213 high, but the table counts 254
 * until the card comes near the view, and the preview starts far below the view. For a finger,
 * the switch, the toolbar and the footer are higher.
 */
const PLACEHOLDER_HEIGHTS =
  "h-[1438px] pointer-coarse:h-[1455px] @2xl:h-[434px] @2xl:pointer-coarse:h-[462px]";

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
        <LoadBoundary title="The table did not load">
          <Suspense fallback={PLACEHOLDER}>
            <Orders />
          </Suspense>
        </LoadBoundary>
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
