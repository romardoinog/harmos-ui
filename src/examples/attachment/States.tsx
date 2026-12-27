import { Attachment } from "@romardoinog/harmos-ui";

import { CircleCheck, FileText } from "lucide-react";

export default function States() {
  return (
    <div className="flex w-full flex-wrap gap-4">
      <Attachment
        icon={<FileText />}
        title="recipes.pdf"
        description="Ready to send"
      />
      <Attachment
        state="uploading"
        progress={60}
        icon={<FileText />}
        title="letters.pdf"
        description="60% uploaded"
      />
      <Attachment
        state="processing"
        icon={<FileText />}
        title="scans.zip"
        description="Reading the pages"
      />
      <Attachment
        state="error"
        icon={<FileText />}
        title="video.mov"
        description="The file is larger than 25 MB"
      />
      <Attachment
        state="done"
        icon={<CircleCheck />}
        title="invoice.pdf"
        description="Uploaded"
      />
    </div>
  );
}
