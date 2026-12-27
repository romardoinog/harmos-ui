import { useState } from "react";
import { Attachment, type AttachmentProps } from "@romardoinog/harmos-ui";

import { FileText } from "lucide-react";

interface Upload {
  name: string;
  text: string;
  state: AttachmentProps["state"];
  progress: number | null;
}

const UPLOADS: ReadonlyArray<Upload> = [
  { name: "form.pdf", text: "Uploaded", state: "done", progress: null },
  { name: "photo.png", text: "35%", state: "uploading", progress: 35 },
  { name: "old.doc", text: "Wrong type", state: "error", progress: null },
];

export default function UploadList() {
  const [uploads, setUploads] = useState(UPLOADS);
  if (uploads.length === 0) {
    return <p className="text-sm text-muted">There are no files.</p>;
  }
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      {uploads.map(({ name, text, state, progress }) => (
        <Attachment
          key={name}
          className="w-full"
          icon={<FileText />}
          title={name}
          description={text}
          state={state}
          progress={progress}
          removeLabel={`Remove ${name}`}
          onRemove={() =>
            setUploads(uploads.filter((upload) => upload.name !== name))
          }
        />
      ))}
    </div>
  );
}
