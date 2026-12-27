import { IconButton } from "@romardoinog/harmos-ui";

import { Check, Pencil, Printer, Star, Trash2 } from "lucide-react";

export default function Colours() {
  return (
    <>
      <IconButton aria-label="Edit">
        <Pencil />
      </IconButton>
      <IconButton color="primary" aria-label="Add a star">
        <Star />
      </IconButton>
      <IconButton color="success" aria-label="Mark as done">
        <Check />
      </IconButton>
      <IconButton color="error" aria-label="Delete">
        <Trash2 />
      </IconButton>
      <IconButton disabled aria-label="Print">
        <Printer />
      </IconButton>
    </>
  );
}
