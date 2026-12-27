import { lazy, Suspense } from "react";
import { Skeleton, Link as TextLink, Typography } from "@romardoinog/harmos-ui";
import { ClientOnly, Link } from "@tanstack/react-router";

import { getPageLink } from "../../utils/getPageLink";

// The data table is its own package, so the home page loads it after the first paint.
const Orders = lazy(() => import("../../examples/home/Orders"));

const PLACEHOLDER = (
  <Skeleton
    variant="rounded"
    // The switch, the space below it and a table with 5 rows, on a wide screen: 42 + 16 + 386.
    height={444}
    width="100%"
    // The corner of the table that takes its place.
    className="rounded-3xl"
  />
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
