import { Typography } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

import { COMPONENT_DOCS, DOCS_BY_GROUP } from "../../content/componentDocs";
import PageIndex from "../molecules/PageIndex";

/** The first page of the components half: every component by group. */
export default function ComponentsIndexView() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <title>Components | Harmos UI</title>
      <header className="flex flex-col gap-3">
        <Typography variant="h3" render={<h1 />}>
          Components
        </Typography>
        <Typography className="max-w-2xl" color="muted">
          The {COMPONENT_DOCS.length} pages of the package
          @romardoinog/harmos-ui. Each one has live examples, their code and the
          API.
        </Typography>
      </header>
      <PageIndex
        groups={DOCS_BY_GROUP}
        renderLink={(slug) => <Link to="/components/$slug" params={{ slug }} />}
      />
    </div>
  );
}
