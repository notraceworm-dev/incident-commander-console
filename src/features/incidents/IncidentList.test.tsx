import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dialog, renderApp } from "../../test/appTestUtils";
describe("IncidentList and declare wizard", () => {
  it("starts empty and shows the sample as an explicit choice", () => {
    renderApp();
    expect(screen.getByRole("heading", { level: 1, name: /major incidents/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /no incidents yet/i })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /declare incident/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /load sample incident/i })).toBeInTheDocument();
    expect(screen.queryByText(/INC-2026-0007/)).not.toBeInTheDocument();
  });

  it("declares an incident through the two-step wizard and opens the war room", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getAllByRole("button", { name: /declare incident/i })[0]);

    await user.type(screen.getByLabelText(/incident title/i), "Suspicious PowerShell on NORTHWIND-DC01");
    await user.type(screen.getByLabelText(/^client$/i), "Northwind Traders");
    await user.selectOptions(screen.getByLabelText(/priority/i), "P2");
    await user.type(screen.getByLabelText(/incident commander/i), "Alex Chen");
    await user.click(screen.getByRole("button", { name: /^next$/i }));

    await user.type(screen.getByLabelText(/what we know so far/i), "Encoded PowerShell ran as a service account.");
    await user.click(dialog().getByRole("button", { name: /declare incident/i }));

    expect(
      await screen.findByRole("heading", { level: 1, name: /suspicious powershell on northwind-dc01/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Alex Chen")).toBeInTheDocument();
    expect(screen.getByText(/INC-\d{4}-001/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("incident-commander-console.v1") ?? "{}").incidents).toHaveLength(1);
  });

  it("validates the first wizard step before moving on", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getAllByRole("button", { name: /declare incident/i })[0]);
    await user.click(screen.getByRole("button", { name: /^next$/i }));
    expect(screen.getAllByText(/title needs at least 3 characters/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/step 1 of 2/i)).toBeInTheDocument();
  });
});
