import { useState } from "react";
import {
  Button,
  Collapse,
  Fade,
  Grow,
  Slide,
  Zoom,
} from "@romardoinog/harmos-ui";

const TRANSITIONS = { Fade, Grow, Slide, Zoom, Collapse } as const;

export default function AllTransitions() {
  const [isShown, setIsShown] = useState(true);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsShown(!isShown)}>
        {isShown ? "Hide" : "Show"}
      </Button>
      <div className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3">
        {Object.entries(TRANSITIONS).map(([title, Transition]) => (
          <div key={title} className="h-20 overflow-hidden">
            <Transition in={isShown}>
              <div className="grid h-20 place-items-center rounded-2xl bg-panel">
                {title}
              </div>
            </Transition>
          </div>
        ))}
      </div>
    </>
  );
}
