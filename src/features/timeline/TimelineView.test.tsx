import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { loadSample, renderApp } from "../../test/appTestUtils";

describe("TimelineView", () => {
  it("filters the append-only log by type and search", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);
    await user.click(screen.getByRole("button", { name: /^timeline$/i }));

    expect(screen.getByRole("heading", { level: 1, name: /timeline and event log/i })).toBeInTheDocument();
    expect(screen.getByText(/append-only record/i)).toBeInTheDocument();
    expect(screen.getByText(/Declare a P1 major incident and open the war room/)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter by type/i), "decision");
    expect(screen.getByText(/Declare a P1 major incident and open the war room/)).toBeInTheDocument();
    expect(screen.queryByText("Bridge details updated.")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter by type/i), "all");
    await user.type(screen.getByLabelText(/search entries/i), "Litware");
    expect(screen.getByText(/Engage Litware forensics/)).toBeInTheDocument();
    expect(screen.queryByText(/Bridge details updated/)).not.toBeInTheDocument();
  });

  it("appends a manual entry and keeps it visible after filtering", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);
    await user.click(screen.getByRole("button", { name: /^timeline$/i }));

    await user.type(screen.getByLabelText(/^entry$/i), "Bridge reissued after the first call dropped");
    await user.click(screen.getByRole("button", { name: /append entry/i }));
    expect(await screen.findByRole("status")).toHaveTextContent(/appended/i);
    expect(screen.getByText("Bridge reissued after the first call dropped")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/filter by type/i), "note");
    expect(screen.getByText("Bridge reissued after the first call dropped")).toBeInTheDocument();
  });
});
