import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { dialog, loadSample, renderApp } from "../../test/appTestUtils";

describe("WarRoom", () => {
  it("shows live metrics, defanged indicators and the overdue actions first", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    expect(screen.getByText(/next update in/i)).toBeInTheDocument();
    expect(screen.getByText(/due soon/i)).toBeInTheDocument();
    expect(screen.getAllByText(/10\.20\.14\.77/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/10\[\.\]20\[\.\]14\[\.\]77/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/203\[\.\]0\[\.\]113\[\.\]45/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/203\.0\.113\.45/)).not.toBeInTheDocument();

    const overdueBadges = screen.getAllByText("Overdue");
    expect(overdueBadges.length).toBeGreaterThan(0);

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent(/Purge 214 malicious messages/);
  });

  it("edits the summary inline and appends a log entry", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    await user.click(screen.getByRole("button", { name: /edit what we know/i }));
    const textarea = screen.getByLabelText(/what we know/i);
    await user.clear(textarea);
    await user.type(textarea, "Confirmed ransomware staging on three servers.");
    await user.click(screen.getByRole("button", { name: /^save$/i }));

    expect(screen.getByText(/confirmed ransomware staging on three servers/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Summary updated/).length).toBeGreaterThan(0);
  });

  it("quick-adds an action, completes it, and supports the keyboard shortcut", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    fireEvent.keyDown(window, { key: "a" });
    expect(document.activeElement).toHaveAttribute("id", "action-title");

    await user.type(screen.getByLabelText(/^action$/i), "Block outbound C2 range");
    await user.type(screen.getByLabelText(/^owner$/i), "Marcus Webb");
    await user.click(screen.getByRole("button", { name: /add action/i }));

    expect(screen.getByText("Block outbound C2 range")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /mark done: block outbound c2 range/i }));
    expect(screen.getByRole("button", { name: /reopen: block outbound c2 range/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Action "Block outbound C2 range" marked done/).length).toBeGreaterThan(0);
  });

  it("changes phase and priority with a logged reason", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    await user.click(screen.getByRole("button", { name: /^change phase$/i }));
    const phaseDialog = dialog();
    fireEvent.change(phaseDialog.getByLabelText(/new phase/i), { target: { value: "Eradicating" } });
    fireEvent.change(phaseDialog.getByLabelText(/reason/i), {
      target: { value: "Payload removal started after forensics sign-off" },
    });
    fireEvent.click(phaseDialog.getByRole("button", { name: /^change phase$/i }));

    expect((await screen.findAllByText("Eradicating")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/Payload removal started/)).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /^change priority$/i }));
    const priorityDialog = dialog();
    fireEvent.change(priorityDialog.getByLabelText(/new priority/i), { target: { value: "P2" } });
    fireEvent.change(priorityDialog.getByLabelText(/reason/i), {
      target: { value: "Impact narrowed to finance only" },
    });
    fireEvent.click(priorityDialog.getByRole("button", { name: /^change priority$/i }));

    expect((await screen.findAllByText("P2")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/Priority changed from P1 to P2/)).length).toBeGreaterThan(0);
  });

  it("adds a decision-needed item for the executive update", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    await user.selectOptions(screen.getByLabelText(/^type$/i), "decision");
    await user.type(screen.getByLabelText(/^decision needed$/i), "Approve overtime for weekend restoration");
    await user.click(screen.getByRole("button", { name: /add action/i }));
    expect(screen.getByText("Approve overtime for weekend restoration")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /update composer/i }));
    await user.selectOptions(screen.getByLabelText(/audience/i), "executive");
    const textarea = screen.getByLabelText(/update text/i) as HTMLTextAreaElement;
    expect(textarea.value).toContain("DECISIONS NEEDED FROM THE EXECUTIVE");
    expect(textarea.value).toContain("Approve overtime for weekend restoration");
  });

  it("shows known IOCs defanged while keeping internal addresses real", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);

    expect(screen.getByRole("heading", { name: /known iocs/i })).toBeInTheDocument();
    expect(screen.getAllByText(/203\[\.\]0\[\.\]113\[\.\]45/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/10\.20\.14\.77/).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /^add$/i }));
    const iocDialog = dialog();
    await user.selectOptions(iocDialog.getByLabelText(/^type$/i), "ip");
    await user.type(iocDialog.getByLabelText(/real value/i), "198.51.100.9");
    await user.type(iocDialog.getByLabelText(/note/i), "Secondary beacon destination");
    await user.click(iocDialog.getByRole("button", { name: /add ioc/i }));
    expect((await screen.findAllByText(/198\[\.\]51\[\.\]100\[\.\]9/)).length).toBeGreaterThan(0);
  });

  it("toggles presentation mode", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);
    const button = screen.getByRole("button", { name: /presentation mode/i });
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector(".warroom.presentation")).not.toBeNull();
  });

  it("closes the incident from the war room and reopens it", async () => {
    const user = userEvent.setup();
    renderApp();
    await loadSample(user);
    await user.click(screen.getByRole("button", { name: /^close incident$/i }));
    const closeDialog = dialog();
    await user.clear(closeDialog.getByLabelText(/closure note/i));
    await user.type(closeDialog.getByLabelText(/closure note/i), "Resolved and monitored for 30 minutes");
    await user.click(closeDialog.getByRole("button", { name: /^close incident$/i }));

    expect((await screen.findAllByText("Closed")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /reopen incident/i }));
    expect((await screen.findAllByText("Monitoring")).length).toBeGreaterThan(0);
  });
});
