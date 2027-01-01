import { type ReactNode } from "react";
import { Paper, Typography } from "@romardoinog/harmos-ui";

import { toTitleCase } from "../../utils/toTitleCase";
import InlineCode from "../atoms/InlineCode";

interface Point {
  title: string;
  text: ReactNode;
}

const POINTS: ReadonlyArray<Point> = [
  {
    title: "One theme",
    text: "A theme sets the defaults, the classes and the variants of each component by its name.",
  },
  {
    title: "Behaviour from Base UI",
    text: "Base UI gives the interactive components their keyboard and focus behaviour.",
  },
  {
    title: "One import per component",
    text: "Each component has its own import path. The package is ESM only, so a bundler leaves out the components that an app does not import.",
  },
  {
    title: "Light and dark mode",
    text: (
      <>
        CSS variables hold the colours of both modes. The mode follows the
        system setting or a <InlineCode>data-theme</InlineCode> attribute.
      </>
    ),
  },
];

/** The points of the home page about the parts of HARMOS UI, as cards that stand side by side on a wide screen. */
export default function HomePoints() {
  return (
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {POINTS.map(({ title, text }) => (
        <Paper key={title} className="flex flex-col gap-2 p-6">
          <Typography variant="h6" render={<h3 />}>
            {toTitleCase(title)}
          </Typography>
          <Typography color="muted">{text}</Typography>
        </Paper>
      ))}
    </div>
  );
}
