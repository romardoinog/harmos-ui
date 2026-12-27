import { Button, SvgIcon } from "@romardoinog/harmos-ui";

export default function InButton() {
  return (
    <Button
      variant="contained"
      startIcon={
        <SvgIcon fontSize="inherit">
          <path d="M7 4v16l13-8z" />
        </SvgIcon>
      }
    >
      Play
    </Button>
  );
}
