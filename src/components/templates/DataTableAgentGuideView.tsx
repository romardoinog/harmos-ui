import { AGENT_GUIDES } from "../../content/agentGuides";
import { getDataTableDoc } from "../../content/dataTableDocs";
import AgentGuideArticle from "../organisms/AgentGuideArticle";
import NotFoundView from "./NotFoundView";

/** The page of the agent guide that the data table brings. */
export default function DataTableAgentGuideView() {
  const doc = getDataTableDoc("agent-guide");
  if (doc == null) return <NotFoundView />;
  return (
    <AgentGuideArticle
      title={doc.title}
      summary={doc.summary}
      guide={AGENT_GUIDES.dataTable}
    />
  );
}
