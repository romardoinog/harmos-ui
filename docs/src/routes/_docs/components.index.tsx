import { createFileRoute } from "@tanstack/react-router";

import ComponentsIndexView from "../../components/templates/ComponentsIndexView";

/** The overview of the components, with a card for every component. */
export const Route = createFileRoute("/_docs/components/")({
  component: ComponentsIndexView,
});
