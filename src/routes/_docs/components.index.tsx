import { createFileRoute } from "@tanstack/react-router";

import ComponentsIndexView from "../../components/templates/ComponentsIndexView";

/** The first page of the components half. */
export const Route = createFileRoute("/_docs/components/")({
  component: ComponentsIndexView,
});
