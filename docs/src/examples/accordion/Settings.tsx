import { useState } from "react";
import {
  Accordion,
  AccordionActions,
  AccordionItem,
  Button,
  TextField,
} from "@romardoinog/harmos-ui";

export default function Settings() {
  const [savedName, setSavedName] = useState("Ana Cruz");
  const [name, setName] = useState(savedName);
  return (
    <Accordion defaultValue={["name"]}>
      <AccordionItem
        value="name"
        summary={
          <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-4">
            Name
            <span className="font-normal text-muted">{savedName}</span>
          </span>
        }
      >
        <TextField
          label="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <AccordionActions>
          <Button color="secondary" onClick={() => setName(savedName)}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => setSavedName(name)}>
            Save
          </Button>
        </AccordionActions>
      </AccordionItem>
      <AccordionItem value="language" summary="Language">
        The app follows the language of your device.
      </AccordionItem>
    </Accordion>
  );
}
