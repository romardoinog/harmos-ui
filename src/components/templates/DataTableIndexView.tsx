import { Button, Link as TextLink, Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { DATA_TABLE_DOCS } from "../../content/dataTableDocs";
import { getPageLink } from "../../utils/getPageLink";
import PageHead from "../atoms/PageHead";
import CodeBlock from "../molecules/CodeBlock";
import DataTablePageIndex from "../organisms/DataTablePageIndex";
import DataTablePreview from "../organisms/DataTablePreview";

const STYLES_CODE = `@import "@romardoinog/harmos-ui/styles.css";
@import "@romardoinog/harmos-ui-data-table/styles.css";`;

const PAGES_WITH_EXAMPLES = DATA_TABLE_DOCS.filter(
  ({ examples }) => examples.length > 0,
).length;

function renderPageLink(slug: string) {
  return <Link {...getPageLink("dataTable", slug)} />;
}

/** The overview of the data table: a running table, every feature and the install. */
export default function DataTableIndexView() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-14">
      <PageHead
        title="Data table"
        description="A React table for a lot of data. A person can sort, filter, group, edit and export the rows. It uses the components and the theme of Harmos UI."
      />
      <header className="flex flex-col items-start gap-4">
        <Typography variant="h3" render={<h1 />}>
          Data table
        </Typography>
        <Typography className="max-w-2xl" color="muted">
          A table for a lot of data. A person can sort, filter, group, edit and
          export the rows. It is its own package,
          @romardoinog/harmos-ui-data-table, and it uses the components and the
          theme of Harmos UI.
        </Typography>
        <div className="flex flex-wrap gap-3">
          <Button variant="contained" render={renderPageLink("start")}>
            Build a first table
          </Button>
          <Button variant="outlined" render={renderPageLink("reference")}>
            See all props
          </Button>
        </div>
      </header>
      <DataTablePreview />
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Typography variant="h5" render={<h2 />}>
            Every page
          </Typography>
          <Typography color="muted">
            {PAGES_WITH_EXAMPLES} pages with live examples. The search also
            finds a prop, a column option or a method by its name.
          </Typography>
        </div>
        <DataTablePageIndex heading="h3" />
      </section>
      <section className="flex flex-col gap-4">
        <Typography variant="h5" render={<h2 />}>
          Install
        </Typography>
        <Typography color="muted">
          Install both packages as in the guide{" "}
          <TextLink
            underline="always"
            render={
              <Link to="/guides/$slug" params={{ slug: "installation" }} />
            }
          >
            Installation
          </TextLink>
          . Then import the styles of the data table after the styles of Harmos
          UI.
        </Typography>
        <CodeBlock code={STYLES_CODE} language="css" />
      </section>
    </div>
  );
}
