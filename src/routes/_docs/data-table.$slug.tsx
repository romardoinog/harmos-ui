import { createFileRoute } from "@tanstack/react-router";

import DataTableView from "../../components/templates/DataTableView";
import { loadPage } from "../../utils/loadPage";

/** The page of one feature of the data table. */
export const Route = createFileRoute("/_docs/data-table/$slug")({
  loader: ({ params }) => loadPage("data-table", params.slug),
  component: DataTableView,
});
