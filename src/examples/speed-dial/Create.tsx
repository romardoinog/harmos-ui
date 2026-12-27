import { useState } from "react";
import { SpeedDial, SpeedDialAction, Typography } from "@romardoinog/harmos-ui";

import { Camera, FileText, ListTodo } from "lucide-react";

const KINDS = [
  { label: "Note", icon: <FileText /> },
  { label: "Task", icon: <ListTodo /> },
  { label: "Photo", icon: <Camera /> },
] as const;

export default function Create() {
  const [added, setAdded] = useState("nothing");
  return (
    // The dial is fixed to the screen. `absolute` keeps it inside this box.
    <div className="relative isolate h-72 w-full rounded-2xl bg-panel p-5">
      <Typography>You added: {added}</Typography>
      <SpeedDial aria-label="Add something" className="absolute">
        {KINDS.map(({ label, icon }) => (
          <SpeedDialAction
            key={label}
            label={label}
            icon={icon}
            onClick={() => setAdded(label)}
          />
        ))}
      </SpeedDial>
    </div>
  );
}
