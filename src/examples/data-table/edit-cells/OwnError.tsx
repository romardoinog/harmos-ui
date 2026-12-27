import {
  DataTable,
  type DataTableColumn,
  type EditCellParams,
} from "@romardoinog/harmos-ui-data-table";

interface Plan {
  id: string;
  name: string;
  discount: number;
}

function DiscountEditor(params: EditCellParams<Plan>) {
  const { id, field, value, error, tabIndex, api } = params;
  const hasError = typeof error === "string";
  return (
    <div className="flex h-full items-center gap-2 px-4 text-sm">
      <input
        aria-label="Discount in percent"
        aria-invalid={hasError}
        inputMode="numeric"
        tabIndex={tabIndex}
        className="w-12 rounded-lg border border-field bg-card px-2 py-1 text-end outline-accent aria-invalid:border-stop"
        value={String(value ?? "")}
        onChange={(event) => {
          const { value: text } = event.currentTarget;
          void api.setEditCellValue({ id, field, value: text });
        }}
      />
      <span role="status" className={hasError ? "text-stop" : "text-muted"}>
        {hasError ? error : "%"}
      </span>
    </div>
  );
}

const COLUMNS: ReadonlyArray<DataTableColumn<Plan>> = [
  { field: "name", headerName: "Plan" },
  {
    field: "discount",
    headerName: "Discount",
    type: "number",
    align: "start",
    editable: true,
    width: 220,
    valueFormatter: (value) => `${value} %`,
    preProcessEditCellProps: ({ props }) => {
      const { value } = props;
      const isValid = typeof value === "number" && value >= 0 && value <= 50;
      return { ...props, error: isValid ? null : "Use 0 to 50" };
    },
    renderEditCell: (params) => <DiscountEditor {...params} />,
  },
];

const PLANS: ReadonlyArray<Plan> = [
  { id: "1", name: "Monthly", discount: 0 },
  { id: "2", name: "Yearly", discount: 15 },
  { id: "3", name: "School", discount: 40 },
];

export default function OwnError() {
  return <DataTable label="Plans" rows={PLANS} columns={COLUMNS} hideFooter />;
}
