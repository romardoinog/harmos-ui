import { Button, Divider } from "@romardoinog/harmos-ui";

export default function WithText() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Button variant="contained" fullWidth>
        Sign in
      </Button>
      <Divider>or</Divider>
      <Button variant="outlined" fullWidth>
        Create an account
      </Button>
    </div>
  );
}
