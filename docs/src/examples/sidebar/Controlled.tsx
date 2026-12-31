import { useState } from "react";
import {
  Sidebar,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
  Typography,
} from "@romardoinog/harmos-ui";

import { History, MessageCircle, Paperclip } from "lucide-react";

export default function Controlled() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <SidebarProvider
      open={isOpen}
      onChange={setIsOpen}
      shortcut={null}
      className="h-80 min-h-0 overflow-hidden rounded-3xl border border-line"
    >
      <Sidebar aria-label="Order" side="right" className="h-auto">
        <SidebarGroup label="Order 1042">
          <SidebarItem label="Messages" icon={<MessageCircle />} badge="2" />
          <SidebarItem label="Files" icon={<Paperclip />} />
          <SidebarItem label="History" icon={<History />} />
        </SidebarGroup>
      </Sidebar>
      <SidebarInset render={<div />} className="items-end gap-2 p-3">
        <SidebarTrigger aria-label="Toggle the details of the order" />
        <Typography variant="body2" color="muted">
          State on a wide screen: {isOpen ? "open" : "closed"}
        </Typography>
      </SidebarInset>
    </SidebarProvider>
  );
}
