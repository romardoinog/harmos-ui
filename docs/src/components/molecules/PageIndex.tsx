import { type ReactElement } from "react";
import { Typography } from "@romardoinog/harmos-ui";

import { getSlug } from "../../utils/getSlug";
import { toTitleCase } from "../../utils/toTitleCase";
import PageLinks, { type PageLinksProps } from "./PageLinks";

/** One group of links in a `PageIndex`. */
interface PageIndexGroup extends Pick<PageLinksProps, "docs"> {
  group: string;
}

/** The links to the pages of one package, by group. */
export default function PageIndex({
  groups,
  groupHeading: GroupHeading = "h3",
  renderLink,
}: {
  groups: ReadonlyArray<PageIndexGroup>;
  /** The heading element of each group, one level below the heading above the list. */
  groupHeading?: "h3" | "h4" | "h5";
  /** Returns the router link of a page. */
  renderLink: (slug: string) => ReactElement;
}) {
  return (
    // The groups fill one column after the other, so a short group leaves no hole.
    <div className="-mb-10 columns-2 gap-x-8 sm:columns-3 lg:columns-4">
      {groups.map(({ group, docs }) => (
        <div
          key={group}
          // Padding and not a margin, because a column drops the margin of its last group.
          className="flex break-inside-avoid flex-col gap-3 pb-10"
        >
          {/* The footer of the start page links to this id. */}
          <Typography
            variant="subtitle2"
            render={<GroupHeading id={getSlug(group)} />}
          >
            {toTitleCase(group)}
          </Typography>
          <PageLinks docs={docs} renderLink={renderLink} />
        </div>
      ))}
    </div>
  );
}
