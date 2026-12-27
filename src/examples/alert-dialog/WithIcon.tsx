import {
  AlertDialog,
  Avatar,
  Button,
  DialogActions,
  DialogClose,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@romardoinog/harmos-ui";

import { LogOut } from "lucide-react";

export default function WithIcon() {
  return (
    <AlertDialog trigger={<Button variant="outlined">Sign out</Button>}>
      <Avatar color="warning" size="large" className="mx-auto mt-6">
        <LogOut size={24} />
      </Avatar>
      <DialogTitle className="text-center">Sign out now?</DialogTitle>
      <DialogContent>
        <DialogContentText className="text-center">
          Two tasks still wait for the network. They are lost if you sign out.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <DialogClose render={<Button color="secondary" className="flex-1" />}>
          Stay
        </DialogClose>
        <DialogClose
          render={
            <Button variant="contained" color="warning" className="flex-1" />
          }
        >
          Sign out
        </DialogClose>
      </DialogActions>
    </AlertDialog>
  );
}
