import type { CaseStore, StoredCase } from '@animal-helper/client'
import { createIdbRecordStore } from '@animal-helper/client/browser'
import type { ReportAttachment } from './report-media'

type AttachmentBytes = {
  id: string
  bytes: ArrayBuffer
  name: string
  type: string
  lastModified: number
}

type DraftMedia = { streamId: string; attachments: (ReportAttachment | AttachmentBytes)[] }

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
        if (saved?.streamId === streamId)
          return saved.attachments.map(attachment => {
            if ('file' in attachment) return attachment
            const { id, bytes, name, type, lastModified } = attachment
            return { id, file: new File([bytes], name, { type, lastModified }) }
          })
        if (saved) await record.clear()
        return []
      })
    },
    save(streamId, attachments) {
      return withCase(async current => {
        if (current?.streamId !== streamId || !current.mutationAllowed) return false
        if (!attachments.length) {
          await record.clear()
          return true
        }
        try {
          await record.save({ streamId, attachments })
        } catch (error) {
          // WebKit can support IndexedDB while rejecting File objects in ephemeral sessions.
          if (!(error instanceof DOMException) || !['UnknownError', 'DataCloneError'].includes(error.name)) throw error
          const serialized = await Promise.all(
            attachments.map(async ({ id, file }) => ({
              id,
              bytes: await file.arrayBuffer(),
              name: file.name,
              type: file.type,
              lastModified: file.lastModified
            }))
          )
          await record.save({ streamId, attachments: serialized })
        }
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
