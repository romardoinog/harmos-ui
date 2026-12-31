import { Typography } from "@romardoinog/harmos-ui";

import { COMPONENT_PAGES, DATA_TABLE_PAGES } from "../../generated/pageList";
import PageHead from "../atoms/PageHead";
import SiteIndex from "../organisms/SiteIndex";

/** The overview of the components: every page of both packages by group. */
export default function ComponentsIndexView() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <PageHead
        title="Components"
        description="Every component of HARMOS UI and every page of its data table, by group, with live examples, their code and the API."
      />
      <header className="flex flex-col gap-3">
        <Typography variant="h3" render={<h1 />}>
          Components
        </Typography>
        <Typography className="max-w-2xl" color="muted">
          {COMPONENT_PAGES.length} pages of the package @romardoinog/harmos-ui,
          and {DATA_TABLE_PAGES.length} pages of the package
          @romardoinog/harmos-ui-data-table. Most pages show live examples,
          their code and the API.
        </Typography>
      </header>
      <section className="flex flex-col gap-6">
        <Typography variant="h5" render={<h2 />}>
          Every Component
        </Typography>
        <SiteIndex />
      </section>
    </div>
  );
}
