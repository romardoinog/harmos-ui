import InlineCode from "../atoms/InlineCode";
import StepList, { type Step } from "../molecules/StepList";

const AGENT_STEPS: ReadonlyArray<Step> = [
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
  return <StepList steps={AGENT_STEPS} />;
}
