import { Button, Collapsible, Paper, Typography } from "@romardoinog/harmos-ui";

import { ChevronDown } from "lucide-react";

export default function TurningIcon() {
  return (
    <Paper className="w-full max-w-sm p-3">
      <Collapsible
        trigger={
          <Button
            fullWidth
            color="secondary"
            className="group justify-between rounded-xl"
            endIcon={
              <ChevronDown className="transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none" />
            }
          >
            What is in the box?
          </Button>
        }
      >
        <Typography variant="body2" color="muted" className="px-4 pt-2 pb-3">
          One lamp, one cable and a short guide on paper.
        </Typography>
      </Collapsible>
    </Paper>
  );
}
