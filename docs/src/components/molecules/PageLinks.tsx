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
}

/** A list of links to pages. */
export default function PageLinks(props: PageLinksProps) {
  const { docs, renderLink, isWide = false } = props;
  const layout = isWide
    ? "grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4"
    : "flex flex-col";
  return (
    <ul className={`gap-y-2 text-sm ${layout}`}>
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
