import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { loadSample, renderApp } from "../../test/appTestUtils";

describe("Composer", () => {
  it("generates from live state, changes type and audience, and marks an update sent", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    await user.click(screen.getByRole("button", { name: /update composer/i }));
    const textarea = screen.getByLabelText(/update text/i);
    expect((textarea as HTMLTextAreaElement).value).toContain("INCIDENT UPDATE — P1 INC-2026-0007");

    await user.selectOptions(screen.getByLabelText(/update type/i), "major");
    expect((textarea as HTMLTextAreaElement).value).toContain("Major development");
    await user.selectOptions(screen.getByLabelText(/audience/i), "client");
    expect((textarea as HTMLTextAreaElement).value).toContain("WHAT WE ARE DOING");
    expect((textarea as HTMLTextAreaElement).value).toContain("10.20.14.77");
    expect((textarea as HTMLTextAreaElement).value).toContain("203[.]0[.]113[.]45");
    expect((textarea as HTMLTextAreaElement).value).not.toContain("203.0.113.45");
    expect((textarea as HTMLTextAreaElement).value).toContain("elena.petrova@example.com");

    await user.click(screen.getByRole("button", { name: /mark as sent/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/marked as sent/i);
    expect(screen.getByRole("heading", { name: /sent updates \(4\)/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^war room$/i }));
    expect(screen.getByText(/Scheduled/)).toBeInTheDocument();
    expect(screen.getAllByText(/Major development sent to Client/).length).toBeGreaterThan(0);
  });

  it("refuses to mark an empty update as sent and copies to the clipboard", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderApp();
    await loadSample(user);
    await user.click(screen.getByRole("button", { name: /update composer/i }));

    await user.clear(screen.getByLabelText(/update text/i));
    await user.click(screen.getByRole("button", { name: /mark as sent/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/write the update/i);

    await user.click(screen.getByRole("button", { name: /copy plain text/i }));
    expect(writeText).toHaveBeenCalled();
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });
});
