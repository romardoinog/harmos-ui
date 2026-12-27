import {
  type DataSource,
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";

interface Message {
  id: string;
  sender: string;
  subject: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<Message>> = [
  { field: "sender", headerName: "From" },
  { field: "subject", headerName: "Subject" },
];

const SENDERS = ["Ana Reyes", "Ben Cruz", "Carla Santos"] as const;

const MESSAGES: ReadonlyArray<Message> = Array.from(
  { length: 110 },
  (_, index) => ({
    id: String(index + 1),
    sender: SENDERS[index % SENDERS.length] ?? "Ana Reyes",
    subject: `Message ${index + 1}`,
  }),
);

/** Stands for a server that knows only if more rows follow. */
const MESSAGE_SOURCE: DataSource<Message> = {
  async getRows({ start, end }) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return {
      rows: MESSAGES.slice(start, end + 1),
      pageInfo: { hasNextPage: end + 1 < MESSAGES.length },
    };
  },
};

export default function UnknownCount() {
  return (
    <DataTable
      label="Messages"
      dataSource={MESSAGE_SOURCE}
      lazyLoading
      columns={COLUMNS}
      height={400}
      disableColumnSorting
      disableColumnFilter
    />
  );
}
