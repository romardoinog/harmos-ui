import { AGENT_GUIDES } from "../../content/agentGuides";
import { getGuideDoc } from "../../content/guideDocs";
import AgentGuideArticle from "../organisms/AgentGuideArticle";
import NotFoundView from "./NotFoundView";

/** The page of the agent guide that the components bring. */
export default function ComponentsAgentGuideView() {
  const guide = getGuideDoc("agent-guide");
  if (guide == null) return <NotFoundView />;
  return (
    <AgentGuideArticle
      title={guide.title}
      summary={guide.summary}
      guide={AGENT_GUIDES.components}
    />
  );
}
