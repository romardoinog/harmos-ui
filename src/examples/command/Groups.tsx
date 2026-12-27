import { useState } from "react";
import { Command, type CommandGroup, Typography } from "@romardoinog/harmos-ui";

import { CalendarDays, FilePlus, Inbox, UserPlus } from "lucide-react";

const GROUPS: ReadonlyArray<CommandGroup> = [
  {
    label: "Go to",
    options: [
      { value: "inbox", label: "Inbox", icon: <Inbox /> },
      { value: "calendar", label: "Calendar", icon: <CalendarDays /> },
    ],
  },
  {
    label: "Actions",
    options: [
      { value: "task", label: "New task", icon: <FilePlus /> },
      { value: "invite", label: "Invite a person", icon: <UserPlus /> },
    ],
  },
];

export default function Groups() {
  const [choice, setChoice] = useState("none");
  return (
    <>
      <Command
        groups={GROUPS}
        onSelect={({ label }) => setChoice(label)}
        className="max-w-md"
      />
      <Typography color="muted">Last choice: {choice}</Typography>
    </>
  );
}
