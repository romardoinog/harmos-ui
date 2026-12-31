import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
} from "@romardoinog/harmos-ui";

import { CalendarDays, ListChecks, MessageCircle, Users } from "lucide-react";

const TOOLS = [
  {
    title: "Tasks",
    description: "See what to do next.",
    icon: <ListChecks />,
  },
  {
    title: "Calendar",
    description: "Plan the week with your team.",
    icon: <CalendarDays />,
  },
  {
    title: "Messages",
    description: "Ask a question and get an answer.",
    icon: <MessageCircle />,
  },
  {
    title: "People",
    description: "Find who works on what.",
    icon: <Users />,
  },
];

export default function IconsAndText() {
  return (
    <NavigationMenu aria-label="Product">
      <NavigationMenuItem label="Tools" classes={{ content: "sm:grid-cols-2" }}>
        {TOOLS.map((tool) => (
          <NavigationMenuLink key={tool.title} href="#api" {...tool} />
        ))}
      </NavigationMenuItem>
      <NavigationMenuItem label="Prices" href="#api" />
    </NavigationMenu>
  );
}
