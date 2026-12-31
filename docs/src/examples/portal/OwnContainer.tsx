import { useState } from "react";
import { FormControlLabel, Portal, Switch } from "@romardoinog/harmos-ui";

export default function OwnContainer() {
  const [container, setContainer] = useState<Element | null>(null);
  const [isShown, setIsShown] = useState(false);
  return (
    <>
      <div className="rounded-2xl bg-panel p-4">
        <FormControlLabel
          label="Show the text"
          control={
            <Switch
              checked={isShown}
              onChange={(_, checked) => setIsShown(checked)}
            />
          }
        />
        {isShown ? (
          <Portal container={container}>Hello from the first box</Portal>
        ) : null}
      </div>
      <div
        ref={setContainer}
        className="min-h-14 w-full max-w-xs rounded-2xl border border-line p-4"
      />
    </>
  );
}
