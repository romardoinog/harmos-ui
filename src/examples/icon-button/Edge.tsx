import { IconButton, Paper } from "@romardoinog/harmos-ui";

import { ArrowLeft, EllipsisVertical } from "lucide-react";

export default function Edge() {
  return (
    <Paper className="w-full max-w-sm px-5 py-3">
      <div className="flex items-center justify-between">
        <IconButton edge="start" aria-label="Back to the list">
          <ArrowLeft />
        </IconButton>
        <span className="font-medium">Order 1042</span>
        <IconButton edge="end" aria-label="More actions">
          <EllipsisVertical />
        </IconButton>
      </div>
      <p className="py-2 text-sm text-muted">
        Three books for Carla Santos. The order leaves the shop on Monday.
      </p>
    </Paper>
  );
}
