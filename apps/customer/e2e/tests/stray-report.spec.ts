import { interactionHistorySchema, type FormSnapshotV1, type InteractionHistory } from '@animal-helper/contracts'
import { expect, test, type Page } from '@playwright/test'

async function startStray(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?fixture=clean')
  await page.getByRole('button', { name: 'Zviera je zatúlané', exact: true }).click()
  await page.getByRole('button', { name: 'Ukážková mapa — vybrať Dolné Orešany' }).click()
  await page.getByRole('button', { name: 'Potvrdiť polohu' }).click()
  await page.getByRole('button', { name: 'Nemám fotografiu' }).click()
}

async function chooseAnimal(page: Page, group: string, animal: string) {
  await page.getByRole('button', { name: group, exact: true }).click()
  await page.getByRole('button', { name: animal, exact: true }).click()
  await page.getByRole('button', { name: 'Potvrdiť voľbu' }).click()
}

test('attaches the ordered help interactions after a draft reload', async ({ page }) => {
  const staging = process.env.VITE_ANIMAL_HELPER_STAGING === '1'
  // eslint-disable-next-line playwright/no-skipped-test -- The browser build must enable interaction capture.
  test.skip(
    !staging && process.env.VITE_CASE_INTERACTION_HISTORY_ENABLED !== '1',
    'Requires interaction history to be enabled'
  )
  const histories: InteractionHistory[] = []
  await page.route('**/commands', async route => {
    const command = route.request().postDataJSON() as { kind?: string; privatePayload?: unknown }
    if (command.kind === 'interaction_history') histories.push(interactionHistorySchema.parse(command.privatePayload))
    await route.continue()
  })
  await startStray(page)
  await chooseAnimal(page, 'Domáce', 'Pes')
  await page.getByRole('button', { name: 'Zobraziť možnosti pomoci' }).click()
  await page.getByRole('button', { name: 'Rozumiem', exact: true }).click()
  const phone = page.getByRole(staging ? 'button' : 'link', { name: '033 558 21 01', exact: true })
  await expect(phone).toHaveAttribute(staging ? 'type' : 'href', staging ? 'button' : 'tel:0335582101')
  await phone.evaluate(element => {
    element.addEventListener('click', event => event.preventDefault())
  })
  await phone.click()
  await phone.click()
  await page.getByRole('button', { name: 'Iné možnosti pomoci', exact: true }).click()
  await page.getByRole('button', { name: 'Späť', exact: true }).click()
  await expect(page).toHaveURL(/\/w15$/)
  await page.getByRole('button', { name: 'Podarilo sa pomôcť', exact: true }).click()
  await expect(page).toHaveURL(/\/w39a$/)
  await page.reload()
  await page.getByRole('radio', { name: 'Obec / mesto alebo osoba schválená na odchyt' }).check()
  await page.locator('input[type=email]').fill('synthetic@example.invalid')
  await page.locator('input[name=phone]').fill('+421900000000')
  await page.locator('input[name=privacy-notice]').check()
  await page.getByRole('button', { name: 'Odoslať a ukončiť', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)

  expect(histories).toHaveLength(1)
  const entries = histories[0]!.entries
  expect(JSON.stringify(entries)).not.toContain('synthetic@example.invalid')
  expect(JSON.stringify(entries)).not.toContain('+421900000000')
  const firstOffer = entries.findIndex(entry => entry.kind === 'help_options' && entry.screen.id === 'W15')
  expect(firstOffer).toBeGreaterThan(-1)
  expect(entries[firstOffer]).toMatchObject({ options: [{ phones: ['033 558 21 01', '0910 571 826'] }] })
  expect(entries.slice(firstOffer + 1).filter(entry => entry.kind === 'contact_tap')).toMatchObject([
    { screen: { id: 'W15' }, phone: '033 558 21 01' },
    { screen: { id: 'W15' }, phone: '033 558 21 01' }
  ])
  expect(entries).toContainEqual(
    expect.objectContaining({ kind: 'screen', screen: expect.objectContaining({ id: 'W15' }), from: 'W21', back: true })
  )
  expect(entries).toContainEqual(expect.objectContaining({ kind: 'action', label: 'Podarilo sa pomôcť' }))
  expect(entries).toContainEqual(
    expect.objectContaining({ kind: 'answer', label: 'Obec / mesto alebo osoba schválená na odchyt', selected: true })
  )
  expect(entries.at(-1)).toMatchObject({ kind: 'submit', screen: { id: 'W39a' } })
})

test('a stray dog keeps the description, both phone links and the return to the first contact', async ({ page }) => {
  const snapshots: FormSnapshotV1[] = []
  await page.route('**/commands', async route => {
    const command = route.request().postDataJSON() as {
      kind?: string
      privatePayload?: FormSnapshotV1
    }
    if (command.kind === 'form_snapshot' && command.privatePayload) snapshots.push(command.privatePayload)
    await route.continue()
  })
  await startStray(page)
  await page.getByRole('combobox').fill('včel')
  await expect(page.getByRole('option', { name: 'Včely', exact: true })).toHaveCount(0)
  await page.getByRole('combobox').fill('')
  await chooseAnimal(page, 'Domáce', 'Pes')
  const description = page.getByRole('textbox', { name: 'Stručne opíšte okolnosti nálezu a stav zvieraťa.' })
  const note = 'Ležal pri plote. '.repeat(170).trim()
  await description.fill(note)
  await page.getByRole('button', { name: 'Zobraziť možnosti pomoci' }).click()
  await expect(page.getByText('žiadne ľudské lieky')).toBeVisible()
  await expect(page.getByText('žádné')).toHaveCount(0)
  await expect(page.getByText('Ak psovi hrozí nebezpečenstvo')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Čo môžete urobiť teraz?' })).toBeVisible()
  await page.getByRole('button', { name: 'Rozumiem', exact: true }).click()
  await expect(page).toHaveURL(/\/w15$/)
  const landline = page.getByRole('link', { name: '033 558 21 01' })
  const mobile = page.getByRole('link', { name: '0910 571 826' })
  await expect(landline).toHaveAttribute('href', 'tel:0335582101')
  await expect(mobile).toHaveAttribute('href', 'tel:0910571826')
  expect((await landline.boundingBox())!.y).toBeLessThan((await mobile.boundingBox())!.y)
  await page.getByRole('button', { name: 'Iné možnosti pomoci', exact: true }).click()
  await page.getByRole('button', { name: 'Iné možnosti pomoci', exact: true }).click()
  await expect(page).toHaveURL(/\/w22a$/)
  await page.getByRole('button', { name: 'Späť na prvý kontakt pomoci' }).click()
  await expect(page).toHaveURL(/\/w15$/)
  const screenTitle = 'Kontaktujte mesto alebo obec'
  await expect(page.getByRole('heading', { name: screenTitle, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Podarilo sa pomôcť', exact: true }).click()
  await expect(page).toHaveURL(/\/w39a$/)
  await page.reload()
  await page.getByRole('radio', { name: 'Obec / mesto alebo osoba schválená na odchyt' }).check()
  await page.locator('input[type=email]').fill('synthetic@example.invalid')
  await page.locator('input[name=phone]').fill('+421900000000')
  await page.locator('input[name=privacy-notice]').check()
  await page.getByRole('button', { name: 'Odoslať a ukončiť', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Hlásenie sa neuložilo')).toHaveCount(0)
  expect(snapshots.at(-1)).toMatchObject({
    condition: { note },
    outcome: {
      status: 'resolved',
      confirmation: { screenId: 'W15', screenTitle, occurredAt: expect.any(String) }
    }
  })
})

test('a stray exotic snake without self-help records that help failed', async ({ page }) => {
  await startStray(page)
  await chooseAnimal(page, 'Exotické, uniknuté alebo nepôvodné zvieratá', 'Exotický had')
  await page.getByRole('button', { name: 'Zobraziť možnosti pomoci' }).click()
  await page.getByRole('button', { name: 'Rozumiem', exact: true }).click()
  await page.getByRole('button', { name: 'Iné možnosti pomoci', exact: true }).click()
  await expect(page).toHaveURL(/\/w21$/)
  await page.getByRole('button', { name: 'Nepodarilo sa pomôcť', exact: true }).click()
  await expect(page).toHaveURL(/\/w25$/)
  await expect(page.getByText('Obec/mesto alebo zmluvný odchyt nezdvihli')).toBeVisible()
  await page.getByRole('button', { name: 'Späť', exact: true }).click()
  await expect(page).toHaveURL(/\/w21$/)
  await expect(page.getByText('Ukážka dôležitého upozornenia')).toHaveCount(0)
})

test('a collared stray cat stays on self-help and back returns to the warning', async ({ page }) => {
  await startStray(page)
  await chooseAnimal(page, 'Domáce', 'Mačka')
  await page
    .getByRole('checkbox', { name: 'Zviera má obojok, známku, krúžok alebo iné označenie', exact: true })
    .check()
  await page.getByRole('button', { name: 'Zobraziť možnosti pomoci' }).click()
  await expect(page.getByText('Zdravú mačku automaticky neodnášajte')).toBeVisible()
  await page.getByRole('button', { name: 'Rozumiem', exact: true }).click()
  await expect(page).toHaveURL(/\/w22a$/)
  await page.getByRole('button', { name: 'Späť', exact: true }).click()
  await expect(page).toHaveURL(/\/w14$/)
  await expect(page.getByRole('heading', { name: 'Dolné Orešany' })).toHaveCount(0)
})

test('a hurt exotic parrot and turtle follow their own injured contacts', async ({ page }) => {
  await startStray(page)
  await chooseAnimal(page, 'Exotické, uniknuté alebo nepôvodné zvieratá', 'Papagáj')
  await page.getByRole('checkbox', { name: 'Zviera je zranené alebo pôsobí choré', exact: true }).check()
  await page.getByRole('button', { name: 'Zobraziť možnosti pomoci' }).click()
  await expect(page.getByText('Nekŕmte a nedávajte vodu do zobáka')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rozumiem', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Rozumiem', exact: true }).click()
  await expect(page).toHaveURL(/\/w15a$/)

  await page.goto('/?fixture=clean')
  await page.getByRole('button', { name: 'Zviera je zatúlané', exact: true }).click()
  await page.getByRole('button', { name: 'Ukážková mapa — vybrať Dolné Orešany' }).click()
  await page.getByRole('button', { name: 'Potvrdiť polohu' }).click()
  await page.getByRole('button', { name: 'Nemám fotografiu' }).click()
  await chooseAnimal(page, 'Exotické, uniknuté alebo nepôvodné zvieratá', 'Korytnačka písmenková')
  await page.getByRole('checkbox', { name: 'Zviera je zranené alebo pôsobí choré', exact: true }).check()
  await page.getByRole('button', { name: 'Zobraziť možnosti pomoci' }).click()
  await expect(page.getByText('Pri nevyhnutnom presune')).toBeVisible()
  await page.getByRole('button', { name: 'Rozumiem', exact: true }).click()
  await expect(page).toHaveURL(/\/w15a$/)
})
