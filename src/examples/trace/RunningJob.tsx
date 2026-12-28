import { useEffect, useState } from "react";
import {
  Button,
  Trace,
  TraceItem,
  type TraceStatus,
} from "@romardoinog/harmos-ui";

const STEPS = ["Copy the files", "Check the copies", "Send a report"] as const;

function getStatus(index: number, current: number): TraceStatus {
  if (index < current) return "done";
  return index === current ? "running" : "pending";
}

export default function RunningJob() {
  // The place of the running step. -1 is before the start, and 3 is after the last step.
  const [current, setCurrent] = useState(-1);
  const isRunning = current >= 0 && current < STEPS.length;

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => setCurrent(current + 1), 1500);
    return () => clearTimeout(timer);
  }, [current, isRunning]);

  return (
    <div className="flex w-full flex-col items-start gap-5">
      <Button
        variant="outlined"
        loading={isRunning}
        // `loading` turns the button off. This keeps the keyboard focus on it.
        focusableWhenDisabled
        onClick={() => setCurrent(0)}
      >
        Start the backup
      </Button>
      <Trace aria-label="Backup">
        {STEPS.map((step, index) => (
          <TraceItem
            key={step}
            title={step}
            status={getStatus(index, current)}
          />
        ))}
      </Trace>
    </div>
  );
}
