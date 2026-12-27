import { useId, useState } from "react";
import { Button, Menu, MenuItem } from "@romardoinog/harmos-ui";
import { Link, useLocation } from "@tanstack/react-router";

import { SECTIONS } from "../../constants/sections";
import useSectionId from "../../hooks/useSectionId";

import { Check, ChevronDown } from "lucide-react";

/** The dropdown beside the logo. It shows the open half of the site and leads to the other one. */
export default function PackageMenu() {
  const { pathname } = useLocation();
  const labelId = useId();
  const [openPath, setOpenPath] = useState<string | null>(null);
  // The search can open another page while the menu is open. The menu must not stay on that page.
  if (openPath != null && openPath !== pathname) setOpenPath(null);
  const currentId = useSectionId();
  const current = SECTIONS.find(({ id }) => id === currentId) ?? SECTIONS[0];
  return (
    <Menu
      open={openPath === pathname}
      onOpen={() => setOpenPath(pathname)}
      onClose={() => setOpenPath(null)}
      trigger={
        <Button
          color="secondary"
          size="small"
          endIcon={<ChevronDown />}
          aria-label={`${current.title}, choose a package`}
          // On the narrowest phones, the wide padding would push the button under the search.
          className="text-base font-semibold max-[22.5rem]:gap-0.5 max-[22.5rem]:px-1 max-[22.5rem]:text-sm"
        >
          {current.title}
        </Button>
      }
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a `fieldset` groups form fields, not menu items. */}
      <div role="group" aria-labelledby={labelId}>
        <p
          id={labelId}
          className="px-3 pt-2 pb-1.5 text-xs font-semibold text-muted"
        >
          Components
        </p>
        {SECTIONS.map(({ id, title, path }) => (
          <MenuItem
            key={id}
            aria-current={id === currentId ? "true" : undefined}
            // Without `exact`, the link calls itself the current page on every page below it.
            render={<Link to={path} activeOptions={{ exact: true }} />}
          >
            <span className="flex-1">{title}</span>
            {id === currentId ? (
              <Check className="size-4.5 text-accent" />
            ) : null}
          </MenuItem>
        ))}
      </div>
    </Menu>
  );
}
