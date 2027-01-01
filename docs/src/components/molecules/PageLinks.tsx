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
  /** True shows 12px links in the `ink` colour, as the footer of the start page does. */
  isCompact?: boolean;
}

/** A list of links to pages. */
export default function PageLinks(props: PageLinksProps) {
  const { docs, renderLink, isWide = false, isCompact = false } = props;
  const layout = isWide
    ? "grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:grid-cols-4"
    : "flex flex-col";
  const size = isCompact ? "text-xs" : "text-sm";
  // An `ink` link has no stronger colour for a hover. The underline of `Link` marks the hover.
  const tone = isCompact ? "text-ink" : "text-muted hover:text-ink";
  return (
    <ul className={`gap-y-2 ${size} ${layout}`}>
      {docs.map(({ slug, title }) => (
        <li key={slug}>
          <Link color="inherit" className={tone} render={renderLink(slug)}>
            {toTitleCase(title)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
