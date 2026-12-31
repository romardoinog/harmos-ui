import { NavigationMenu, NavigationMenuItem } from "@romardoinog/harmos-ui";
import { Link } from "@tanstack/react-router";

const PAGES = [
  { slug: "navigation-menu", title: "Navigation menu" },
  { slug: "menu", title: "Menu" },
  { slug: "tabs", title: "Tabs" },
] as const;

export default function CurrentPage() {
  return (
    <NavigationMenu aria-label="Components">
      {PAGES.map(({ slug, title }) => (
        <NavigationMenuItem
          key={slug}
          label={title}
          active={slug === "navigation-menu"}
          render={<Link to="/components/$slug" params={{ slug }} />}
        />
      ))}
    </NavigationMenu>
  );
}
