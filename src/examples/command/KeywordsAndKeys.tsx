import { useState } from "react";
import { Command, Kbd, Typography } from "@romardoinog/harmos-ui";

import { Copy, RotateCcw, Trash2 } from "lucide-react";

export default function KeywordsAndKeys() {
  const [copies, setCopies] = useState(1);
  const options = [
    {
      value: "copy",
      label: "Make a copy",
      icon: <Copy />,
      keywords: ["duplicate", "clone"],
      shortcut: <Kbd>C</Kbd>,
      onSelect: () => setCopies(copies + 1),
    },
    {
      value: "delete",
      label: "Delete a copy",
      icon: <Trash2 />,
      keywords: ["remove", "bin"],
      shortcut: <Kbd>D</Kbd>,
      disabled: copies === 0,
      onSelect: () => setCopies(copies - 1),
    },
    {
      value: "restore",
      label: "Restore an old version",
      icon: <RotateCcw />,
      disabled: true,
    },
  ];
  return (
    <>
      <Command
        aria-label="Actions for the letter"
        groups={[{ label: "Letter", options }]}
        className="max-w-md"
      />
      <Typography color="muted">Copies: {copies}</Typography>
    </>
  );
}
