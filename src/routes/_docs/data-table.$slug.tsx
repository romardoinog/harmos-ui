import { createFileRoute } from "@tanstack/react-router";

import DataTableView from "../../components/templates/DataTableView";

/** The page of one feature of the data table. */
export const Route = createFileRoute("/_docs/data-table/$slug")({
  component: DataTableView,
});
