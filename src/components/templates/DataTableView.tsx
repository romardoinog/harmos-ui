import { useParams } from "@tanstack/react-router";

import { getDataTableDoc } from "../../content/dataTableDocs";
import { getDataTableApi } from "../../utils/getDataTableApi";
import DocArticle from "../organisms/DocArticle";
import NotFoundView from "./NotFoundView";

/** The page of one feature of the data table: the examples, then the names that belong to it. */
export default function DataTableView() {
  const { slug } = useParams({ from: "/_docs/data-table/$slug" });
  const doc = getDataTableDoc(slug);
  if (doc == null) return <NotFoundView />;
  return (
    <DocArticle
      doc={doc}
      folder={`data-table/${slug}`}
      dataTableApi={getDataTableApi(doc)}
    />
  );
}
