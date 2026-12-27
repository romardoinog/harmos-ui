import { Button, useSnackbar } from "@romardoinog/harmos-ui";

export default function Message() {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <Button
      variant="contained"
      onClick={() => enqueueSnackbar({ message: "The link is copied." })}
    >
      Show a message
    </Button>
  );
}
