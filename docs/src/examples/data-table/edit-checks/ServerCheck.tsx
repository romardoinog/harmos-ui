import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Account {
  id: string;
  person: string;
  username: string;
}

const TAKEN_NAMES: ReadonlySet<string> = new Set(["admin", "ana", "ben"]);

/** Stands for the request that asks your server for a name. */
async function isNameTaken(username: string): Promise<boolean> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return TAKEN_NAMES.has(username.toLowerCase());
}

const COLUMNS: ReadonlyArray<DataTableColumn<Account>> = [
  { field: "person", headerName: "Person" },
  {
    field: "username",
    headerName: "Username",
    editable: true,
    preProcessEditCellProps: async ({ props, row }) => {
      const username = String(props.value);
      // The own name of the person is in use, but only by this row.
      if (username === row.username) return { ...props, error: null };
      const isTaken = await isNameTaken(username);
      return { ...props, error: isTaken ? "This name is in use." : null };
    },
  },
];

const ACCOUNTS: ReadonlyArray<Account> = [
  { id: "1", person: "Ana Cruz", username: "ana" },
  { id: "2", person: "Ben Reyes", username: "ben" },
  { id: "3", person: "Carla Santos", username: "carla.s" },
];

export default function ServerCheck() {
  return (
    <DataTable label="Accounts" rows={ACCOUNTS} columns={COLUMNS} hideFooter />
  );
}
