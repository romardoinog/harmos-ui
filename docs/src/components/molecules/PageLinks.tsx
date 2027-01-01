import { type ReactElement } from "react";
import { Link } from "@romardoinog/harmos-ui";

import { toTitleCase } from "../../utils/toTitleCase";

const LAYOUT_CLASSES = {
  stacked: "flex flex-col",
  wide: "grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4",
  paired: "grid grid-flow-col grid-cols-2 gap-x-8",
} as const;

/** The props of `PageLinks`. */
export interface PageLinksProps {
  docs: ReadonlyArray<{ slug: string; title: string }>;
  /** Returns the router link of a page. */
  renderLink: (slug: string) => ReactElement;
  /** `wide` puts the links side by side in the columns of a `PageIndex`. `paired` puts them in two columns, which a person reads from top to bottom. */
  layout?: keyof typeof LAYOUT_CLASSES;
}

/** A list of links to pages. */
export default function PageLinks(props: PageLinksProps) {
  const { docs, renderLink, layout = "stacked" } = props;
  // With a set count of rows, the links fill the first column before the second, so the list keeps its order from top to bottom.
  const rows = `repeat(${Math.ceil(docs.length / 2)}, auto)`;

  return (
    <ul
      className={`gap-y-2 text-sm ${LAYOUT_CLASSES[layout]}`}
      style={layout === "paired" ? { gridTemplateRows: rows } : undefined}
    >
      {docs.map(({ slug, title }) => (
        <li key={slug}>
          <Link
            color="inherit"
            className="text-muted hover:text-ink"
            render={renderLink(slug)}
          >
            {toTitleCase(title)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
