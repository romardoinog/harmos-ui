import { useState } from "react";
import { Button, LinearProgress, Typography } from "@romardoinog/harmos-ui";

const STEP_COUNT = 5;

export default function Steps() {
  const [done, setDone] = useState(2);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Typography variant="body2" id="chapters">
        {done} of {STEP_COUNT} chapters read
      </Typography>
      <LinearProgress
        value={(done / STEP_COUNT) * 100}
        color={done === STEP_COUNT ? "success" : "primary"}
        aria-labelledby="chapters"
      />
      <div className="flex gap-2">
        <Button
          variant="outlined"
          disabled={done === STEP_COUNT}
          // A press can turn this button off. This keeps the keyboard focus on it.
          focusableWhenDisabled
          onClick={() => setDone(done + 1)}
        >
          Next chapter
        </Button>
        <Button onClick={() => setDone(0)}>Start again</Button>
      </div>
    </div>
  );
}
