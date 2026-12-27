import { createFileRoute } from "@tanstack/react-router";

import DataTableAgentGuideView from "../../components/templates/DataTableAgentGuideView";

/** The agent guide of the data table. It comes from the package, so it has a page of its own. */
export const Route = createFileRoute("/_docs/data-table/agent-guide")({
  component: DataTableAgentGuideView,
});
