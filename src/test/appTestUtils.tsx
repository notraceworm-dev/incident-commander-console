import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App";

export function renderApp() {
  return render(<App />);
}

export async function loadSample(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /load sample incident/i }));
  await screen.findByRole("heading", { level: 1, name: /ransomware precursor activity/i });
}

export async function loadSampleOnList(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /try with sample data/i }));
  await screen.findByRole("heading", { level: 1, name: /ransomware precursor activity/i });
}

export function dialog() {
  const element = screen.getByRole("dialog");
  return within(element);
}
