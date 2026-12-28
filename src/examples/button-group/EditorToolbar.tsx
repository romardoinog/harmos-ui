import { useState } from "react";
import { Button, ButtonGroup, Paper, Toolbar } from "@romardoinog/harmos-ui";

import { Minus, Plus, Redo2, Undo2 } from "lucide-react";

export default function EditorToolbar() {
  const [zoom, setZoom] = useState(100);
  return (
    <Paper className="w-full">
      <Toolbar className="flex-wrap py-3">
        <ButtonGroup size="small" color="secondary" aria-label="History">
          <Button startIcon={<Undo2 />}>Undo</Button>
          <Button startIcon={<Redo2 />} disabled>
            Redo
          </Button>
        </ButtonGroup>
        <ButtonGroup size="small" color="secondary" aria-label="Zoom">
          <Button
            aria-label="Zoom out"
            disabled={zoom === 50}
            // A press can turn this button off. This keeps the keyboard focus on it.
            focusableWhenDisabled
            onClick={() => setZoom(zoom - 25)}
          >
            <Minus />
          </Button>
          <Button onClick={() => setZoom(100)}>{zoom}%</Button>
          <Button
            aria-label="Zoom in"
            disabled={zoom === 200}
            focusableWhenDisabled
            onClick={() => setZoom(zoom + 25)}
          >
            <Plus />
          </Button>
        </ButtonGroup>
      </Toolbar>
    </Paper>
  );
}
