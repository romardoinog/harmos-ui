import { Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { DATA_TABLE_PAGES_BY_SECTION } from "../../content/pageGroups";
import { getPageLink } from "../../utils/getPageLink";
import { getSlug } from "../../utils/getSlug";
import { toTitleCase } from "../../utils/toTitleCase";
import PageIndex from "../molecules/PageIndex";
import PageLinks from "../molecules/PageLinks";

function renderLink(slug: string) {
  return <Link {...getPageLink("dataTable", slug)} />;
}

interface DataTablePageIndexProps {
  /** The heading element of a section, one level below the heading above the list. */
  heading: "h3" | "h4";
}

/** The links to every data table page, by section. */
export default function DataTablePageIndex(props: DataTablePageIndexProps) {
  const { heading: Heading } = props;
  return DATA_TABLE_PAGES_BY_SECTION.map(({ title, groups }) => (
    <section key={title} className="flex flex-col gap-4">
      {/* The footer of the start page links to this id. */}
      <Typography variant="subtitle1" render={<Heading id={getSlug(title)} />}>
        {toTitleCase(title)}
      </Typography>
      {groups.length === 1 ? (
        // The group has the name of the section, so it needs no title of its own.
        <PageLinks
          docs={groups[0]?.docs ?? []}
          renderLink={renderLink}
          isWide
        />
      ) : (
        <PageIndex
          groups={groups}
          groupHeading={Heading === "h3" ? "h4" : "h5"}
          renderLink={renderLink}
        />
      )}
    </section>
  ));
}
