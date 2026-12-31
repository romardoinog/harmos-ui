import { type FormEvent, useState } from "react";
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

const ROLES = ["Viewer", "Editor", "Admin"].map((role) => ({
  value: role,
  label: role,
}));

const EMPTY_INVITE = { email: "", role: "Viewer", hasReminder: true };

const EMAIL_ERROR = <span role="alert">Enter a full email address.</span>;

function isEmail(address: string) {
  const [name, domain = "", ...rest] = address.split("@");
  if (name === "" || rest.length > 0 || /\s/.test(address)) return false;
  const labels = domain.split(".");
  return labels.length > 1 && !labels.includes("");
}

interface InviteFieldsProps {
  invite: typeof EMPTY_INVITE;
  hasError: boolean;
  onChange: (invite: typeof EMPTY_INVITE) => void;
}

function InviteFields({ invite, hasError, onChange }: InviteFieldsProps) {
  return (
    <CardContent className="flex flex-col gap-4">
      <TextField
        label="Email"
        type="email"
        placeholder="ana@example.com"
        value={invite.email}
        error={hasError}
        helperText={hasError ? EMAIL_ERROR : null}
        onChange={(event) => onChange({ ...invite, email: event.target.value })}
      />
      <Select
        label="Role"
        options={ROLES}
        value={invite.role}
        onChange={(_, role) => {
          if (role != null) onChange({ ...invite, role });
        }}
      />
      <FormControlLabel
        label="Send a reminder after 3 days"
        control={
          <Switch
            checked={invite.hasReminder}
            onChange={(_, hasReminder) => onChange({ ...invite, hasReminder })}
          />
        }
      />
    </CardContent>
  );
}

interface InviteCardProps {
  seatsLeft: number;
  /** Receives the trimmed address and the name of the role. */
  onInvite: (email: string, role: string) => void;
}

/** A form that checks the address before it sends an invitation. */
export default function InviteCard({ seatsLeft, onInvite }: InviteCardProps) {
  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [hasError, setHasError] = useState(false);
  const { enqueueSnackbar } = useSnackbar();

  const change = (next: typeof EMPTY_INVITE) => {
    setInvite(next);
    // The error stays until the address changes.
    if (next.email !== invite.email) setHasError(false);
  };
  const clear = () => {
    setInvite(EMPTY_INVITE);
    setHasError(false);
  };
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = invite.email.trim();
    if (!isEmail(email)) return setHasError(true);
    onInvite(email, invite.role);
    clear();
    const message = "The invitation is sent.";
    enqueueSnackbar({ message, severity: "success" });
  };

  const seatLabel = seatsLeft === 1 ? "1 seat left" : `${seatsLeft} seats left`;
  const seatColor = seatsLeft === 0 ? "warning" : "success";
  return (
    <Card
      className="mx-auto w-full max-w-md"
      render={<form noValidate onSubmit={send} />}
    >
      <CardHeader
        title="Invite a member"
        subheader="Valid for 7 days"
        action={<Chip label={seatLabel} color={seatColor} size="small" />}
        // On a small phone, the title takes a second line beside the chip.
        classes={{ title: "whitespace-normal" }}
      />
      <InviteFields invite={invite} hasError={hasError} onChange={change} />
      <CardActions>
        <Button
          type="submit"
          variant="contained"
          disabled={invite.email === "" || seatsLeft === 0}
          // Sending empties the form and turns this button off. It keeps the keyboard focus.
          focusableWhenDisabled
        >
          Send the invitation
        </Button>
        <Button color="secondary" onClick={clear}>
          Clear
        </Button>
      </CardActions>
    </Card>
  );
}
