import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import Alert, { AlertTitle } from "./Alert";

afterEach(cleanup);

describe("Alert role", () => {
  it.each([
    { severity: undefined, role: "status" },
    { severity: "success" as const, role: "status" },
    { severity: "info" as const, role: "status" },
    { severity: "warning" as const, role: "status" },
    { severity: "error" as const, role: "alert" },
  ])("is $role with the severity $severity", ({ severity, role }) => {
    render(
      <Alert severity={severity}>
        <AlertTitle>Payment</AlertTitle>
        The bank sent an answer.
      </Alert>,
    );

    expect(screen.getByRole(role).textContent).toBe(
      "PaymentThe bank sent an answer.",
    );
  });

  it("takes the role of the app", () => {
    render(
      <Alert severity="error" role="status">
        Failed
      </Alert>,
    );

    expect(screen.getByRole("status").textContent).toBe("Failed");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("Alert icon", () => {
  it("is decoration by default", () => {
    render(<Alert>Saved</Alert>);

    const icon = screen.getByRole("status").querySelector("svg");

    expect(icon?.getAttribute("aria-hidden")).toBe("true");
  });

  it("is the icon of the app in place of the default one", () => {
    render(<Alert icon={<img src="/bell.png" alt="Bell" />}>Saved</Alert>);

    expect(screen.getByRole("img", { name: "Bell" })).toBeDefined();
    expect(screen.getByRole("status").querySelector("svg")).toBeNull();
  });

  it("is left out with null", () => {
    render(<Alert icon={null}>Saved</Alert>);

    expect(screen.getByRole("status").querySelector("svg")).toBeNull();
  });
});

describe("Alert actions", () => {
  it("has no button without action and onClose", () => {
    render(<Alert>Saved</Alert>);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the action without a close button", () => {
    render(<Alert action={<button type="button">Undo</button>}>Saved</Alert>);

    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Undo"]);
  });

  it.each([
    { closeLabel: undefined, name: "Close" },
    { closeLabel: "Dismiss", name: "Dismiss" },
  ])(
    "calls onClose once on a press of the button $name",
    async ({ closeLabel, name }) => {
      const onClose = vi.fn();
      render(
        <Alert
          onClose={onClose}
          closeLabel={closeLabel}
          action={<button type="button">Undo</button>}
        >
          Saved
        </Alert>,
      );
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: "Undo" }));
      expect(onClose).not.toHaveBeenCalled();

      await user.click(screen.getByRole("button", { name }));
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );
});
