import {
  Avatar,
  Sidebar,
  SidebarGroup,
  SidebarInset,
  SidebarItem,
  SidebarProvider,
  SidebarTrigger,
  Typography,
} from "@romardoinog/harmos-ui";

import { BookOpen, CalendarDays, Library, Users } from "lucide-react";

export default function IconBar() {
  return (
    <SidebarProvider
      shortcut={null}
      className="h-80 min-h-0 overflow-hidden rounded-3xl border border-line"
    >
      <Sidebar
        aria-label="Library"
        collapsible="icon"
        className="h-auto"
        header={
          <div className="flex items-center gap-3">
            <Avatar variant="rounded" color="primary" size="small">
              <Library size={16} />
            </Avatar>
            <Typography variant="subtitle2" noWrap>
              Town library
            </Typography>
          </div>
        }
        footer={
          <div className="flex items-center gap-3">
            <Avatar size="small">AC</Avatar>
            <Typography variant="body2" noWrap>
              Ana Cruz
            </Typography>
          </div>
        }
      >
        <SidebarGroup label="Work">
          <SidebarItem label="Books" icon={<BookOpen />} selected />
          <SidebarItem label="Readers" icon={<Users />} />
          <SidebarItem label="Events" icon={<CalendarDays />} badge="3" />
        </SidebarGroup>
      </Sidebar>
      <SidebarInset render={<div />} className="items-start p-3">
        <SidebarTrigger />
      </SidebarInset>
    </SidebarProvider>
  );
}
