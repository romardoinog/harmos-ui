import { useParams } from "@tanstack/react-router";

import { getComponentDoc } from "../../content/componentDocs";
import DocArticle from "../organisms/DocArticle";
import NotFoundView from "./NotFoundView";

/** The page of one component: the examples, then the API. */
export default function ComponentView() {
  const { slug } = useParams({ from: "/_docs/components/$slug" });
  const doc = getComponentDoc(slug);
  if (doc == null) return <NotFoundView />;
  return <DocArticle doc={doc} folder={slug} />;
}
