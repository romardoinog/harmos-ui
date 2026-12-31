import { useState } from "react";
import { Pagination } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
  type PaginationModel,
} from "@romardoinog/harmos-ui-data-table";

interface Photo {
  id: string;
  file: string;
  place: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Photo>> = [
  { field: "file", headerName: "File" },
  { field: "place", headerName: "Place" },
];

const PLACES = ["Beach", "Forest", "City"] as const;

const PHOTOS: ReadonlyArray<Photo> = Array.from({ length: 18 }, (_, index) => ({
  id: String(index + 1),
  file: `photo-${index + 1}.jpg`,
  place: PLACES[index % PLACES.length] ?? "Beach",
}));

export default function OwnControls() {
  const [paginationModel, setPaginationModel] = useState<PaginationModel>({
    page: 0,
    pageSize: 4,
  });
  const { page, pageSize } = paginationModel;
  return (
    <>
      <DataTable
        label="Photos"
        rows={PHOTOS}
        columns={COLUMNS}
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        hideFooter
      />
      {/* The table counts its pages from 0, and `Pagination` counts from 1. */}
      <Pagination
        aria-label="Pages of the photos"
        page={page + 1}
        count={Math.ceil(PHOTOS.length / pageSize)}
        onChange={(next) => setPaginationModel({ page: next - 1, pageSize })}
      />
    </>
  );
}
