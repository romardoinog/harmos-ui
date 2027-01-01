import { Button, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { TAGLINE } from "../../constants/site";

import { ArrowRight } from "lucide-react";

/** The start half of the top of the home page: the title, a short text and the way into the docs. */
export default function HomeHero() {
  return (
    <header className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Typography variant="overline" color="muted" className="text-sm">
          {TAGLINE}
        </Typography>
        <Typography
          variant="h1"
          // From `sm`, the title grows with the window, from 48px up to 64px at a width of 1600px.
          className="text-balance sm:text-[length:clamp(3rem,4vw,4rem)]"
        >
          Change the theme, and every part follows
        </Typography>
      </div>
      <Typography color="muted" className="max-w-2xl text-lg xl:text-xl">
        HARMOS UI is a design system for React, built on Base UI and Tailwind
        CSS. The components and the theme hold the class names, so your screens
        stay short and a new look is a small edit.
      </Typography>
      <div className="flex flex-wrap gap-3">
        <Button
          variant="outlined"
          size="large"
          render={<Link to="/components" />}
        >
          See the components
        </Button>
        <Button
          variant="contained"
          size="large"
          endIcon={<ArrowRight />}
          render={<Link to="/guides/$slug" params={{ slug: "installation" }} />}
        >
          Get started
        </Button>
      </div>
    </header>
  );
}
