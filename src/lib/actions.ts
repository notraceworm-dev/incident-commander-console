import type { ActionStatus, IncidentAction } from "../data/schema";
import { toMs } from "./time";

export type ActionTiming = "overdue" | "due_soon" | "on_time" | "done";
export type ActionSort = "due" | "priority" | "owner" | "status" | "created";

const SOON_MS = 15 * 60_000;
const PRIORITY_RANK: Record<IncidentAction["priority"], number> = { high: 0, medium: 1, low: 2 };
const STATUS_RANK: Record<ActionStatus, number> = { open: 0, in_progress: 1, done: 2 };

export function isActionOverdue(action: IncidentAction, now: number = Date.now()): boolean {
  return action.status !== "done" && toMs(action.dueAt) < now;
}

export function actionTiming(action: IncidentAction, now: number = Date.now()): ActionTiming {
  if (action.status === "done") return "done";
  const remaining = toMs(action.dueAt) - now;
  if (remaining < 0) return "overdue";
  if (remaining <= SOON_MS) return "due_soon";
  return "on_time";
}

/**
 * Overdue actions float to the top whatever the sort key (the brief's "overdue
 * first"); completed actions sink to the bottom.
 */
export function sortActions(
  actions: readonly IncidentAction[],
  now: number = Date.now(),
  sortBy: ActionSort = "due",
): IncidentAction[] {
  const overdue: IncidentAction[] = [];
  const active: IncidentAction[] = [];
  const done: IncidentAction[] = [];
  for (const action of actions) {
    if (action.status === "done") done.push(action);
    else if (isActionOverdue(action, now)) overdue.push(action);
    else active.push(action);
  }

  const comparator = (a: IncidentAction, b: IncidentAction): number => {
    switch (sortBy) {
      case "priority":
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || toMs(a.dueAt) - toMs(b.dueAt);
      case "owner":
        return a.owner.localeCompare(b.owner, "en", { sensitivity: "base" }) || toMs(a.dueAt) - toMs(b.dueAt);
      case "status":
        return STATUS_RANK[a.status] - STATUS_RANK[b.status] || toMs(a.dueAt) - toMs(b.dueAt);
      case "created":
        return toMs(b.createdAt) - toMs(a.createdAt);
      case "due":
      default:
        return toMs(a.dueAt) - toMs(b.dueAt);
    }
  };

  return [...overdue.sort(comparator), ...active.sort(comparator), ...done.sort(comparator)];
}

export interface ActionCounts {
  total: number;
  open: number;
  inProgress: number;
  done: number;
  overdue: number;
}

export function actionCounts(actions: readonly IncidentAction[], now: number = Date.now()): ActionCounts {
  return actions.reduce<ActionCounts>(
    (counts, action) => {
      const next = { ...counts, total: counts.total + 1 };
      if (action.status === "open") next.open += 1;
      if (action.status === "in_progress") next.inProgress += 1;
      if (action.status === "done") next.done += 1;
      if (isActionOverdue(action, now)) next.overdue += 1;
      return next;
    },
    { total: 0, open: 0, inProgress: 0, done: 0, overdue: 0 },
  );
}
