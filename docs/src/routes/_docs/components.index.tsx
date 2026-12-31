import { createFileRoute } from "@tanstack/react-router";

import ComponentsIndexView from "../../components/templates/ComponentsIndexView";

/** The overview of the components, with the list of every page of both packages. */
export const Route = createFileRoute("/_docs/components/")({
  component: ComponentsIndexView,
});
