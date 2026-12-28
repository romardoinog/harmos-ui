import { useLoaderData } from "@tanstack/react-router";

import DocArticle from "../organisms/DocArticle";
import NotFoundView from "./NotFoundView";

/** The page of one feature of the data table: the examples, then the names that belong to it. */
export default function DataTableView() {
  const page = useLoaderData({ from: "/_docs/data-table/$slug" });
  if (page == null) return <NotFoundView />;
  const folder = `data-table/${page.doc.slug}`;
  return <DocArticle page={page} folder={folder} kind="dataTable" />;
}
