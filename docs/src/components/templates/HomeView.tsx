import { type ReactNode } from "react";
import { Button, Paper, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { SKILL_COMMAND } from "../../constants/agentLines";
import { THEME_CODE, THEME_CSS } from "../../constants/siteTheme";
import { SKIP_TARGET, SKIP_TARGET_CLASS } from "../../constants/skipTarget";
import { toTitleCase } from "../../utils/toTitleCase";
import InlineCode from "../atoms/InlineCode";
import CodeBlock from "../molecules/CodeBlock";
import ComponentShowcase from "../organisms/ComponentShowcase";
import DataTablePreview from "../organisms/DataTablePreview";
import HomeFooter from "../organisms/HomeFooter";
import HomeHero from "../organisms/HomeHero";
import HomePoints from "../organisms/HomePoints";

/** The text for a search engine. */
const DESCRIPTION =
  "The documentation of HARMOS UI, a design system for React, built on Base UI and Tailwind CSS.";

const INSTALL_COMMAND = "bun add @romardoinog/harmos-ui";

interface Step {
  title: string;
  text: ReactNode;
  code: string;
  language: string;
}

const STEPS: ReadonlyArray<Step> = [
  {
    title: "Add the registry",
    text: (
      <>
        Add both lines to <InlineCode>.npmrc</InlineCode>. Set{" "}
        <InlineCode>GITHUB_PACKAGES_TOKEN</InlineCode> to a GitHub token with
        the scope <InlineCode>read:packages</InlineCode>.
      </>
    ),
    // The second line passes the token. Without it, the registry answers 401 for the install of step 2.
    code: `@romardoinog:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=\${GITHUB_PACKAGES_TOKEN}`,
    // The highlighter has no `ini` grammar, so this code stays plain. The default `tsx` colours the text after `https:` as a comment.
    language: "ini",
  },
  {
    title: "Install the package",
    text: "The data table is a second package with the same steps.",
    code: INSTALL_COMMAND,
    language: "bash",
  },
  {
    title: "Import the styles",
    text: "Import Tailwind CSS first, then both style files of HARMOS UI.",
    // `baseline.css` holds the page colours and the default focus ring.
    code: `@import "tailwindcss";
@import "@romardoinog/harmos-ui/styles.css";
@import "@romardoinog/harmos-ui/baseline.css";`,
    language: "css",
  },
];

/** A section with its title row above the content, or in two halves side by side from `lg`. */
const SECTION_CLASSES = {
  stacked: {
    root: "flex flex-col gap-8",
    header: "flex flex-wrap items-end justify-between gap-x-8 gap-y-4",
  },
  halves: {
    root: "grid items-center gap-8 lg:grid-cols-2",
    header: "flex flex-col items-start gap-4",
  },
} as const;

interface SectionProps {
  title: string;
  text: string;
  /** The link to the pages of the section. */
  action: ReactNode;
  /** With `halves`, the title, text and link are the start half and the children are the end half. */
  layout?: keyof typeof SECTION_CLASSES;
  children: ReactNode;
}

function Section({
  title,
  text,
  action,
  layout = "stacked",
  children,
}: SectionProps) {
  const classes = SECTION_CLASSES[layout];
  return (
    <section className={classes.root}>
      <header className={classes.header}>
        <div className="flex max-w-2xl flex-col gap-3">
          <Typography variant="h3" render={<h2 />}>
            {title}
          </Typography>
          <Typography color="muted">{text}</Typography>
        </div>
        {action}
      </header>
      {/* `min-w-0` lets a long line of code scroll inside its block instead of widening the page. */}
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </section>
  );
}

const AgentSection = () => (
  <Section
    layout="halves"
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

const StepsSection = () => (
  <Section
    title={toTitleCase("Start in three steps")}
    text="Both packages are on GitHub Packages, so the first step gives your package manager access."
    action={
      <Button
        variant="outlined"
        render={<Link to="/guides/$slug" params={{ slug: "installation" }} />}
      >
        Read the installation guide
      </Button>
    }
  >
    <ol className="grid gap-8 lg:grid-cols-3">
      {STEPS.map(({ title, text, code, language }, index) => (
        <Paper
          key={title}
          render={<li />}
          // `min-w-0` lets a long line of code scroll inside its block instead of widening the card.
          className="flex min-w-0 flex-col gap-3 p-6"
        >
          {/* A screen reader reads the number too: Safari can drop the list when it has no markers. */}
          <span className="grid size-7 place-items-center rounded-lg bg-ink/10 text-sm font-semibold">
            {index + 1}
          </span>
          <Typography variant="h6" render={<h3 />}>
            {toTitleCase(title)}
          </Typography>
          <Typography color="muted">{text}</Typography>
          <CodeBlock code={code} language={language} />
        </Paper>
      ))}
    </ol>
  </Section>
);

/** The home page: what HARMOS UI is, components in use, the way into both packages, and the footer with the directory. */
export default function HomeView() {
  return (
    <>
      <main
        {...SKIP_TARGET}
        // The gutters are the ones of the navbar `Toolbar`, so the content lines up with it.
        className={`flex w-full flex-col gap-24 px-4 pt-14 pb-24 sm:px-6 sm:pt-20 ${SKIP_TARGET_CLASS}`}
      >
        <title>HARMOS UI</title>
        <meta name="description" content={DESCRIPTION} />
        <div className="flex flex-col gap-12">
          <HomeHero installCommand={INSTALL_COMMAND} />
          <ComponentShowcase />
        </div>
        {/* The hero and the showcase take the full width. A narrower box keeps the two halves of a row readable on a wide monitor. */}
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-24">
          <Section
            title={toTitleCase("What you get")}
            text="The parts of HARMOS UI that shape how you build a screen."
            action={null}
          >
            <HomePoints />
          </Section>
          <Section
            layout="halves"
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
            <CodeBlock code={THEME_CODE} />
            <CodeBlock code={THEME_CSS} language="css" />
          </Section>
          <Section
            title={toTitleCase("Data table")}
            text="This second package shows many rows. A person can sort, filter, edit and export the rows. On a phone, each row becomes a card."
            action={
              <Button variant="outlined" render={<Link to="/data-table" />}>
                See the data table
              </Button>
            }
          >
            <DataTablePreview />
          </Section>
          <AgentSection />
          <StepsSection />
        </div>
      </main>
      <HomeFooter />
    </>
  );
}
