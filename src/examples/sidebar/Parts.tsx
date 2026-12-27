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

import { Archive, Inbox, Send } from "lucide-react";

const PAGES = [
  { label: "Inbox", icon: <Inbox /> },
  { label: "Sent", icon: <Send /> },
  { label: "Archive", icon: <Archive /> },
];

export default function Parts() {
  const [page, setPage] = useState("Inbox");
  return (
    <SidebarProvider className="h-80 min-h-0 overflow-hidden rounded-3xl border border-line">
      <Sidebar aria-label="Mail" className="h-auto">
        <SidebarGroup label="Mail">
          {PAGES.map(({ label, icon }) => (
            <SidebarItem
              key={label}
              label={label}
              icon={icon}
              selected={label === page}
              onClick={() => setPage(label)}
            />
          ))}
        </SidebarGroup>
      </Sidebar>
      <SidebarInset render={<div />} className="items-start gap-2 p-3">
        <SidebarTrigger />
        <Typography variant="h6">{page}</Typography>
      </SidebarInset>
    </SidebarProvider>
  );
}
