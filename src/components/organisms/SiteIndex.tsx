import { Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { DOCS_BY_GROUP } from "../../content/componentDocs";
import { getPageLink } from "../../utils/getPageLink";
import PageIndex from "../molecules/PageIndex";
import DataTablePageIndex from "./DataTablePageIndex";

/** The list of every page of both packages: the groups of components, then the data table with its sections. */
export default function SiteIndex() {
  return (
    <div className="flex flex-col gap-10">
      <PageIndex
        groups={DOCS_BY_GROUP}
        renderLink={(slug) => <Link {...getPageLink("component", slug)} />}
      />
      <div className="flex flex-col gap-6">
        <Typography variant="h6" render={<h3 />}>
          Data table
        </Typography>
        <DataTablePageIndex heading="h4" />
      </div>
    </div>
  );
}
