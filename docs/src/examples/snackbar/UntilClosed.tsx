import { Button, useSnackbar } from "@romardoinog/harmos-ui";

export default function UntilClosed() {
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();
  const upload = () => {
    const id = enqueueSnackbar({
      message: "Sending 3 files",
      autoHideDuration: 0,
    });
    setTimeout(() => {
      closeSnackbar(id);
      enqueueSnackbar({ message: "The files are sent.", severity: "success" });
    }, 3000);
  };
  return (
    <Button variant="outlined" onClick={upload}>
      Send the files
    </Button>
  );
}
