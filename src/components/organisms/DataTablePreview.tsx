import { lazy, Suspense } from "react";
import { Skeleton } from "@romardoinog/harmos-ui";
import { ClientOnly } from "@tanstack/react-router";

// The data table is its own package, so the home page loads it after the first paint.
const Orders = lazy(() => import("../../examples/home/Orders"));

const PLACEHOLDER = (
  <Skeleton
    variant="rounded"
    height={480}
    width="100%"
    // The corner of the table that takes its place.
    className="rounded-3xl"
  />
);

/** A running data table with orders. */
export default function DataTablePreview() {
  return (
    // The HTML file of the build holds the placeholder. Without `ClientOnly`, the build would wait
    // for the table and write it into the file, and the page would need its code before the first paint.
    <ClientOnly fallback={PLACEHOLDER}>
      <Suspense fallback={PLACEHOLDER}>
        <Orders />
      </Suspense>
    </ClientOnly>
  );
}
