import { useState } from "react";
import { FormControlLabel, Switch } from "@romardoinog/harmos-ui";
import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Booking {
  id: string;
  guest: string;
  room: number;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Booking>> = [
  { field: "guest", headerName: "Guest" },
  { field: "room", headerName: "Room", type: "number" },
];

const BOOKINGS: ReadonlyArray<Booking> = [
  { id: "1", guest: "Ana Reyes", room: 204 },
  { id: "2", guest: "Ben Santos", room: 118 },
  { id: "3", guest: "Carla Lim", room: 310 },
];

/** Stands for your server. */
const server = { isOn: false };

const DATA_SOURCE: DataSource<Booking> = {
  async getRows() {
    if (!server.isOn) throw new Error("The server is off.");
    return { rows: BOOKINGS, rowCount: BOOKINGS.length };
  },
};

export default function FailedLoad() {
  const [isOn, setOn] = useState(server.isOn);
  return (
    <>
      <FormControlLabel
        label="The server is on"
        control={
          <Switch
            checked={isOn}
            onChange={(_, checked) => {
              server.isOn = checked;
              setOn(checked);
            }}
          />
        }
      />
      <DataTable
        label="Bookings"
        columns={COLUMNS}
        dataSource={DATA_SOURCE}
        hideFooter
      />
    </>
  );
}
