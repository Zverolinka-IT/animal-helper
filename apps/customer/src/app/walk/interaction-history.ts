import {
  interactionHistoryByteSize,
  interactionHistoryEntrySchema,
  MAX_INTERACTION_HISTORY_BYTES,
  MAX_INTERACTION_HISTORY_ENTRIES,
  type InteractionHistory,
  type InteractionHistoryEntry
} from '@animal-helper/contracts'

type WithoutTimestamp<T> = T extends InteractionHistoryEntry ? Omit<T, 'occurredAt'> : never
export type Interaction = WithoutTimestamp<InteractionHistoryEntry>

export const interactionLabel = (label: string) => label.trim().slice(0, 400)

export function appendInteraction(previous: InteractionHistory | undefined, interaction: Interaction) {
  const parsed = interactionHistoryEntrySchema.safeParse({ ...interaction, occurredAt: new Date().toISOString() })
  if (!parsed.success) return previous
  const last = previous?.entries.at(-1)
  if (parsed.data.kind === 'submit' && last?.kind === 'submit' && last.screen.id === parsed.data.screen.id)
    return previous

  const history: InteractionHistory = {
    schemaVersion: 1,
    entries: [...(previous?.entries ?? []), parsed.data],
    omitted: previous?.omitted ?? 0
  }
  while (
    history.entries.length > MAX_INTERACTION_HISTORY_ENTRIES ||
    interactionHistoryByteSize(history) > MAX_INTERACTION_HISTORY_BYTES
  ) {
    history.entries.shift()
    history.omitted++
  }
  return history.entries.length ? history : previous
}
