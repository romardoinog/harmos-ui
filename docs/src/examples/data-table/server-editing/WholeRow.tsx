import { useMemo, useState } from "react";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Member {
  id: string;
  name: string;
  team: string;
  isActive: boolean;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Member>> = [
  { field: "name", headerName: "Name", editable: true },
  {
    field: "team",
    headerName: "Team",
    type: "singleSelect",
    valueOptions: ["Design", "Sales", "Support"],
    editable: true,
  },
  { field: "isActive", headerName: "Active", type: "boolean", editable: true },
];

const FIRST_MEMBERS: ReadonlyArray<Member> = [
  { id: "1", name: "Andrea Lopez", team: "Design", isActive: true },
  { id: "2", name: "Benjie Chua", team: "Sales", isActive: false },
  { id: "3", name: "Cora Aquino", team: "Support", isActive: true },
];

/** Stands for your server. */
function createMemberSource(onSave: () => void): DataSource<Member> {
  const members = new Map(FIRST_MEMBERS.map((item) => [item.id, item]));
  return {
    async getRows() {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return { rows: [...members.values()], rowCount: members.size };
    },
    async updateRow({ updatedRow }) {
      onSave();
      await new Promise((resolve) => setTimeout(resolve, 600));
      members.set(updatedRow.id, updatedRow);
      return updatedRow;
    },
  };
}

export default function WholeRow() {
  const [saveCount, setSaveCount] = useState(0);
  const dataSource = useMemo(
    () => createMemberSource(() => setSaveCount((count) => count + 1)),
    [],
  );
  return (
    <>
      <DataTable
        label="Members"
        dataSource={dataSource}
        loadingRowCount={3}
        editMode="row"
        columns={COLUMNS}
        disableColumnSorting
        disableColumnFilter
        hideFooter
      />
      <p className="text-sm text-muted">Requests to save: {saveCount}</p>
    </>
  );
}
