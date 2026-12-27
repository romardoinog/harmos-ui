import { useState } from "react";
import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Chip,
  FormControlLabel,
  Select,
  Switch,
  TextField,
  useSnackbar,
} from "@romardoinog/harmos-ui";

const ROLES = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "admin", label: "Admin" },
] as const;

export default function InviteCard() {
  const [email, setEmail] = useState("");
  const { enqueueSnackbar } = useSnackbar();
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader
        title="Invite a member"
        subheader="Valid for 7 days"
        action={<Chip label="2 seats left" color="success" size="small" />}
      />
      <CardContent className="flex flex-col gap-4">
        <TextField
          label="Email"
          type="email"
          placeholder="ana@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Select label="Role" options={ROLES} defaultValue="viewer" />
        <FormControlLabel
          label="Send a reminder after 3 days"
          control={<Switch defaultChecked />}
        />
      </CardContent>
      <CardActions>
        <Button
          variant="contained"
          disabled={email === ""}
          onClick={() =>
            enqueueSnackbar({
              message: "The invitation is sent.",
              severity: "success",
            })
          }
        >
          Send the invitation
        </Button>
        <Button color="secondary" onClick={() => setEmail("")}>
          Clear
        </Button>
      </CardActions>
    </Card>
  );
}
