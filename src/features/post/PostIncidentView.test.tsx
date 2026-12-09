import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dialog, loadSample, renderApp } from "../../test/appTestUtils";

describe("PostIncidentView", () => {
  it("explains that the package is locked until the incident is closed", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);
    await user.click(screen.getByRole("button", { name: /post-incident/i }));
    expect(screen.getByRole("heading", { name: /available once the incident is closed/i })).toBeInTheDocument();
  });

  it("generates markdown and JSON after closing, then reopens", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);
    await user.click(screen.getByRole("button", { name: /^close incident$/i }));
    const closeDialog = dialog();
    await user.click(closeDialog.getByRole("button", { name: /^close incident$/i }));

    await user.click(screen.getByRole("button", { name: /post-incident/i }));
    expect(screen.getByRole("heading", { level: 1, name: /post-incident package/i })).toBeInTheDocument();
    const preview = document.querySelector("pre");
    expect(preview?.textContent).toContain("# Post-incident package — INC-2026-0007");
    expect(preview?.textContent).toContain("## Decisions");
    expect(preview?.textContent).toContain("## SLA results");

    await user.click(screen.getByRole("button", { name: /^json$/i }));
    const jsonPreview = document.querySelector("pre");
    expect(jsonPreview?.textContent).toContain('"caseNumber": "INC-2026-0007"');
    expect(jsonPreview?.textContent).toContain('"derived"');

    await user.click(screen.getByRole("button", { name: /^reopen$/i }));
    expect(await screen.findByText(/available once the incident is closed/i)).toBeInTheDocument();
  });
});
