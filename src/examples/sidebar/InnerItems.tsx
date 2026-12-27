import {
  IconButton,
  Sidebar,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
} from "@romardoinog/harmos-ui";

import { Archive, Folder, Plus, Share2, Sun, Users } from "lucide-react";

export default function InnerItems() {
  return (
    <SidebarProvider
      shortcut={null}
      className="h-96 min-h-0 overflow-hidden rounded-3xl border border-line"
    >
      <Sidebar aria-label="Tasks" className="h-auto">
        <SidebarGroup
          label="Tasks"
          action={
            <IconButton size="small" aria-label="Add a list">
              <Plus />
            </IconButton>
          }
        >
          <SidebarItem label="Today" icon={<Sun />} badge="4" />
          <SidebarItem label="Projects" icon={<Folder />} defaultOpen>
            <SidebarItem label="Garden" href="#api" selected />
            <SidebarItem label="Kitchen" href="#api" />
          </SidebarItem>
          <SidebarItem
            label="Family"
            icon={<Users />}
            action={
              <IconButton size="small" aria-label="Share the list Family">
                <Share2 />
              </IconButton>
            }
          />
          <SidebarItem label="Archive" icon={<Archive />} disabled />
        </SidebarGroup>
      </Sidebar>
      <SidebarInset render={<div />} className="items-start p-3">
        <SidebarTrigger />
      </SidebarInset>
    </SidebarProvider>
  );
}
