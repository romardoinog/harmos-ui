import { createFileRoute } from "@tanstack/react-router";

import DataTableIndexView from "../../components/templates/DataTableIndexView";

/** The overview of the data table, a category of the components. */
export const Route = createFileRoute("/_docs/data-table/")({
  component: DataTableIndexView,
});
