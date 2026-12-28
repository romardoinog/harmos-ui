import { type ReactElement } from "react";
import { Link, Typography } from "@romardoinog/harmos-ui";

/** One group of links in a `PageIndex`. */
interface PageIndexGroup {
  group: string;
  docs: ReadonlyArray<{ slug: string; title: string }>;
}

/** The links to the pages of one package, by group. */
export default function PageIndex({
  groups,
  groupHeading: GroupHeading = "h3",
  renderLink,
}: {
  groups: ReadonlyArray<PageIndexGroup>;
  /** The heading element of each group, one level below the heading above the list. */
  groupHeading?: "h3" | "h4";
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
          <Typography variant="subtitle2" render={<GroupHeading />}>
            {group}
          </Typography>
          <ul className="flex flex-col gap-2 text-sm">
            {docs.map(({ slug, title }) => (
              <li key={slug}>
                <Link
                  color="inherit"
                  className="text-muted hover:text-ink"
                  render={renderLink(slug)}
                >
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
