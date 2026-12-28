import { useState } from "react";
import { Button } from "@romardoinog/harmos-ui";

export default function Loading() {
  const [isSaving, setIsSaving] = useState(false);
  const save = () => {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 2000);
  };
  return (
    <Button variant="contained" loading={isSaving} onClick={save}>
      Save changes
    </Button>
  );
}
