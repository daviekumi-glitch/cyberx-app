import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/components/ui/button";

describe("Button", () => {
  it("renders its label and responds to clicks", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is disabled and announced as busy while loading", () => {
    render(<Button loading>Saving</Button>);
    const button = screen.getByRole("button", { name: "Saving" });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("applies variant and size classes", () => {
    render(<Button variant="danger" size="lg">Delete</Button>);
    const button = screen.getByRole("button", { name: "Delete" });

    expect(button.className).toContain("bg-danger");
    expect(button.className).toContain("h-12");
  });

  it("respects an explicit disabled prop", () => {
    render(<Button disabled>Stop</Button>);
    expect(screen.getByRole("button", { name: "Stop" })).toBeDisabled();
  });
});
