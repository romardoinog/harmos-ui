import { createFileRoute } from "@tanstack/react-router";

import GuideView from "../../components/templates/GuideView";

/** The page of one guide. */
export const Route = createFileRoute("/_docs/guides/$slug")({
  component: GuideView,
});
