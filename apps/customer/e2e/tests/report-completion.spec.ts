import type { FormSnapshotV1 } from '@animal-helper/contracts'
import { bundledPublicGuidance } from '@animal-helper/guidance'
import { expect, test, type Page } from '@playwright/test'

async function capture(page: Page) {
  const forms: FormSnapshotV1[] = []
  const cases = new Set<string>()
  await page.route('**/guidance', route => route.fulfill({ json: bundledPublicGuidance() }))
  await page.route('**/commands', async route => {
    const command = route.request().postDataJSON() as {
      streamId: string
      kind?: string
      privatePayload?: FormSnapshotV1
    }
    cases.add(command.streamId)
    if (command.kind === 'form_snapshot') forms.push(command.privatePayload!)
    await route.continue()
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  return { forms, cases }
}
async function locate(page: Page) {
  await page.getByRole('button', { name: 'Ukážková mapa — vybrať Dolné Orešany' }).click()
  await page.getByRole('button', { name: 'Potvrdiť polohu' }).click()
}
async function identify(page: Page) {
  await page.getByRole('button', { name: 'Nemám fotografiu' }).click()
  await page.getByRole('combobox').fill('mac')
  await page.getByRole('option', { name: 'Mačka', exact: true }).click()
  await page.getByRole('button', { name: 'Potvrdiť voľbu' }).click()
}
async function fillContact(page: Page) {
  const email = page.locator('input[type=email]')
  if ((await email.inputValue()) === '') await email.fill('synthetic@example.invalid')
  const phone = page.locator('input[name=phone]')
  if ((await phone.inputValue()) === '') await phone.fill('+421900000000')
  const privacy = page.locator('input[name=privacy-notice]')
  if (!(await privacy.isChecked())) await privacy.check()
}
async function submit(page: Page) {
  await fillContact(page)
  await page.getByRole('button', { name: 'Odoslať a ukončiť', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
}

test('acute cruelty resumes police results and final contact choices across reload before submission', async ({
  page
}) => {
  const { forms, cases } = await capture(page)
  await page.goto('/?fixture=clean')
  await page.getByRole('button', { name: 'Týranie/zanedbávanie zvieraťa', exact: true }).click()
  await page.getByRole('button', { name: 'Volať na políciu - 158' }).click()
  await page.getByRole('button', { name: 'Nepodarilo sa nahlásiť', exact: true }).click()
  await page.getByLabel('Polícia odmietla prípad riešiť').check()
  await page.getByLabel('Iné', { exact: true }).check()
  await page.getByRole('textbox').fill('Synthetic police outcome')
  await page.reload()
  await expect(page.getByRole('textbox')).toHaveValue('Synthetic police outcome')
  await page.getByRole('button', { name: 'Zdokumentovať prípad' }).click()
  await locate(page)
  await identify(page)
  await page.getByRole('checkbox', { name: 'Zapaľované zviera', exact: true }).check()
  const description = 'Podrobný opis situácie. '.repeat(225).trim()
  await page.getByRole('textbox', { name: 'Vlastný opis situácie' }).fill(description)
  await page.getByRole('button', { name: 'Potvrdiť', exact: true }).click()
  await expect(page).toHaveURL(/\/w39$/)
  await page.locator('input[type=email]').fill('synthetic@example.invalid')
  await page.locator('input[name=share-contact]').check()
  const openedPolicy = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'Zásady ochrany osobných údajov', exact: true }).click()
  const policy = await openedPolicy
  await expect(policy).toHaveURL(/\/privacy$/)
  await expect(policy.getByRole('heading', { level: 1, name: 'Zásady ochrany osobných údajov' })).toBeVisible()
  await policy.close()
  await expect(page.locator('input[name=privacy-notice]')).not.toBeChecked()
  await expect(page.locator('input[type=email]')).toHaveValue('synthetic@example.invalid')
  await expect(page.locator('input[name=share-contact]')).toBeChecked()
  await page.reload()
  await expect(page.locator('input[type=email]')).toHaveValue('synthetic@example.invalid')
  await expect(page.locator('input[name=share-contact]')).toBeChecked()
  await submit(page)
  expect(cases.size).toBe(1)
  expect(forms.at(-1)).toMatchObject({
    situationType: 'cruelty',
    cruelty: {
      acute: true,
      signs: ['burned'],
      description,
      police: { outcome: 'not-reported', reasons: ['refused', 'other'], description: 'Synthetic police outcome' }
    }
  })
})

test('retries a camera upload with the same attachment after a reload', async ({ page }) => {
  const { forms } = await capture(page)
  const blobUrl = 'http://localhost:5183/mock-private-blob'
  // WebKit exposes the upload headers to interception, without the File body.
  await page.addInitScript(url => {
    const fetch = window.fetch
    window.fetch = async (input, init) => {
      if (input !== url || !(init?.body instanceof Blob)) return fetch(input, init)
      const signature = new Uint8Array(await init.body.slice(0, 4).arrayBuffer())
      const headers = new Headers(init.headers)
      headers.set('x-test-file-signature', signature.join(','))
      return fetch(input, { ...init, headers })
    }
  }, blobUrl)
  const issuedIds: string[] = []
  let uploaded = false
  let confirmed = false
  await page.route('**/media/issue', route => {
    const body = route.request().postDataJSON() as { id: string; contentType: string; byteSize: number }
    expect(route.request().headers().authorization).toBeTruthy()
    expect(body.contentType).toBe('image/png')
    expect(body.byteSize).toBeGreaterThan(0)
    issuedIds.push(body.id)
    if (issuedIds.length === 1) return route.fulfill({ status: 503 })
    return route.fulfill({ json: { ok: true, value: { uploadUrl: blobUrl } } })
  })
  await page.route(blobUrl, route => {
    expect(route.request().method()).toBe('PUT')
    expect(route.request().headers()['x-test-file-signature']).toBe('137,80,78,71')
    uploaded = true
    return route.fulfill({ status: 200 })
  })
  await page.route('**/media/confirm', route => {
    expect(uploaded).toBe(true)
    expect(route.request().postDataJSON()).toEqual({ id: issuedIds[0] })
    confirmed = true
    return route.fulfill({ json: { ok: true, value: { confirmed: true } } })
  })
  await page.goto('/?fixture=clean')
  await page.getByRole('button', { name: 'Iné', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Na/pri ceste alebo koľajniciach' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Uviazlo alebo ho ohrozuje/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Iná situácia' }).click()
  await locate(page)
  await page.locator('input[type=file][capture]').setInputFiles('src/assets/demo/macka.png')
  await page.getByRole('button', { name: 'Potvrdiť', exact: true }).click()
  await page.getByRole('button', { name: 'Prejsť na manuálny výber', exact: true }).click()
  await page.getByRole('combobox').fill('mac')
  await page.getByRole('option', { name: 'Mačka', exact: true }).click()
  await page.getByRole('button', { name: 'Potvrdiť voľbu' }).click()
  await page.getByRole('textbox').fill('Synthetic circumstances')
  await page.getByRole('button', { name: 'Nahlásiť', exact: true }).click()
  expect(uploaded).toBe(false)
  await fillContact(page)
  await page.getByRole('button', { name: 'Odoslať a ukončiť', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Súbory sa nepodarilo nahrať')
  await page.reload()
  await submit(page)
  expect(confirmed).toBe(true)
  expect(issuedIds).toHaveLength(2)
  expect(issuedIds[1]).toBe(issuedIds[0])
  expect(forms.at(-1)).toMatchObject({
    situationType: 'other',
    mediaRecordIds: [issuedIds[0]],
    other: { branch: 'other', description: 'Synthetic circumstances' }
  })
})

test('closing an early draft collects a location and an exclusive outcome instead of deleting it', async ({ page }) => {
  const { forms, cases } = await capture(page)
  await page.goto('/?fixture=clean')
  await page.getByRole('button', { name: 'Iné', exact: true }).click()
  await expect(page).toHaveURL(/\/w32$/)
  await page.goto('/')
  await page.getByRole('button', { name: 'Uzavrieť prípad', exact: true }).click()
  await expect(page).toHaveURL(/\/w03$/)
  await locate(page)
  await expect(page).toHaveURL(/\/w26$/)
  await page.getByRole('radio', { name: 'Prípad sa nepodarilo vyriešiť', exact: true }).check()
  await page.getByRole('radio', { name: 'Iné', exact: true }).check()
  await expect(page.getByRole('radio', { name: 'Prípad sa nepodarilo vyriešiť', exact: true })).not.toBeChecked()
  await page.getByRole('textbox', { name: 'Opíšte, čo sa stalo' }).fill('Synthetic closure result')
  await submit(page)
  expect(cases.size).toBe(1)
  expect(forms.at(-1)).toMatchObject({
    situationType: 'other',
    closure: { status: 'other', description: 'Synthetic closure result' }
  })
})
