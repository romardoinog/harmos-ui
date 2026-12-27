import { useState } from "react";
import { Button, Typography, useSnackbar } from "@romardoinog/harmos-ui";

export default function Undo() {
  const [isArchived, setIsArchived] = useState(false);
  const { enqueueSnackbar } = useSnackbar();
  const archive = () => {
    setIsArchived(true);
    enqueueSnackbar({
      message: "The task is in the archive.",
      severity: "success",
      action: { label: "Undo", onClick: () => setIsArchived(false) },
    });
  };
  return (
    <>
      <Typography>
        Water the plants: {isArchived ? "in the archive" : "open"}
      </Typography>
      <Button variant="outlined" disabled={isArchived} onClick={archive}>
        Archive
      </Button>
    </>
  );
}
