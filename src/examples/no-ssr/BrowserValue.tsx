import { NoSsr, Typography } from "@romardoinog/harmos-ui";

export default function BrowserValue() {
  return (
    <Typography>
      The language of your browser is <NoSsr>{() => navigator.language}</NoSsr>.
    </Typography>
  );
}
