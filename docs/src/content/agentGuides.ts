import { AGENT_LINES } from "../constants/agentLines";
import COMPONENTS_TEXT from "../generated/agents/harmos-ui/AGENTS.md?raw";
import DATA_TABLE_TEXT from "../generated/agents/harmos-ui-data-table/AGENTS.md?raw";

/** The guide for AI agents that one package brings. */
export interface AgentGuide {
  /** What an app writes into its own `AGENTS.md`. */
  line: string;
  /** The Markdown, without its first heading, because the page has its own title. */
  text: string;
  /** Where the site keeps the files of the package. */
  folder: string;
  /** The other files, beside `AGENTS.md`. */
  files: ReadonlyArray<{ name: string; title: string }>;
}

function removeTitle(text: string): string {
  return text.replace(/^# .+\n+/, "");
}

/** The agent guides by package. The script `copyAgentGuides.ts` writes their files. */
export const AGENT_GUIDES = {
  components: {
    line: AGENT_LINES.components,
    text: removeTitle(COMPONENTS_TEXT),
    folder: "/harmos-ui",
    files: [
      { name: "EXAMPLES.md", title: "Examples" },
      { name: "CUSTOMIZING.md", title: "Customizing" },
    ],
  },
  dataTable: {
    line: AGENT_LINES.dataTable,
    text: removeTitle(DATA_TABLE_TEXT),
    folder: "/harmos-ui-data-table",
    files: [{ name: "EXAMPLES.md", title: "Examples" }],
  },
} as const satisfies Record<string, AgentGuide>;
