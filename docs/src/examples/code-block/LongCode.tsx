import { useState } from "react";
import { CodeBlock, FormControlLabel, Switch } from "@romardoinog/harmos-ui";

const LOG = `08:00:01 The job started. It copies every picture of the library to the new disk.
08:00:02 Found 1,204 pictures.
08:00:09 Copied 200 pictures.
08:00:17 Copied 400 pictures.
08:00:25 Copied 600 pictures.
08:00:26 Skipped "harbour-in-the-evening-from-the-old-bridge.png", because the file is empty.
08:00:34 Copied 800 pictures.
08:00:42 Copied 1,000 pictures.
08:00:50 Copied 1,203 pictures.
08:00:51 The job is complete.`;

export default function LongCode() {
  const [isWrapped, setIsWrapped] = useState(false);
  return (
    <>
      <FormControlLabel
        label="Break long lines"
        control={
          <Switch
            checked={isWrapped}
            onChange={(_, checked) => setIsWrapped(checked)}
          />
        }
      />
      <CodeBlock title="copy.log" code={LOG} maxHeight={200} wrap={isWrapped} />
    </>
  );
}
