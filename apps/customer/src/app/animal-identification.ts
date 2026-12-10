// One authoritative result; hierarchy context is represented only by path.
export type AnimalIdentification = { path: string[] } & (
  | { kind: 'species'; speciesId: string; source?: 'ai'; description?: never }
  | { kind: 'other'; description: string; speciesId?: never; source?: never }
  | { kind: 'unknown'; speciesId?: never; description?: never; source?: never }
)
