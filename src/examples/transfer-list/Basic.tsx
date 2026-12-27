import { useState } from "react";
import { TransferList } from "@romardoinog/harmos-ui";

const COLUMNS = [
  { value: "title", label: "Title" },
  { value: "author", label: "Author" },
  { value: "year", label: "Year" },
  { value: "pages", label: "Pages" },
  { value: "language", label: "Language" },
];

export default function Basic() {
  const [shown, setShown] = useState<ReadonlyArray<string>>([
    "title",
    "author",
  ]);
  return (
    <TransferList
      options={COLUMNS}
      value={shown}
      onChange={setShown}
      className="w-full"
    />
  );
}
