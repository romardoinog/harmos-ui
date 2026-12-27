import { createFileRoute } from "@tanstack/react-router";

import HomeView from "../components/templates/HomeView";

/** The home page. */
export const Route = createFileRoute("/")({ component: HomeView });
