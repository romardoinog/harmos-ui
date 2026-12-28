import { createFileRoute, redirect } from "@tanstack/react-router";

import ComponentView from "../../components/templates/ComponentView";

/** The page of one component. */
export const Route = createFileRoute("/_docs/components/$slug")({
  // The data table had its page here before it got several pages under `/data-table`.
  beforeLoad: ({ params }) => {
    if (params.slug === "data-table") throw redirect({ to: "/data-table" });
  },
  component: ComponentView,
});
