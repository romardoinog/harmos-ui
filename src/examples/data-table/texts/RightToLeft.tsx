import { DirectionProvider } from "@romardoinog/harmos-ui";
import {
  DataTable,
  type DataTableColumn,
} from "@romardoinog/harmos-ui-data-table";
import arabic from "@romardoinog/harmos-ui-data-table/locales/arabic";

interface City {
  id: string;
  name: string;
  country: string;
}

const COLUMNS: ReadonlyArray<DataTableColumn<City>> = [
  { field: "name", headerName: "المدينة" },
  { field: "country", headerName: "البلد" },
];

const CITIES: ReadonlyArray<City> = [
  { id: "1", name: "القاهرة", country: "مصر" },
  { id: "2", name: "الرياض", country: "السعودية" },
  { id: "3", name: "عمّان", country: "الأردن" },
  { id: "4", name: "الرباط", country: "المغرب" },
];

export default function RightToLeft() {
  return (
    <DirectionProvider direction="rtl">
      <div dir="rtl" lang="ar">
        <DataTable
          label="المدن"
          rows={CITIES}
          columns={COLUMNS}
          localeText={arabic}
          checkboxSelection
          showToolbar
        />
      </div>
    </DirectionProvider>
  );
}
