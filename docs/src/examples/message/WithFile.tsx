import { Attachment, Avatar, Bubble, Message } from "@romardoinog/harmos-ui";

import { FileText } from "lucide-react";

export default function WithFile() {
  return (
    <Message
      className="max-w-lg"
      avatar={
        <Avatar size="small" alt="Dan Lim">
          DL
        </Avatar>
      }
      header="Dan Lim"
      footer="16:41"
    >
      <Bubble>Here is the plan for the garden.</Bubble>
      <Attachment
        icon={<FileText />}
        title="garden-plan.pdf"
        description="PDF, 840 KB"
      />
    </Message>
  );
}
