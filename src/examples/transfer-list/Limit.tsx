import { useState } from "react";
import { TransferList } from "@romardoinog/harmos-ui";

const LIMIT = 3;

const COURSES = [
  { value: "baking", label: "Baking" },
  { value: "chess", label: "Chess" },
  { value: "guitar", label: "Guitar" },
  { value: "painting", label: "Painting" },
  { value: "sewing", label: "Sewing" },
];

export default function Limit() {
  const [chosen, setChosen] = useState<ReadonlyArray<string>>(["chess"]);
  return (
    <>
      <TransferList
        options={COURSES}
        value={chosen}
        onChange={(value) => {
          if (value.length <= LIMIT) setChosen(value);
        }}
        sourceLabel="Courses"
        targetLabel="My courses"
        className="w-full"
      />
      <p className="text-sm text-muted">
        {chosen.length} of {LIMIT} courses chosen
      </p>
    </>
  );
}
