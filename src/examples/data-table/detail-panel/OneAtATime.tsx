import { useState } from "react";
import {
  DataTable,
  type DataTableColumn,
  type RowId,
  type RowParams,
} from "@romardoinog/harmos-ui-data-table";

interface Course {
  id: string;
  name: string;
  teacher: string;
  about: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Course>> = [
  { field: "name", headerName: "Course" },
  { field: "teacher", headerName: "Teacher" },
];

const COURSES: ReadonlyArray<Course> = [
  {
    id: "1",
    name: "Drawing",
    teacher: "Ella Lim",
    about: "Eight evenings with pencil and ink. Paper is included.",
  },
  {
    id: "2",
    name: "Bread",
    teacher: "Jon Garcia",
    about: "One Saturday in the kitchen. Take a box for your bread.",
  },
  {
    id: "3",
    name: "First aid",
    teacher: "Iris Tan",
    about: "Two mornings with practice in pairs. You get a certificate.",
  },
];

function renderAbout({ row }: RowParams<Course>) {
  return <p className="p-5 text-sm">{row.about}</p>;
}

export default function OneAtATime() {
  const [openIds, setOpenIds] = useState<ReadonlySet<RowId>>(
    () => new Set(["1"]),
  );

  function keepNewest(ids: ReadonlySet<RowId>) {
    setOpenIds(new Set([...ids].filter((id) => !openIds.has(id))));
  }

  return (
    <DataTable
      label="Courses"
      rows={COURSES}
      columns={COLUMNS}
      getDetailPanelContent={renderAbout}
      getDetailPanelHeight={() => "auto"}
      detailPanelExpandedRowIds={openIds}
      onDetailPanelExpandedRowIdsChange={keepNewest}
      hideFooter
    />
  );
}
