import { Attachment } from "@romardoinog/harmos-ui";

import { FileText } from "lucide-react";

export default function Sizes() {
  return (
    <div className="flex w-full flex-col gap-4">
      <Attachment
        size="small"
        icon={<FileText />}
        title="small.pdf"
        description="PDF, 90 KB"
      />
      <Attachment
        size="medium"
        icon={<FileText />}
        title="medium.pdf"
        description="PDF, 420 KB"
      />
      <Attachment
        size="large"
        icon={<FileText />}
        title="large.pdf"
        description="PDF, 3.1 MB"
      />
    </div>
  );
}
