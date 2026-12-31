import { useState } from "react";
import { Checkbox, FormControlLabel, FormGroup } from "@romardoinog/harmos-ui";

const TASKS = ["Write the text", "Check the pictures", "Send the letter"];

export default function SelectAll() {
  const [chosen, setChosen] = useState(TASKS.slice(0, 1));
  const isAllChosen = chosen.length === TASKS.length;
  const toggle = (task: string, checked: boolean) => {
    if (checked) setChosen([...chosen, task]);
    else setChosen(chosen.filter((item) => item !== task));
  };
  return (
    <FormGroup>
      <FormControlLabel
        label="All tasks"
        control={
          <Checkbox
            checked={isAllChosen}
            indeterminate={chosen.length > 0 && !isAllChosen}
            onChange={(_, checked) => setChosen(checked ? TASKS : [])}
          />
        }
      />
      {TASKS.map((task) => (
        <FormControlLabel
          key={task}
          label={task}
          className="ms-7.5"
          control={
            <Checkbox
              checked={chosen.includes(task)}
              onChange={(_, checked) => toggle(task, checked)}
            />
          }
        />
      ))}
    </FormGroup>
  );
}
