import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Input, Textarea } from "@/components/ui/input";

describe("Input", () => {
  it("associates the label with the field", () => {
    render(<Input label="Email" placeholder="you@example.com" />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("placeholder", "you@example.com");
  });

  it("announces validation errors", () => {
    render(<Input label="Password" error="Use at least 10 characters" />);
    const input = screen.getByLabelText("Password");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input.getAttribute("aria-describedby")).toContain("-error");
    expect(screen.getByRole("alert")).toHaveTextContent("Use at least 10 characters");
  });

  it("links hints without marking the field invalid", () => {
    render(<Input label="Username" hint="Lowercase only" />);
    const input = screen.getByLabelText("Username");

    expect(input).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Lowercase only")).toHaveAttribute("id", `${input.id}-hint`);
  });

  it("marks required fields", () => {
    render(<Input label="Email" required />);
    expect(screen.getByLabelText(/Email/)).toBeRequired();
  });
});

describe("Textarea", () => {
  it("renders with the requested row count", () => {
    render(<Textarea label="Bio" rows={6} />);
    expect(screen.getByLabelText("Bio")).toHaveAttribute("rows", "6");
  });
});
