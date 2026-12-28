import { AGENT_GUIDES } from "../../content/agentGuides";
import agentGuideDoc from "../../content/data-table/agent-guide";
import AgentGuideArticle from "../organisms/AgentGuideArticle";

/** The page of the agent guide that the data table brings. */
export default function DataTableAgentGuideView() {
  return (
    <AgentGuideArticle
      title={agentGuideDoc.title}
      summary={agentGuideDoc.summary}
      guide={AGENT_GUIDES.dataTable}
    />
  );
}
