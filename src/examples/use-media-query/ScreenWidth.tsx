import { Typography, useMediaQuery } from "@romardoinog/harmos-ui";

export default function ScreenWidth() {
  const isWide = useMediaQuery("(min-width: 48rem)");
  return (
    <Typography>
      Your window is {isWide ? "wider" : "narrower"} than 48rem.
    </Typography>
  );
}
