import { type ReactNode } from "react";
import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { SKILL_COMMAND } from "../../constants/agentLines";
import { THEME_CODE, THEME_CSS } from "../../constants/siteTheme";
import { toTitleCase } from "../../utils/toTitleCase";
import CodeBlock from "../molecules/CodeBlock";
import ComponentShowcase from "../organisms/ComponentShowcase";
import DataTablePreview from "../organisms/DataTablePreview";
import SiteIndex from "../organisms/SiteIndex";

/** The text for a search engine. */
const DESCRIPTION =
  "The documentation of HARMOS UI, a design system for React, built on Base UI and Tailwind CSS.";

function Section({
  title,
  text,
  action,
  children,
}: {
  title: string;
  text: string;
  /** The link to the pages of the section. */
  action: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="flex max-w-2xl flex-col gap-3">
          <Typography variant="h3" render={<h2 />}>
            {title}
          </Typography>
          <Typography color="muted">{text}</Typography>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

const Intro = () => (
  <header className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
    <Typography variant="h1" className="text-balance">
      Change the theme, and every part follows
    </Typography>
    <div className="flex flex-col items-start gap-6">
      <Typography color="muted">
        HARMOS UI is a design system for React, built on Base UI and Tailwind
        CSS. The components and the theme hold the class names, so your screens
        stay short and a new look is a small edit.
      </Typography>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="contained"
          size="large"
          render={<Link to="/guides/$slug" params={{ slug: "installation" }} />}
        >
          Install HARMOS UI
        </Button>
        <Button
          variant="outlined"
          size="large"
          render={<Link to="/components" />}
        >
          See the components
        </Button>
      </div>
    </div>
  </header>
);

const AgentSection = () => (
  <Section
    title={toTitleCase("Ready for AI agents")}
    text="One skill teaches Claude Code, Codex and Antigravity what HARMOS UI looks like, which component to use and how to install it. After the install, the agent reads the guide inside the package, which matches the installed version."
    action={
      <Button
        variant="outlined"
        render={<Link to="/guides/$slug" params={{ slug: "ai-agents" }} />}
      >
        Set up an agent
      </Button>
    }
  >
    <CodeBlock code={SKILL_COMMAND} language="bash" />
  </Section>
);

/** The home page: what HARMOS UI is, components in use, and the way into both packages. */
export default function HomeView() {
  return (
    <main
      // The skip link in `SiteLayout` leads to this id.
      id="content"
      // Without it, the element takes no focus, and the skip link would only scroll.
      tabIndex={-1}
      className="mx-auto flex w-full max-w-7xl scroll-mt-16 flex-col gap-24 px-4 pt-14 pb-24 focus-visible:outline-none sm:px-8 sm:pt-20"
    >
      <title>HARMOS UI</title>
      <meta name="description" content={DESCRIPTION} />
      <div className="flex flex-col gap-12">
        <Intro />
        <ComponentShowcase />
      </div>
      <Section
        title={toTitleCase("One place for the look")}
        text="A theme sets the defaults, the classes and new variants of each component by its name. CSS variables set the colours and the corners. These lines fill every button and make every corner straight, and no screen changes."
        action={
          <Button
            variant="outlined"
            render={<Link to="/guides/$slug" params={{ slug: "theme" }} />}
          >
            Set up a theme
          </Button>
        }
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <CodeBlock code={THEME_CODE} />
          <CodeBlock code={THEME_CSS} language="css" />
        </div>
      </Section>
      <Section
        title={toTitleCase("Data table")}
        text="This second package shows a large quantity of data. A person can sort, filter, edit and export the rows. On a phone, each row becomes a card."
        action={
          <Button variant="outlined" render={<Link to="/data-table" />}>
            See the data table
          </Button>
        }
      >
        <DataTablePreview />
      </Section>
      <AgentSection />
      <Section
        title={toTitleCase("Every component")}
        text="Most pages of both packages show live examples, their code and the API."
        action={null}
      >
        <SiteIndex />
      </Section>
    </main>
  );
}
