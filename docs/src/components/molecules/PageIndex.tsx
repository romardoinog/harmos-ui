import { type ReactElement } from "react";
import { Typography } from "@romardoinog/harmos-ui";

import { getSlug } from "../../utils/getSlug";
import { toTitleCase } from "../../utils/toTitleCase";
import PageLinks, { type PageLinksProps } from "./PageLinks";

/** One group of links in a `PageIndex`. */
interface PageIndexGroup extends Pick<PageLinksProps, "docs"> {
  group: string;
}

interface PageIndexProps {
  groups: ReadonlyArray<PageIndexGroup>;
  /** Returns the router link of a page. */
  renderLink: (slug: string) => ReactElement;
}

/** The links to the pages of one section, by group. Each group has an `h4`, under the `h3` of its section. */
export default function PageIndex({ groups, renderLink }: PageIndexProps) {
  return (
    // The groups fill one column after the other, so a short group leaves no hole.
    <div className="-mb-10 columns-2 gap-x-8 sm:columns-3 lg:columns-4">
      {groups.map(({ group, docs }) => (
        <div
          key={group}
          // Padding and not a margin, because a column drops the margin of its last group.
          className="flex break-inside-avoid flex-col gap-3 pb-10"
        >
          {/* The id lets a link open the page at this group. */}
          <Typography variant="subtitle2" render={<h4 id={getSlug(group)} />}>
            {toTitleCase(group)}
          </Typography>
          <PageLinks docs={docs} renderLink={renderLink} />
        </div>
      ))}
    </div>
  );
}
