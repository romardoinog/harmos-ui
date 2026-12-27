import { createFileRoute } from "@tanstack/react-router";

import ComponentsAgentGuideView from "../../components/templates/ComponentsAgentGuideView";

/** The agent guide of the components. It comes from the package, so it has a page of its own. */
export const Route = createFileRoute("/_docs/guides/agent-guide")({
  component: ComponentsAgentGuideView,
});
