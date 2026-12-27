import { type MouseEvent, type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Popover from "../Popover";
import Select from "../Select";

afterEach(cleanup);

describe("Popover", () => {
  it("names the dialog with aria-label", async () => {
    render(
      <Popover open aria-label="Filters">
        Panel content
      </Popover>,
    );
    await screen.findByRole("dialog");

    expect(screen.getByRole("dialog", { name: "Filters" })).toBeDefined();
  });
});

interface OwnButtonProps {
  onClose: () => void;
  onButtonClick?: () => void;
  onElsewhereClick?: () => void;
  /** The button only opens the popover. Without it, the button toggles. */
  opensOnly?: boolean;
  children?: ReactNode;
}

/** An app that opens the popover from its own button, without `trigger`. */
function OwnButtonPopover({
  onClose,
  onButtonClick,
  onElsewhereClick,
  opensOnly = false,
  children,
}: OwnButtonProps) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          onButtonClick?.();
          setAnchor(opensOnly || anchor == null ? event.currentTarget : null);
        }}
      >
        Own button <span>icon</span>
      </button>
      <button type="button" onClick={onElsewhereClick}>
        Elsewhere
      </button>
      <Popover
        open={anchor != null}
        anchorEl={anchor}
        onClose={() => {
          onClose();
          // A browser applies the new state before the click handler of the button runs.
          // jsdom needs `flushSync` to do the same.
          flushSync(() => setAnchor(null));
        }}
      >
        Panel content
        {children}
      </Popover>
    </>
  );
}

type User = ReturnType<typeof userEvent.setup>;

const openFromOwnButton = async (
  props: Omit<OwnButtonProps, "onClose" | "onButtonClick"> = {},
) => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onButtonClick = vi.fn();
  render(
    <OwnButtonPopover
      {...props}
      onClose={onClose}
      onButtonClick={onButtonClick}
    />,
  );
  await user.click(screen.getByText("Own button"));
  await screen.findByText("Panel content");
  return { user, onClose, onButtonClick };
};

const expectClosed = () =>
  waitFor(() => expect(screen.queryByText("Panel content")).toBeNull());

