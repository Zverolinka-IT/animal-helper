import { capabilityAuthorization, decodeCapability, type CaseSession } from '@animal-helper/client'
import { ANIMAL_PHOTO_MAX_BYTES, ANIMAL_PHOTO_MAX_EDGE } from '@animal-helper/contracts'

import { apiBaseUrl, apiCredentials } from './api'

export type ReportAttachment = { id: string; file: File }

async function reportAuthorization(session: CaseSession) {
  const token = await session.exportCapabilityToken()
  const capability = token && decodeCapability(token)
  if (!capability || !capability.ok) throw new Error('Missing report capability')
  return capabilityAuthorization(capability.value)
}

export async function uploadReportFiles(session: CaseSession, attachments: readonly ReportAttachment[]) {
  if (attachments.length === 0) return []
  const authorization = await reportAuthorization(session)

  async function request(path: string, body: object) {
    const response = await fetch(`${apiBaseUrl()}/media/${path}`, {
      method: 'POST',
      headers: { authorization, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      credentials: apiCredentials,
      signal: AbortSignal.timeout(30_000)
    })
    if (!response.ok) throw new Error('Media request failed')
    return (await response.json()).value as { confirmed?: boolean; uploadUrl?: string }
  }

  const ids = []
  for (const { id, file } of attachments) {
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
      if (!(await request('confirm', { id })).confirmed) throw new Error('Attachment not confirmed')
    }
    ids.push(id)
  }
  return ids
}

export async function suggestAnimalFromPhoto(
  session: CaseSession,
  file: File,
  kindKeys: string[],
  signal: AbortSignal
): Promise<string | undefined> {
  try {
    const authorization = await reportAuthorization(session)
    if (signal.aborted) return
    const jpeg = await photoJpeg(file, signal)
    if (!jpeg || signal.aborted) return
    const response = await fetch(`${apiBaseUrl()}/media/suggest-animal`, {
      method: 'POST',
      headers: { authorization, 'content-type': 'application/json' },
      body: JSON.stringify({ jpeg, kindKeys }),
      credentials: apiCredentials,
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(7_500)])
    })
    if (!response.ok) return
    const result = (await response.json()) as { ok?: boolean; value?: { kindKey?: unknown } }
    if (result?.ok && typeof result.value?.kindKey === 'string') return result.value.kindKey
  } catch {
    // Classification is optional when the image or service is unavailable.
  }
}

async function photoJpeg(file: File, signal: AbortSignal) {
  const bitmap = await createImageBitmap(file)
  try {
    if (signal.aborted) return
    const scale = Math.min(1, ANIMAL_PHOTO_MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.floor(bitmap.width * scale))
    canvas.height = Math.max(1, Math.floor(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const prefix = 'data:image/jpeg;base64,'
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
    if (dataUrl.startsWith(prefix) && dataUrl.length - prefix.length <= 4 * Math.ceil(ANIMAL_PHOTO_MAX_BYTES / 3))
      return dataUrl.slice(prefix.length)
  } finally {
    bitmap.close()
  }
}
