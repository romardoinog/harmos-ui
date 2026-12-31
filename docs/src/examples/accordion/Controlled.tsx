import { useState } from "react";
import { Accordion, AccordionItem, Button } from "@romardoinog/harmos-ui";

const DAYS = [
  { name: "Monday", plan: "Visit the old town." },
  { name: "Tuesday", plan: "Take the boat to the island." },
  { name: "Wednesday", plan: "Walk up the hill." },
] as const;

export default function Controlled() {
  const [openDays, setOpenDays] = useState<Array<string>>([]);
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => setOpenDays(DAYS.map(({ name }) => name))}
      >
        Open all
      </Button>
      <Button onClick={() => setOpenDays([])}>Close all</Button>
      <Accordion
        multiple
        value={openDays}
        onChange={(names) => setOpenDays([...names])}
      >
        {DAYS.map(({ name, plan }) => (
          <AccordionItem key={name} value={name} summary={name}>
            {plan}
          </AccordionItem>
        ))}
      </Accordion>
    </>
  );
}
