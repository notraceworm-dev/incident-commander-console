import { z } from "zod";
import { ActionPriority, IocType, Phase, Priority, WorkstreamStatus } from "./schema";
import { isHttpUrl } from "../lib/text";

const dueDate = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), { message: "Enter a valid due date and time" });

export const declareSchema = z.object({
  title: z.string().trim().min(3, "Title needs at least 3 characters").max(200),
  client: z.string().trim().min(2, "Client needs at least 2 characters").max(120),
  priority: Priority,
  commander: z.string().trim().min(2, "Name the incident commander").max(120),
  summary: z.string().trim().min(3, "Add what you know so far").max(4000),
  impact: z.string().trim().max(4000),
  hypothesis: z.string().trim().max(4000),
});
export type DeclareForm = z.infer<typeof declareSchema>;

export const declareStepOneSchema = declareSchema.pick({ title: true, client: true, priority: true, commander: true });

export const phaseChangeSchema = z.object({
  phase: Phase,
  reason: z.string().trim().min(3, "A reason is required and is written to the event log").max(500),
});

export const priorityChangeSchema = z.object({
  priority: Priority,
  reason: z.string().trim().min(3, "A reason is required and is written to the event log").max(500),
});

export const actionFormSchema = z.object({
  title: z.string().trim().min(3, "Describe the action").max(200),
  owner: z.string().trim().max(120),
  priority: ActionPriority,
  workstreamId: z.string().max(80).nullable(),
  dueAt: dueDate,
});

export const decisionFormSchema = z.object({
  decision: z.string().trim().min(3, "Describe the decision").max(4000),
  madeBy: z.string().trim().max(120),
  rationale: z.string().trim().max(4000),
});

export const noteFormSchema = z.object({
  text: z.string().trim().min(2, "Write the entry").max(4000),
  author: z.string().trim().min(1, "Who is recording this?").max(120),
});

export const iocFormSchema = z
  .object({
    type: IocType,
    value: z.string().trim().min(3, "Enter the indicator").max(500),
    note: z.string().trim().max(500),
  })
  .superRefine(({ type, value }, context) => {
    const valid =
      type === "url"
        ? isHttpUrl(value)
        : type === "ip"
          ? /^\d{1,3}(\.\d{1,3}){3}$/.test(value)
          : type === "hash"
            ? /^[a-f0-9]{32,64}$/i.test(value)
            : type === "domain"
              ? /^(?=.{3,253}$)([a-z0-9-]+\.)+[a-z]{2,63}$/i.test(value)
              : true;
    if (!valid) {
      context.addIssue({
        code: "custom",
        path: ["value"],
        message:
          type === "url"
            ? "Enter a full http(s) URL"
            : type === "ip"
              ? "Enter a dotted IPv4 address"
              : type === "hash"
                ? "Enter a 32–64 character hex hash"
                : "Enter a domain name such as bad.example.com",
      });
    }
  });

export const workstreamFormSchema = z.object({
  name: z.string().trim().min(2, "Name the workstream").max(120),
  owner: z.string().trim().max(120),
  status: WorkstreamStatus,
  note: z.string().trim().max(4000),
});

export const bridgeFormSchema = z.object({
  callLink: z
    .string()
    .trim()
    .max(400)
    .refine((value) => value === "" || isHttpUrl(value), { message: "Enter an http(s) link or leave it empty" }),
  dialIn: z.string().trim().max(200),
  chatChannel: z.string().trim().max(200),
});

export const settingsFormSchema = z.object({
  p1Minutes: z.coerce.number().int().min(1, "At least 1 minute").max(1440),
  p2Minutes: z.coerce.number().int().min(1, "At least 1 minute").max(1440),
  acknowledgeMinutes: z.coerce.number().int().min(1).max(1440),
  notifyClientMinutes: z.coerce.number().int().min(1).max(1440),
  firstUpdateMinutes: z.coerce.number().int().min(1).max(1440),
});

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form";
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !result[key]) result[key] = issue.message;
  }
  return result;
}
