import { type ReactNode } from "react";
import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { AGENT_LINES } from "../../constants/agentLines";
import { THEME_CODE, THEME_CSS } from "../../constants/siteTheme";
import { DOCS_BY_GROUP } from "../../content/componentDocs";
import CodeBlock from "../molecules/CodeBlock";
import PageIndex from "../molecules/PageIndex";
import ComponentShowcase from "../organisms/ComponentShowcase";
import DataTablePreview from "../organisms/DataTablePreview";

const MATERIAL_CODE = `import { Button } from "@mui/material";

<Button variant="outlined" color="error" sx={{ mt: 2 }}>
  Delete
</Button>`;

const HARMOS_UI_CODE = `import { Button } from "@romardoinog/harmos-ui";

<Button variant="outlined" color="error" className="mt-4">
  Delete
</Button>`;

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

function CodeCompare() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-3">
        <Typography variant="subtitle2" render={<h3 />}>
          Material UI
        </Typography>
        <CodeBlock code={MATERIAL_CODE} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <Typography variant="subtitle2" render={<h3 />}>
          Harmos UI
        </Typography>
        <CodeBlock code={HARMOS_UI_CODE} />
      </div>
    </div>
  );
}

/** The home page: what Harmos UI is, components in use, and the way into both packages. */
export default function HomeView() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-24 px-4 pt-14 pb-24 sm:px-8 sm:pt-20">
      <title>Harmos UI</title>
      <div className="flex flex-col gap-12">
        <header className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
          <Typography variant="h1" className="text-balance">
            Change the theme, and every part follows
          </Typography>
          <div className="flex flex-col items-start gap-6">
            <Typography color="muted">
              Harmos UI is a set of React components with the API of Material
              UI. Tailwind CSS styles them. They work on a phone and on a
              computer.
            </Typography>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="contained"
                size="large"
                render={
                  <Link to="/guides/$slug" params={{ slug: "installation" }} />
                }
              >
                Install Harmos UI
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
        <ComponentShowcase />
      </div>
      <Section
        title="One place for the look"
        text="A theme sets the defaults, the classes and new variants of each component by its name. CSS variables set the colours and the corners. These lines fill every button and make every corner straight."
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
        title="Data table"
        text="This second package shows a large quantity of data. Its API is similar to the MUI X Data Grid. On a phone, each row becomes a card."
        action={
          <Button variant="outlined" render={<Link to="/data-table" />}>
            See the data table
          </Button>
        }
      >
        <DataTablePreview />
      </Section>
      <Section
        title="Coming from Material UI"
        text="Most of your code stays the same. Change the import, and replace sx with Tailwind classes."
        action={
          <Button
            variant="outlined"
            render={
              <Link to="/guides/$slug" params={{ slug: "from-material-ui" }} />
            }
          >
            Read the guide
          </Button>
        }
      >
        <CodeCompare />
      </Section>
      <Section
        title="Ready for AI agents"
        text="Each package contains a guide for AI agents, for example Claude Code. An agent reads the guide before it writes a screen. Then it uses the correct component, and the theme controls the look."
        action={
          <Button
            variant="outlined"
            render={<Link to="/guides/$slug" params={{ slug: "ai-agents" }} />}
          >
            Set up an agent
          </Button>
        }
      >
        <CodeBlock code={AGENT_LINES.components} language="md" />
      </Section>
      <Section
        title="Every component"
        text="Each page shows live examples, their code and the API."
        action={null}
      >
        <PageIndex
          groups={DOCS_BY_GROUP}
          renderLink={(slug) => (
            <Link to="/components/$slug" params={{ slug }} />
          )}
        />
      </Section>
    </main>
  );
}
