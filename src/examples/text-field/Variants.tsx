import { TextField } from "@romardoinog/harmos-ui";

export default function Variants() {
  return (
    <>
      <TextField
        label="Outlined"
        placeholder="Your name"
        className="max-w-52"
      />
      <TextField
        variant="filled"
        label="Filled"
        placeholder="Your name"
        className="max-w-52"
      />
      <TextField
        variant="standard"
        label="Standard"
        placeholder="Your name"
        className="max-w-52"
      />
    </>
  );
}
