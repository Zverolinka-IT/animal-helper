import { capabilityAuthorization, decodeCapability, type CaseSession } from '@animal-helper/client'

import { apiBaseUrl } from './api'

const fileIds = new WeakMap<File, string>()

export async function uploadReportFiles(session: CaseSession, files: readonly File[]) {
  if (files.length === 0) return []
  const token = await session.exportCapabilityToken()
  const capability = token && decodeCapability(token)
  if (!capability || !capability.ok) throw new Error('Missing report capability')

  const authorization = capabilityAuthorization(capability.value)

  async function request(path: string, body: object) {
    const response = await fetch(`${apiBaseUrl()}/media/${path}`, {
      method: 'POST',
      headers: { authorization, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      credentials: 'omit',
      signal: AbortSignal.timeout(30_000)
    })
    if (!response.ok) throw new Error('Media request failed')
    return (await response.json()).value as { confirmed?: boolean; uploadUrl?: string }
  }

  const ids = []
  for (const file of files) {
    const id = fileIds.get(file) ?? crypto.randomUUID()
    fileIds.set(file, id)
    const slot = await request('issue', { id, contentType: file.type, byteSize: file.size })
    if (!slot.confirmed) {
      if (!slot.uploadUrl) throw new Error('Missing upload URL')
      // Confirm even if the response was lost or the previous attempt already wrote the object.
      await fetch(slot.uploadUrl, {
        method: 'PUT',
        headers: { 'x-content-type': file.type, 'x-vercel-blob-access': 'private' },
        body: file,
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(90_000)
      }).catch(() => undefined)
      await request('confirm', { id })
    }
    ids.push(id)
  }
  return ids
}
