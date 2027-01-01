import { type ReactNode } from "react";
import { Typography } from "@romardoinog/harmos-ui";

import { toTitleCase } from "../../utils/toTitleCase";
import InlineCode from "../atoms/InlineCode";

interface AgentStep {
  title: string;
  text: ReactNode;
}

const AGENT_STEPS: ReadonlyArray<AgentStep> = [
  {
    title: "Install the skill",
    text: "Run one command in the folder of the app. It needs Node.js and asks which agents you use.",
  },
  {
    title: "Install the packages",
    text: (
      <>
        The install needs a GitHub token with the scope{" "}
        <InlineCode>read:packages</InlineCode>.
      </>
    ),
  },
  {
    title: "Point the agent to the guides",
    text: (
      <>
        Add two lines to the <InlineCode>AGENTS.md</InlineCode> or{" "}
        <InlineCode>CLAUDE.md</InlineCode> file of the app.
      </>
    ),
  },
];

/** The steps that set up an agent, as text. They show no command, because the command of the skill alone does not set up an app. */
export default function HomeAgentSteps() {
  return (
    <ol className="flex flex-col gap-6">
      {AGENT_STEPS.map(({ title, text }, index) => (
        <li key={title} className="flex gap-4">
          {/* A screen reader reads the number too: Safari can drop the list when it has no markers. */}
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/10 text-sm font-semibold">
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <Typography variant="h6" render={<h3 />}>
              {toTitleCase(title)}
            </Typography>
            <Typography color="muted">{text}</Typography>
          </div>
        </li>
      ))}
    </ol>
  );
}
