import { useState } from "react";
import {
  CodeBlock,
  ToggleButton,
  ToggleButtonGroup,
} from "@romardoinog/harmos-ui";

const CODES = {
  ts: `function greet(person: string): string {
  return "Hello, " + person;
}`,
  js: `function greet(person) {
  return "Hello, " + person;
}`,
} as const;

export default function Languages() {
  const [language, setLanguage] = useState<keyof typeof CODES>("ts");
  return (
    <CodeBlock
      title="greet"
      code={CODES[language]}
      actions={
        <ToggleButtonGroup
          exclusive
          aria-label="Language"
          value={language}
          onChange={(_, value) => {
            // A click on the chosen language gives null, so the choice stays.
            if (value === "ts" || value === "js") setLanguage(value);
          }}
        >
          <ToggleButton size="small" value="ts">
            TS
          </ToggleButton>
          <ToggleButton size="small" value="js">
            JS
          </ToggleButton>
        </ToggleButtonGroup>
      }
    />
  );
}
