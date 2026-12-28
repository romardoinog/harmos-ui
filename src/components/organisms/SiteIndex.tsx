import { Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { DOCS_BY_GROUP } from "../../content/componentDocs";
import { DATA_TABLE_DOCS_BY_GROUP } from "../../content/dataTableDocs";
import { getPageLink } from "../../utils/getPageLink";
import PageIndex from "../molecules/PageIndex";

/** The list of every page of both packages: the groups of components, then the data table with its groups. */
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
        <PageIndex
          groups={DATA_TABLE_DOCS_BY_GROUP}
          groupHeading="h4"
          renderLink={(slug) => <Link {...getPageLink("dataTable", slug)} />}
        />
      </div>
    </div>
  );
}
