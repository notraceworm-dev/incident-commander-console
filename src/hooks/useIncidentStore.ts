import { useCallback, useState } from "react";
import type { IncidentStore, MajorIncident } from "../data/schema";
import { clearStore, emptyStore, loadStore, saveStore } from "../data/storage";

export interface IncidentStoreApi {
  store: IncidentStore;
  addIncident: (incident: MajorIncident) => void;
  updateIncident: (id: string, updater: (incident: MajorIncident) => MajorIncident) => void;
  clearAll: () => void;
  storageError: boolean;
}

/**
 * localStorage is the only persistence. The store starts empty unless the
 * analyst previously saved something; sample data is always explicit.
 */
export function useIncidentStore(): IncidentStoreApi {
  const [store, setStore] = useState<IncidentStore>(() => loadStore());
  const [storageError, setStorageError] = useState(false);

  const commit = useCallback((next: IncidentStore) => {
    setStore(next);
    setStorageError(!saveStore(next));
  }, []);

  const addIncident = useCallback(
    (incident: MajorIncident) => {
      commit({
        ...store,
        incidents: [incident, ...store.incidents.filter((item) => item.id !== incident.id)],
      });
    },
    [store, commit],
  );

  const updateIncident = useCallback(
    (id: string, updater: (incident: MajorIncident) => MajorIncident) => {
      commit({
        ...store,
        incidents: store.incidents.map((incident) => (incident.id === id ? updater(incident) : incident)),
      });
    },
    [store, commit],
  );

  const clearAll = useCallback(() => {
    clearStore();
    setStore(emptyStore());
    setStorageError(false);
  }, []);

  return { store, addIncident, updateIncident, clearAll, storageError };
}
