import { useState, type ReactNode } from "react";
import TopBar from "./components/TopBar";
import Footer from "./components/Footer";
import ErrorBoundary from "./components/ErrorBoundary";
import IncidentList from "./features/incidents/IncidentList";
import WarRoom from "./features/warroom/WarRoom";
import Composer from "./features/composer/Composer";
import TimelineView from "./features/timeline/TimelineView";
import PostIncidentView from "./features/post/PostIncidentView";
import type { IncidentSection } from "./features/IncidentTabs";
import { useIncidentStore } from "./hooks/useIncidentStore";
import { createIncident, markUpdateSent } from "./lib/incidentOps";
import { createSampleIncident } from "./data/sample";
import type { DeclareForm } from "./data/validation";

type Route = { name: "list" } | { name: IncidentSection; id: string };

export default function App() {
  const { store, addIncident, updateIncident, clearAll, storageError } = useIncidentStore();
  const [route, setRoute] = useState<Route>({ name: "list" });

  const selected = route.name === "list" ? undefined : store.incidents.find((incident) => incident.id === route.id);

  const openIncident = (id: string) => setRoute({ name: "warroom", id });

  const navigate = (section: IncidentSection) => {
    if (selected) setRoute({ name: section, id: selected.id });
  };

  const declareIncident = (input: DeclareForm) => {
    const incident = createIncident({ ...input, now: new Date().toISOString() }, store.incidents.length + 1);
    addIncident(incident);
    setRoute({ name: "warroom", id: incident.id });
  };

  const loadSample = () => {
    const incident = createSampleIncident();
    addIncident(incident);
    setRoute({ name: "warroom", id: incident.id });
  };

  const clearEverything = () => {
    clearAll();
    setRoute({ name: "list" });
  };

  let content: ReactNode;
  if (!selected) {
    content = (
      <IncidentList
        incidents={store.incidents}
        storageError={storageError}
        onOpen={openIncident}
        onDeclare={declareIncident}
        onLoadSample={loadSample}
        onClearAll={clearEverything}
      />
    );
  } else if (route.name === "warroom") {
    content = (
      <WarRoom
        incident={selected}
        onUpdate={(updater) => updateIncident(selected.id, updater)}
        onNavigate={navigate}
        onBack={() => setRoute({ name: "list" })}
      />
    );
  } else if (route.name === "composer") {
    content = (
      <Composer
        incident={selected}
        onMarkSent={(input) => {
          const at = new Date().toISOString();
          updateIncident(selected.id, (current) => {
            const author =
              current.roles.find((role) => role.kind === "incident_commander")?.person || "Incident commander";
            return markUpdateSent(current, input, author, at);
          });
        }}
        onNavigate={navigate}
        onBack={() => setRoute({ name: "list" })}
      />
    );
  } else if (route.name === "timeline") {
    content = (
      <TimelineView
        incident={selected}
        onUpdate={(updater) => updateIncident(selected.id, updater)}
        onNavigate={navigate}
        onBack={() => setRoute({ name: "list" })}
      />
    );
  } else {
    content = (
      <PostIncidentView
        incident={selected}
        onUpdate={(updater) => updateIncident(selected.id, updater)}
        onNavigate={navigate}
        onBack={() => setRoute({ name: "list" })}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg"
      >
        Skip to content
      </a>
      <TopBar />
      <main id="main-content" className="mx-auto w-full max-w-[1400px] flex-1 px-6 py-6">
        <ErrorBoundary>{content}</ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}
