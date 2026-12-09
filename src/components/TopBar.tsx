import { Code2, RadioTower, ShieldCheck } from "lucide-react";

export default function TopBar() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-6 py-3">
        <RadioTower className="h-6 w-6 text-accent" aria-hidden="true" />
        <div className="mr-auto">
          <span className="block text-sm font-semibold leading-tight">Incident Commander Console</span>
          <span className="block text-xs text-muted">SOC Toolkit</span>
        </div>
        <span className="badge badge-ok">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Privacy: runs locally
        </span>
        <a
          href="https://github.com/notraceworm-dev/incident-commander-console"
          className="btn btn-ghost"
          aria-label="Source code on GitHub"
          title="Source repository on GitHub"
        >
          <Code2 className="h-4 w-4" aria-hidden="true" />
          Source
        </a>
      </div>
    </header>
  );
}
