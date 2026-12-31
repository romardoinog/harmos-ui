import { useState } from "react";
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@romardoinog/harmos-ui";

const TASKS = ["Read the report", "Call the printer", "Order paper"] as const;

export default function Selection() {
  const [chosen, setChosen] = useState<ReadonlyArray<string>>([TASKS[0]]);
  const isAll = chosen.length === TASKS.length;
  const choose = (task: string, isChosen: boolean) =>
    setChosen(
      isChosen ? [...chosen, task] : chosen.filter((name) => name !== task),
    );
  return (
    <TableContainer className="max-w-md">
      <Table aria-label="Tasks">
        <TableHead>
          <TableRow>
            <TableCell className="w-12">
              <Checkbox
                aria-label="Choose all tasks"
                checked={isAll}
                indeterminate={chosen.length > 0 && !isAll}
                onChange={(_, checked) => setChosen(checked ? TASKS : [])}
              />
            </TableCell>
            <TableCell>Task</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {TASKS.map((task) => (
            <TableRow key={task} selected={chosen.includes(task)}>
              <TableCell>
                <Checkbox
                  aria-label={`Choose ${task}`}
                  checked={chosen.includes(task)}
                  onChange={(_, checked) => choose(task, checked)}
                />
              </TableCell>
              <TableCell>{task}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
