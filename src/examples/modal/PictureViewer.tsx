import { useState } from "react";
import { Button, Modal } from "@romardoinog/harmos-ui";

export default function PictureViewer() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setIsOpen(true)}>
        Show the picture
      </Button>
      <Modal
        open={isOpen}
        onClose={close}
        aria-label="Evening at the sea"
        className="flex w-full max-w-2xl flex-col items-center gap-4 p-4"
      >
        <img
          src="/images/sea.svg"
          alt="The sun over the sea"
          className="w-full rounded-3xl"
        />
        <Button variant="contained" onClick={close}>
          Close the picture
        </Button>
      </Modal>
    </>
  );
}
