import { type ComponentProps } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import BottomNavigation, {
  BottomNavigationAction,
} from "../../components/BottomNavigation";
import Button from "../../components/Button";
import { CardActionArea } from "../../components/Card";
import Fab from "../../components/Fab";
import IconButton, { type IconButtonProps } from "../../components/IconButton";
import { ListItemButton } from "../../components/List";

type PressProps = Pick<IconButtonProps, "render" | "onClick">;

/** Stands in for the link of a router, which takes `to` and no `href`. */
function RouterLink({ to, ...props }: ComponentProps<"a"> & { to: string }) {
  return <a href={to} {...props} />;
}

const components = [
  {
    name: "Button",
    draw: (props: PressProps) => <Button {...props}>Docs</Button>,
  },
  {
    name: "IconButton",
    draw: (props: PressProps) => <IconButton {...props} aria-label="Docs" />,
  },
  {
    name: "Fab",
    draw: (props: PressProps) => <Fab {...props} aria-label="Docs" />,
  },
  {
    name: "CardActionArea",
    draw: (props: PressProps) => (
      <CardActionArea {...props}>Docs</CardActionArea>
    ),
  },
  {
    name: "ListItemButton",
    draw: (props: PressProps) => (
      <ListItemButton {...props}>Docs</ListItemButton>
    ),
  },
  {
    name: "BottomNavigationAction",
    draw: (props: PressProps) => (
      <BottomNavigation value={null}>
        <BottomNavigationAction
          {...props}
          value="docs"
          label="Docs"
          icon={<svg aria-hidden="true" />}
        />
      </BottomNavigation>
    ),
  },
];

const links = [
  { kind: "an <a href>", link: <a href="/docs" /> },
  { kind: "a router link with `to`", link: <RouterLink to="/docs" /> },
];

afterEach(cleanup);

describe.each(components)("$name", ({ draw }) => {
  it("is a button element of type button without `render`", () => {
    render(draw({}));

    const button = screen.getByRole("button");
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
  });

  it.each(links)("is a link and no button with $kind", ({ link }) => {
    render(draw({ render: link }));

    expect(screen.getByRole("link").getAttribute("href")).toBe("/docs");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each(links)("calls onClick once on a click on $kind", async ({ link }) => {
    // jsdom cannot navigate, so the handler cancels the navigation.
    const onClick = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault(),
    );
    const user = userEvent.setup();
    render(draw({ render: link, onClick }));

    await user.click(screen.getByRole("link"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Button with an element in `render` that is no link", () => {
  it.each([
    { kind: "a <div>", element: <div />, tag: "DIV" },
    // biome-ignore lint/a11y/useValidAnchor: the case needs an anchor that is no link.
    { kind: "an <a> without href", element: <a />, tag: "A" },
  ])("has the role button on $kind", ({ element, tag }) => {
    render(<Button render={element}>Docs</Button>);

    expect(screen.getByRole("button", { name: "Docs" }).tagName).toBe(tag);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
