import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { TAGLINE } from "../../constants/site";
import { COMPONENT_PAGES } from "../../generated/pageList";
import CodeBlock from "../molecules/CodeBlock";

/** The top of the home page: one centred column with the title, the way into the docs and the install command. */
export default function HomeHero({
  installCommand,
}: {
  installCommand: string;
}) {
  return (
    <header className="flex flex-col items-center gap-6 text-center">
      <div className="flex flex-col gap-3">
        <Typography variant="overline" color="muted">
          {TAGLINE}
        </Typography>
        <Typography variant="h1" className="text-balance">
          Change the theme, and every part follows
        </Typography>
      </div>
      <Typography color="muted" className="max-w-2xl">
        HARMOS UI is a design system for React, built on Base UI and Tailwind
        CSS. The components and the theme hold the class names, so your screens
        stay short and a new look is a small edit.
      </Typography>
      <div className="flex flex-wrap justify-center gap-3">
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
      {/* The hero centres its text. Code reads from the start edge, so this box sets the alignment back. */}
      <div className="w-full max-w-2xl text-start">
        <CodeBlock code={installCommand} language="bash" />
      </div>
      <Typography variant="body2" color="muted">
        {COMPONENT_PAGES.length} components · 1 data table · light and dark mode
      </Typography>
    </header>
  );
}
