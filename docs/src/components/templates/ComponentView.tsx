import { useLoaderData } from "@tanstack/react-router";

import DocArticle from "../organisms/DocArticle";
import NotFoundView from "./NotFoundView";

/** The page of one component: the examples, then the API. */
export default function ComponentView() {
  const page = useLoaderData({ from: "/_docs/components/$slug" });
  if (page == null) return <NotFoundView />;
  return <DocArticle page={page} folder={page.doc.slug} kind="component" />;
}
