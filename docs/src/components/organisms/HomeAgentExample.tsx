import {
  Card,
  CardContent,
  CardHeader,
  FormControlLabel,
  Switch,
  Tab,
  TabPanel,
  Tabs,
  Trace,
  TraceItem,
} from "@romardoinog/harmos-ui";

import useColorMode from "../../hooks/useColorMode";
import InlineCode from "../atoms/InlineCode";
import {
  WINDOW_BAR_CLASS,
  WINDOW_FRAME_CLASS,
  WindowDots,
} from "../molecules/WindowFrame";

const AGENTS = [
  {
    id: "claude-code",
    label: "Claude Code",
    skillFolder: ".claude/skills/harmos-ui",
  },
  { id: "codex", label: "Codex", skillFolder: ".agents/skills/harmos-ui" },
  {
    id: "antigravity",
    label: "Antigravity",
    skillFolder: ".agents/skills/harmos-ui",
  },
] as const;

// The tab is as high as a `WindowTab`. The pseudo-element makes it 46px high for a finger. The focus
// ring is inside the tab, because a list that scrolls cuts a ring outside it.
const TAB_CLASS =
  "relative min-h-0 rounded-md border border-transparent px-2 py-1 font-mono text-xs pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2.5 data-active:border-line data-active:bg-card data-active:text-ink focus-visible:outline-solid focus-visible:outline-(length:--focus-width) focus-visible:-outline-offset-(--focus-width) focus-visible:outline-(--focus-color,var(--tone-text,currentColor)) sm:px-2.5";

interface AgentPanelProps {
  agent: (typeof AGENTS)[number];
  isDark: boolean;
  onToggle: () => void;
}

const AgentPanel = ({ agent, isDark, onToggle }: AgentPanelProps) => {
  return (
    <TabPanel value={agent.id} className="flex flex-col gap-4 p-4">
      <p className="flex gap-2 text-sm">
        <span aria-hidden="true" className="text-muted">
          &gt;
        </span>
        Add a settings card with a switch for dark mode.
      </p>
      <Trace>
        <TraceItem
          title="Read the skill"
          description={
            <InlineCode>{`${agent.skillFolder}/SKILL.md`}</InlineCode>
          }
        />
        <TraceItem
          title="Read the guide"
          description={
            <InlineCode>
              node_modules/@romardoinog/harmos-ui/AGENTS.md
            </InlineCode>
          }
        />
        <TraceItem
          title="Picked the components"
          description={
            <>
              <InlineCode>Card</InlineCode> and <InlineCode>Switch</InlineCode>
            </>
          }
        />
      </Trace>
      <Card>
        {/* Level 3 puts the title below the `h2` of the section. */}
        <CardHeader title="Settings" headingLevel={3} />
        <CardContent>
          <FormControlLabel
            label="Dark mode"
            control={<Switch checked={isDark} onChange={onToggle} />}
          />
        </CardContent>
      </Card>
    </TabPanel>
  );
};

/** One request to a coding agent, with a tab per agent: what the agent read and picked, and the result from running components. */
export default function HomeAgentExample() {
  const { isDark, toggle } = useColorMode();

  return (
    <figure aria-label="Example of a request to an agent and its result">
      {/* `Tabs` renders its list of tabs before its panels. So `Tabs` is the frame of the window, and its list is the title bar. */}
      <Tabs
        aria-label="Agent"
        defaultValue="claude-code"
        className={`${WINDOW_FRAME_CLASS} gap-0`}
        classes={{ list: `${WINDOW_BAR_CLASS} gap-2`, indicator: "hidden" }}
        tabs={
          <>
            <WindowDots />
            {AGENTS.map(({ id, label }) => (
              <Tab key={id} value={id} label={label} className={TAB_CLASS} />
            ))}
          </>
        }
      >
        {AGENTS.map((agent) => (
          <AgentPanel
            key={agent.id}
            agent={agent}
            isDark={isDark}
            onToggle={toggle}
          />
        ))}
      </Tabs>
    </figure>
  );
}
