import { createFileRoute } from "@tanstack/react-router";

import DocsLayout from "../components/templates/DocsLayout";

/** Every page except the home page has the menu at the side. The route adds no part to the address. */
export const Route = createFileRoute("/_docs")({ component: DocsLayout });
