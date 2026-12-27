import { createFileRoute } from "@tanstack/react-router";

import DataTableIndexView from "../../components/templates/DataTableIndexView";

/** The first page of the data table half. */
export const Route = createFileRoute("/_docs/data-table/")({
  component: DataTableIndexView,
});
