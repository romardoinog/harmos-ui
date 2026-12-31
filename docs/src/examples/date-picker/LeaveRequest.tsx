import { type FormEvent, useState } from "react";
import { Button, DatePicker, TextField } from "@romardoinog/harmos-ui";

export default function LeaveRequest() {
  const [sent, setSent] = useState<string | null>(null);
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSent(`${data.get("leave-start")} to ${data.get("leave-end")}`);
  };
  return (
    <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-4">
      <DatePicker range required name="leave" label="Days of leave" />
      <TextField name="reason" label="Reason" placeholder="Family visit" />
      <Button type="submit" variant="contained" className="self-start">
        Send the request
      </Button>
      {sent == null ? null : (
        <p role="status" className="text-sm text-muted">
          Sent: {sent}
        </p>
      )}
    </form>
  );
}
