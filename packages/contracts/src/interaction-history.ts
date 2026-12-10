import { z } from "zod";

export const MAX_INTERACTION_HISTORY_BYTES = 48_000;
export const MAX_INTERACTION_HISTORY_ENTRIES = 240;

const label = z.string().trim().min(1).max(400);
const screenId = z
  .string()
  .regex(/^(W\d{2}[a-z]?|\/contacts\/[a-z0-9][a-z0-9-]{0,47})$/u);
const screen = z.strictObject({ id: screenId, title: label.optional() });
const option = z.strictObject({
  label,
  phones: z.array(label).max(20).optional(),
});
const event = {
  occurredAt: z.iso.datetime(),
  screen,
};

export const interactionHistoryEntrySchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...event,
    kind: z.literal("screen"),
    from: screenId.optional(),
    back: z.boolean(),
  }),
  z.strictObject({
    ...event,
    kind: z.literal("help_options"),
    options: z.array(option).min(1).max(60),
  }),
  z.strictObject({
    ...event,
    kind: z.literal("contact_tap"),
    label,
    phone: label.optional(),
  }),
  z.strictObject({ ...event, kind: z.literal("action"), label }),
  z.strictObject({
    ...event,
    kind: z.literal("answer"),
    label,
    selected: z.boolean(),
  }),
  z.strictObject({ ...event, kind: z.literal("submit"), label }),
]);

const historyShape = z.strictObject({
  schemaVersion: z.literal(1),
  entries: z
    .array(interactionHistoryEntrySchema)
    .min(1)
    .max(MAX_INTERACTION_HISTORY_ENTRIES),
  omitted: z.int().nonnegative(),
});

export const interactionHistorySchema = historyShape.refine(
  (value) => interactionHistoryByteSize(value) <= MAX_INTERACTION_HISTORY_BYTES,
  {
    message: "interaction history exceeds its byte budget",
  },
);

export type InteractionHistoryEntry = z.infer<
  typeof interactionHistoryEntrySchema
>;
export type InteractionHistory = z.infer<typeof historyShape>;

export const interactionHistoryByteSize = (history: InteractionHistory) =>
  // Each percent-encoded UTF-8 byte is represented by one three-character escape.
  encodeURI(JSON.stringify(history)).replace(/%[0-9A-F]{2}/g, "_").length;
