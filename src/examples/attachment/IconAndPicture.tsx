import { Attachment } from "@romardoinog/harmos-ui";

import { FileText } from "lucide-react";

export default function IconAndPicture() {
  return (
    <>
      <Attachment
        icon={<FileText />}
        title="travel-notes.pdf"
        description="PDF, 1.2 MB"
      />
      <Attachment
        image="/images/hill.svg"
        imageAlt="Blue hills below the sun"
        title="hill.svg"
        description="SVG, 1 KB"
      />
    </>
  );
}