describe("Popover at the own button of an app", () => {
  it.each([{ target: "Own button" }, { target: "icon" }])(
    "closes and stays closed on a second click on $target",
    async ({ target }) => {
      const { user, onClose } = await openFromOwnButton();

      await user.click(screen.getByText(target));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it("closes on a press elsewhere", async () => {
    const { user, onClose } = await openFromOwnButton();

    await user.click(screen.getByText("Elsewhere"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Escape", async () => {
    const { user, onClose } = await openFromOwnButton();

    await user.keyboard("{Escape}");

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    { button: "toggles", opensOnly: false, target: "Own button" },
    { button: "toggles", opensOnly: false, target: "icon" },
    { button: "only opens", opensOnly: true, target: "Own button" },
    { button: "only opens", opensOnly: true, target: "icon" },
  ])(
    "keeps the click of the closing press from a button that $button, and opens on the next press ($target)",
    async ({ opensOnly, target }) => {
      const { user, onClose, onButtonClick } = await openFromOwnButton({
        opensOnly,
      });

      await user.click(screen.getByText(target));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).toHaveBeenCalledTimes(1);

      await user.click(screen.getByText(target));

      expect(await screen.findByText("Panel content")).toBeDefined();
      expect(onButtonClick).toHaveBeenCalledTimes(2);
    },
  );

  it.each([
    {
      next: "a click",
      press: (user: User, button: HTMLElement) => user.click(button),
    },
    {
      next: "the Enter key",
      press: async (user: User, button: HTMLElement) => {
        act(() => button.focus());
        await user.keyboard("{Enter}");
      },
    },
  ])(
    "gives the button $next after a press on it that is dragged away",
    async ({ press }) => {
      const { user, onClose, onButtonClick } = await openFromOwnButton();
      const button = screen.getByText("Own button");

      await user.pointer([
        { keys: "[MouseLeft>]", target: button },
        { target: screen.getByText("Elsewhere") },
        { keys: "[/MouseLeft]" },
      ]);
      // A release outside the button gives no click. Escape closes a popover that is still open.
      await user.keyboard("{Escape}");
      await expectClosed();
      await press(user, button);

      expect(await screen.findByText("Panel content")).toBeDefined();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).toHaveBeenCalledTimes(2);
    },
  );

  it("gives a press on another button to that button", async () => {
    const onElsewhereClick = vi.fn();
    const { user, onClose } = await openFromOwnButton({ onElsewhereClick });

    await user.click(screen.getByText("Elsewhere"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onElsewhereClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    { button: "toggles", opensOnly: false },
    { button: "only opens", opensOnly: true },
  ])(
    "closes on a button that $button after a choice in a select inside",
    async ({ opensOnly }) => {
      const { user, onClose, onButtonClick } = await openFromOwnButton({
        opensOnly,
        children: (
          <Select
            aria-label="Fruit"
            options={[
              { value: "apple", label: "Apple" },
              { value: "pear", label: "Pear" },
            ]}
          />
        ),
      });
      const select = screen.getByRole("combobox", { name: "Fruit" });
      await user.click(select);
      await user.click(await screen.findByRole("option", { name: "Pear" }));
      await waitFor(() =>
        expect(select.getAttribute("aria-expanded")).toBe("false"),
      );
      expect(select.textContent).toContain("Pear");
      expect(onClose).not.toHaveBeenCalled();

      await user.click(screen.getByText("Own button"));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).toHaveBeenCalledTimes(1);
    },
  );
});

/** An app whose popover is open at the first render, without a press on its own button. */
function OpenAtStartPopover({
  onClose,
  onButtonClick,
  opensOnly = false,
  buttonAfter = false,
}: OwnButtonProps & { buttonAfter?: boolean }) {
  const [button, setButton] = useState<Element | null>(null);
  const [open, setOpen] = useState(true);
  const ownButton = (
    <button
      type="button"
      ref={setButton}
      onClick={() => {
        onButtonClick?.();
        setOpen(opensOnly || !open);
      }}
    >
      Own button
    </button>
  );
  return (
    <>
      {buttonAfter ? null : ownButton}
      <Popover
        open={open}
        anchorEl={button}
        onClose={() => {
          onClose();
          flushSync(() => setOpen(false));
        }}
      >
        Panel content
      </Popover>
      {buttonAfter ? ownButton : null}
    </>
  );
}

const renderOpenAtStart = async (opensOnly: boolean, buttonAfter = false) => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  const onButtonClick = vi.fn();
  render(
    <OpenAtStartPopover
      opensOnly={opensOnly}
      buttonAfter={buttonAfter}
      onClose={onClose}
      onButtonClick={onButtonClick}
    />,
  );
  await screen.findByText("Panel content");
  const dialog = screen.getByRole("dialog");
  await waitFor(() =>
    expect(dialog.contains(document.activeElement)).toBe(true),
  );
  return { user, onClose, onButtonClick };
};

describe("Popover that is open at the first render", () => {
  it.each([
    { button: "toggles", opensOnly: false },
    { button: "only opens", opensOnly: true },
  ])(
    "closes on its button that $button, and opens on the next press",
    async ({ opensOnly }) => {
      const { user, onClose, onButtonClick } =
        await renderOpenAtStart(opensOnly);

      await user.click(screen.getByText("Own button"));

      await expectClosed();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onButtonClick).not.toHaveBeenCalled();

      await user.click(screen.getByText("Own button"));

      expect(await screen.findByText("Panel content")).toBeDefined();
      expect(onButtonClick).toHaveBeenCalledTimes(1);
    },
  );

  it("opens on Enter after the focus moved to its button and closed it", async () => {
    // Tab leaves the popover for the element after `<Popover>`. Shift+Tab does not close it.
    const { user, onClose, onButtonClick } = await renderOpenAtStart(
      false,
      true,
    );
    const button = screen.getByText("Own button");

    await user.tab();
    await expectClosed();
    expect(document.activeElement).toBe(button);
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard("{Enter}");

    expect(await screen.findByText("Panel content")).toBeDefined();
    expect(onButtonClick).toHaveBeenCalledTimes(1);
  });
});

/** An app with one popover that two buttons share. It stands at the button that was pressed last. */
function SharedPopover({
  onClose,
  onSecondClick,
}: {
  onClose: () => void;
  onSecondClick: () => void;
}) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  const toggle = (event: MouseEvent<HTMLButtonElement>) =>
    setAnchor(anchor === event.currentTarget ? null : event.currentTarget);
  return (
    <>
      <button type="button" onClick={toggle}>
        First
      </button>
      <button
        type="button"
        onClick={(event) => {
          onSecondClick();
          toggle(event);
        }}
      >
        Second
      </button>
      <Popover
        open={anchor != null}
        anchorEl={anchor}
        onClose={() => {
          onClose();
          flushSync(() => setAnchor(null));
        }}
      >
        Panel content
      </Popover>
    </>
  );
}

describe("Popover that two buttons share", () => {
  it("closes on a second press on the button that it moved to", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSecondClick = vi.fn();
    render(<SharedPopover onClose={onClose} onSecondClick={onSecondClick} />);
    await user.click(screen.getByText("First"));
    await screen.findByText("Panel content");
    await user.click(screen.getByText("Second"));
    await screen.findByText("Panel content");

    await user.click(screen.getByText("Second"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onSecondClick).toHaveBeenCalledTimes(1);
  });
});

describe("Popover with a trigger", () => {
  it("closes on a second click on the trigger", async () => {
    const user = userEvent.setup();
    render(
      <Popover trigger={<button type="button">Open</button>}>
        Panel content
      </Popover>,
    );
    await user.click(screen.getByText("Open"));
    await screen.findByText("Panel content");

    await user.click(screen.getByText("Open"));

    await expectClosed();
  });
});

/** An app that places the popover at a card around its trigger. */
function CardPopover({ onClose }: { onClose: () => void }) {
  const [card, setCard] = useState<Element | null>(null);
  return (
    <div ref={setCard}>
      <p>Card text</p>
      <Popover
        trigger={<button type="button">Open</button>}
        anchorEl={card}
        onClose={onClose}
      >
        Panel content
      </Popover>
    </div>
  );
}

const openFromCard = async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  render(<CardPopover onClose={onClose} />);
  await user.click(screen.getByText("Open"));
  await screen.findByText("Panel content");
  return { user, onClose };
};

describe("Popover with a trigger inside its anchor", () => {
  it("closes on a press on the text of the card", async () => {
    const { user, onClose } = await openFromCard();

    await user.click(screen.getByText("Card text"));

    await expectClosed();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on a second press on the trigger", async () => {
    const { user } = await openFromCard();

    await user.click(screen.getByText("Open"));

    await expectClosed();
  });
});
