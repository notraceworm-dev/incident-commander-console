import type { MajorIncident } from "../data/schema";

export type IncidentSection = "warroom" | "composer" | "timeline" | "post";

const SECTIONS: { key: IncidentSection; label: string }[] = [
  { key: "warroom", label: "War room" },
  { key: "composer", label: "Update composer" },
  { key: "timeline", label: "Timeline" },
  { key: "post", label: "Post-incident" },
];

export default function IncidentTabs({
  incident,
  current,
  onNavigate,
}: {
  incident: MajorIncident;
  current: IncidentSection;
  onNavigate: (section: IncidentSection) => void;
}) {
  return (
    <nav aria-label="Incident sections" className="flex flex-wrap items-center gap-2">
      {SECTIONS.map((section) => {
        const active = section.key === current;
        return (
          <button
            key={section.key}
            type="button"
            className={active ? "btn btn-primary" : "btn"}
            aria-current={active ? "page" : undefined}
            onClick={() => onNavigate(section.key)}
          >
            {section.label}
            {section.key === "composer" && <span className="text-xs opacity-80">({incident.updates.length} sent)</span>}
            {section.key === "post" && incident.phase !== "Closed" && (
              <span className="text-xs opacity-80">(on close)</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
