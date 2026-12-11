import type { CaseStore, StoredCase } from '@animal-helper/client'
import { createIdbRecordStore } from '@animal-helper/client/browser'
import type { ReportAttachment } from './report-media'

type DraftMedia = { streamId: string; attachments: ReportAttachment[] }

export type DraftMediaStore = {
  load: (streamId: string) => Promise<ReportAttachment[]>
  save: (streamId: string, attachments: ReportAttachment[]) => Promise<boolean>
  clear: (streamId?: string) => Promise<void>
}

export function createDraftMediaStore(indexedDb: IDBFactory, cases: CaseStore): DraftMediaStore {
  // Keep binary files out of the walk checkpoint and its sessionStorage journal.
  const record = createIdbRecordStore<DraftMedia>(indexedDb, 'animal-helper.draft-media', 'media')

  function withCase<T>(operation: (current: StoredCase | undefined) => Promise<T>) {
    const run = async () => operation(await cases.load())
    return cases.exclusive ? cases.exclusive(run) : run()
  }

  return {
    load(streamId) {
      return withCase(async current => {
        if (current?.streamId !== streamId || !current.mutationAllowed) return []
        const saved = await record.load()
        if (saved?.streamId === streamId) return saved.attachments
        if (saved) await record.clear()
        return []
      })
    },
    save(streamId, attachments) {
      return withCase(async current => {
        if (current?.streamId !== streamId || !current.mutationAllowed) return false
        if (attachments.length) await record.save({ streamId, attachments })
        else await record.clear()
        return true
      })
    },
    clear(streamId) {
      return withCase(async current => {
        const saved = await record.load()
        if (saved && (streamId ? saved.streamId === streamId : !current?.mutationAllowed)) await record.clear()
      })
    }
  }
}
