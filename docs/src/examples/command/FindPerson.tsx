import { useState } from "react";
import { Avatar, Command, Typography } from "@romardoinog/harmos-ui";

const PEOPLE = ["Ana Cruz", "Ben Reyes", "Carla Santos", "Dan Lim"] as const;

const GROUPS = [
  {
    options: PEOPLE.map((name) => ({
      value: name,
      label: name,
      icon: <Avatar size="small">{name.charAt(0)}</Avatar>,
    })),
  },
];

export default function FindPerson() {
  const [person, setPerson] = useState("nobody");
  return (
    <>
      <Command
        aria-label="People"
        placeholder="Name of the person"
        emptyText="Nobody has this name."
        groups={GROUPS}
        onSelect={({ label }) => setPerson(label)}
        className="max-w-md"
      />
      <Typography color="muted">The task belongs to {person}.</Typography>
    </>
  );
}
