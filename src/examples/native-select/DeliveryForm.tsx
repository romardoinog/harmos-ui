import { type FormEvent, useState } from "react";
import { Button, NativeSelect, TextField } from "@romardoinog/harmos-ui";

const TIMES = [
  { value: "morning", label: "Morning, 8:00 to 12:00" },
  { value: "afternoon", label: "Afternoon, 13:00 to 17:00" },
  { value: "evening", label: "Evening, 18:00 to 20:00" },
];

export default function DeliveryForm() {
  const [sentTime, setSentTime] = useState<string | null>(null);
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSentTime(String(new FormData(event.currentTarget).get("time")));
  };
  return (
    <form onSubmit={send} className="flex w-full max-w-sm flex-col gap-4">
      <TextField name="street" label="Street and number" />
      <NativeSelect
        required
        name="time"
        label="Time of the delivery"
        placeholder="Choose a time"
        options={TIMES}
      />
      <Button type="submit" variant="contained" className="self-start">
        Save the address
      </Button>
      {sentTime == null ? null : (
        <p role="status" className="text-sm text-muted">
          Sent: time={sentTime}
        </p>
      )}
    </form>
  );
}
