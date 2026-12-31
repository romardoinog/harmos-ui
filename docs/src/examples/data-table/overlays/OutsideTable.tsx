import { useState } from "react";
import {
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
} from "@romardoinog/harmos-ui";
import { TableMessage } from "@romardoinog/harmos-ui-data-table";

const FILES: ReadonlyArray<string> = ["Lease.pdf", "Floor plan.pdf"];
const NO_FILES: ReadonlyArray<string> = [];

export default function OutsideTable() {
  const [files, setFiles] = useState(NO_FILES);
  if (files.length === 0) {
    return (
      <Paper className="w-full p-6 text-sm text-muted">
        <TableMessage text="This folder is empty.">
          <Button
            variant="outlined"
            size="small"
            onClick={() => setFiles(FILES)}
          >
            Add two files
          </Button>
        </TableMessage>
      </Paper>
    );
  }
  return (
    <Paper className="w-full">
      <List>
        {files.map((file) => (
          <ListItem key={file}>
            <ListItemText primary={file} />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
