import { Button, useSnackbar } from "@romardoinog/harmos-ui";

const MESSAGES = [
  { severity: "success", message: "The order is paid." },
  { severity: "info", message: "A new book is here." },
  { severity: "warning", message: "Your book is due tomorrow." },
  { severity: "error", message: "The payment did not work." },
] as const;

export default function Severities() {
  const { enqueueSnackbar } = useSnackbar();
  return MESSAGES.map(({ severity, message }) => (
    <Button
      key={severity}
      variant="outlined"
      color={severity}
      onClick={() => enqueueSnackbar({ message, severity })}
    >
      {severity}
    </Button>
  ));
}
