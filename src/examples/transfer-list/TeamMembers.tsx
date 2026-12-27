import { useState } from "react";
import { TransferList } from "@romardoinog/harmos-ui";

const PEOPLE = [
  { value: "ana", label: "Ana Cruz (lead)", disabled: true },
  { value: "ben", label: "Ben Reyes" },
  { value: "carla", label: "Carla Santos" },
  { value: "dan", label: "Dan Flores" },
];

export default function TeamMembers() {
  const [team, setTeam] = useState<ReadonlyArray<string>>(["ana"]);
  return (
    <TransferList
      options={PEOPLE}
      value={team}
      onChange={setTeam}
      sourceLabel="Everyone"
      targetLabel="In the team"
      addLabel="Add to the team"
      removeLabel="Take out"
      className="w-full"
    />
  );
}
