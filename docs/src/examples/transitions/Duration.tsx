import { useState } from "react";
import { Button, Fade } from "@romardoinog/harmos-ui";

const BOX = "rounded-2xl bg-panel p-4";

export default function Duration() {
  const [isShown, setIsShown] = useState(true);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsShown(!isShown)}>
        {isShown ? "Hide" : "Show"}
      </Button>
      <Fade in={isShown}>
        <div className={BOX}>200ms</div>
      </Fade>
      <Fade in={isShown} className="duration-1000">
        <div className={BOX}>1000ms</div>
      </Fade>
      <Fade in={isShown} className="delay-500">
        <div className={BOX}>After 500ms</div>
      </Fade>
    </>
  );
}
