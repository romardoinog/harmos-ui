/** Installs the skill in the folder of an app. An agent can read it before the app has the packages. */
export const SKILL_COMMAND = "npx skills add romardoinog/harmos-ui-skill";

/** The line per package that an app puts into its `AGENTS.md`, so an agent finds the guide. */
export const AGENT_LINES = {
  components:
    "Before you write or change UI, read `node_modules/@romardoinog/harmos-ui/AGENTS.md` and follow it.",
  dataTable:
    "Before you write or change a table, read `node_modules/@romardoinog/harmos-ui-data-table/AGENTS.md` and follow it.",
} as const;
