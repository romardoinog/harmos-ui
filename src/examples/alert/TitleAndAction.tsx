import { Alert, AlertTitle, Button } from "@romardoinog/harmos-ui";

export default function TitleAndAction() {
  return (
    <Alert
      severity="warning"
      action={
        <Button size="small" color="inherit">
          Try again
        </Button>
      }
    >
      <AlertTitle>The report is not saved</AlertTitle>
      Check your connection.
    </Alert>
  );
}
