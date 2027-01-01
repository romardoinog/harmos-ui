import { type ReactElement } from "react";
import { Link } from "@romardoinog/harmos-ui";

import { toTitleCase } from "../../utils/toTitleCase";

/** The props of `PageLinks`. */
export interface PageLinksProps {
  docs: ReadonlyArray<{ slug: string; title: string }>;
  /** Returns the router link of a page. */
  renderLink: (slug: string) => ReactElement;
  /** True puts the links side by side in the columns of a `PageIndex`. */
  isWide?: boolean;
  /** True puts the links in two columns, which a person reads from top to bottom. */
  isPaired?: boolean;
}

/** A list of links to pages. */
export default function PageLinks(props: PageLinksProps) {
  const { docs, renderLink, isWide = false, isPaired = false } = props;
  let layout = "flex flex-col";
  if (isWide) {
    layout = "grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4";
  } else if (isPaired) {
    layout = "grid grid-flow-col grid-cols-2 gap-x-8";
  }
  // With a set count of rows, the links fill the first column before the second, so the list keeps its order from top to bottom.
  const rows = `repeat(${Math.ceil(docs.length / 2)}, auto)`;

  return (
    <ul
      className={`gap-y-2 text-sm ${layout}`}
      style={isPaired && !isWide ? { gridTemplateRows: rows } : undefined}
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
