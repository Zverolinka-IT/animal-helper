import { createCaseSession, createMemoryCaseStore, type ApiTransport } from '@animal-helper/client'
import { bundledPublicGuidance } from '@animal-helper/guidance'
import { afterEach, expect, it } from 'vitest'
import { catalogueAnimals } from '../../animal-catalogue'
import { adviceFixture } from '../../pages/fixtures/advice'
import { municipalityFixture, volunteersFixture } from '../../pages/fixtures/contacts'
import { homeFixture } from '../../pages/fixtures/home'
import { previewDetailsView, previewThankYouView } from '../../pages/fixtures/preview-server'
import { selfHelpFixture } from '../../pages/fixtures/self-help'
import { unsuccessfulThankYouFixture } from '../../pages/fixtures/thank-you'
import { finishPreview, previewSession } from '../../preview-flow'
import { createWalkActions } from '../adapter'
import { reportSnapshot } from '../report-snapshot'
import { nextStrayScreen, strayRouteFor } from '../stray-route'

afterEach(() => finishPreview())

const place = { label: 'Dolné Orešany', lat: 48.433, lng: 17.43, source: 'fixture' as const }

function actions() {
  const transport: ApiTransport = {
    async sendCommand({ command }) {
      return {
        status: 200,
        body: {
          ok: true,
          value: { outcome: 'applied', committedVersion: command.expectedVersion + 1, publicState: 'draft' }
        }
      }
    },
    async getStatus() {
      return { status: 404, body: undefined }
    }
  }
  return createWalkActions({
    session: createCaseSession({ store: createMemoryCaseStore(), transport }),
    guidance: async () => bundledPublicGuidance(),
    checkpoint: { async load() {}, async save() {}, async clear() {} },
    reportFailure() {}
  })
}

it('offers only the domestic, farm and exotic animals from the stray list', async () => {
  const { strayAnimalTree } = await import('../../pages/fixtures/stray-animal-tree')
  expect(strayAnimalTree.children.map(node => node.label)).toEqual([
    'Domáce',
    'Hospodárske',
    'Exotické, uniknuté alebo nepôvodné zvieratá'
  ])
  const animals = catalogueAnimals(strayAnimalTree)
  expect(animals.some(animal => animal.label === 'Mačka')).toBe(true)
  expect(animals.some(animal => animal.label === 'Včely')).toBe(false)
  expect(animals.some(animal => animal.label === 'Daniel škvrnitý')).toBe(false)
  expect(animals.find(animal => animal.label === 'Kačica domáca' || animal.label === 'Kačka kačka domáca')?.label).toBe(
    'Kačica domáca'
  )
})

it('keeps a healthy stray cat on self-help and sends a hurt cat into the injured flow', async () => {
  const flow = actions()
  await flow.start(homeFixture, 'start-stray')
  await flow.location(place, 'W04')
  flow.identify({ kind: 'species', speciesId: 'domestic_cat', path: ['g0001'] }, 'W09')
  expect(previewDetailsView().questions.map(question => question.id)).toEqual(['symptoms', 'description', 'juvenile'])
  const description = previewDetailsView().questions.find(question => question.id === 'description')
  expect(description && 'placeholder' in description ? description.placeholder : undefined).toBe(
    'Stručne opíšte okolnosti nálezu a stav zvieraťa.'
  )
  expect(previewDetailsView().questions[0]?.options.map(option => option.label)).toContain(
    'Zviera je zranené alebo pôsobí choré'
  )
  expect(await flow.details({ symptoms: [], juvenile: 'no' }, 'animalDetails', 'W14')).toBe('W14')
  const advice = flow.adviceView(adviceFixture)
  expect(JSON.stringify(advice.blocks)).toContain('Čo môžete urobiť teraz?')
  expect(JSON.stringify(advice.blocks)).toContain('Zdravú mačku automaticky neodnášajte')
  expect(await flow.acknowledgeAdvice(advice)).toBe('W22a')
  expect(flow.status().situationType).toBe('stray')

  const hurt = actions()
  await hurt.start(homeFixture, 'start-stray')
  await hurt.location(place, 'W04')
  hurt.identify({ kind: 'species', speciesId: 'domestic_cat', path: ['g0001'] }, 'W09')
  expect(
    await hurt.details({ symptoms: ['Zviera je zranené alebo pôsobí choré'], juvenile: 'no' }, 'animalDetails', 'W14')
  ).toBe('W14')
  expect(hurt.status().situationType).toBe('injured')
  expect(await hurt.acknowledgeAdvice(adviceFixture)).toBe('W15')
})

it('uses the kitten instructions when the cat is a juvenile and the municipality for a stray dog', async () => {
  const kitten = strayRouteFor('domestic_cat', ['g0001'])
  expect(kitten).toBeDefined()
  expect(nextStrayScreen('domestic_cat', ['g0001'], 'W09', { juvenile: true, municipalPolice: false })).toBe('W14')
  expect(nextStrayScreen('domestic_cat', ['g0001'], 'W14', { juvenile: true, municipalPolice: false })).toBe('W15')
  expect(nextStrayScreen('domestic_dog', ['g0001'], 'W14', { juvenile: false, municipalPolice: false })).toBe('W15')
  expect(nextStrayScreen('domestic_dog', ['g0001'], 'W15', { juvenile: false, municipalPolice: false })).toBe('W21')
  expect(nextStrayScreen('domestic_dog', ['g0001'], 'W21', { juvenile: false, municipalPolice: false })).toBe('W22a')
  expect(nextStrayScreen('exotic_exotic_snake', ['g0020'], 'W21', { juvenile: false, municipalPolice: false })).toBe(
    'W25'
  )
  expect(strayRouteFor('domestic_dog')?.avoid.join('\n')).toContain('žiadne ľudské lieky')
  expect(strayRouteFor('domestic_dog')?.avoid.join('\n')).not.toContain('žádné')
  expect(strayRouteFor('domestic_dog')?.do.join('\n')).not.toContain('Ak psovi hrozí nebezpečenstvo')
  const flow = actions()
  await flow.start(homeFixture, 'start-stray')
  await flow.location(place, 'W04')
  flow.identify({ kind: 'species', speciesId: 'domestic_cat', path: ['g0001'] }, 'W09')
  expect(await flow.details({ symptoms: [], juvenile: 'yes' }, 'animalDetails', 'W14')).toBe('W14')
  expect(JSON.stringify(flow.adviceView(adviceFixture).blocks)).toContain('mačiatko')
  expect(flow.status().situationType).toBe('stray')
})

it('keeps the stray description, both municipality phones and the way back to the first contact', async () => {
  const flow = actions()
  await flow.start(homeFixture, 'start-stray')
  await flow.location(place, 'W04')
  flow.identify({ kind: 'species', speciesId: 'domestic_dog', path: ['g0001'] }, 'W09')
  expect(await flow.details({ symptoms: [], description: 'Ležal pri plote.' }, 'animalDetails', 'W14')).toBe('W14')
  expect(reportSnapshot(previewSession.value!).condition.note).toBe('Ležal pri plote.')
  expect(await flow.acknowledgeAdvice(adviceFixture)).toBe('W15')
  const contacts = flow.contactView(municipalityFixture)
  expect(
    contacts.blocks.flatMap(block =>
      block.kind === 'contact' && block.phones ? block.phones.map(phone => phone.label) : []
    )
  ).toEqual(['033 558 21 01', '0910 571 826'])
  expect(flow.selfHelpView({ ...selfHelpFixture, screen: 'W22a' }).returnToFirstContact).toEqual({
    label: 'Späť na prvý kontakt pomoci',
    target: 'W15'
  })
})

it('opens the failure reasons when a stray animal has no self-help', async () => {
  const flow = actions()
  await flow.start(homeFixture, 'start-stray')
  await flow.location(place, 'W04')
  flow.identify({ kind: 'species', speciesId: 'exotic_exotic_snake', path: ['g0020'] }, 'W09')
  expect(await flow.details({ symptoms: [] }, 'animalDetails', 'W14')).toBe('W14')
  const volunteers = flow.contactView(volunteersFixture)
  expect(volunteers.footerActions.map(action => action.label)).toEqual(['Podarilo sa pomôcť', 'Nepodarilo sa pomôcť'])
  expect(await flow.instruction(volunteers, volunteers.footerActions[1]!)).toBe('W25')
  expect(previewThankYouView(unsuccessfulThankYouFixture).backTarget).toBe('W21')
})

it('keeps a collared stray cat on self-help and returns from there to the warning', async () => {
  const flow = actions()
  await flow.start(homeFixture, 'start-stray')
  await flow.location(place, 'W04')
  flow.identify({ kind: 'species', speciesId: 'domestic_cat', path: ['g0001'] }, 'W09')
  expect(
    await flow.details(
      { symptoms: ['Zviera má obojok, známku, krúžok alebo iné označenie'], juvenile: 'no' },
      'animalDetails',
      'W14'
    )
  ).toBe('W14')
  expect(flow.status().situationType).toBe('stray')
  expect(await flow.acknowledgeAdvice(adviceFixture)).toBe('W22a')
  expect(flow.selfHelpView({ ...selfHelpFixture, screen: 'W22a' }).backTarget).toBe('W14')
})

it('uses the exotic injured instructions after a hurt stray animal', async () => {
  const parrot = actions()
  await parrot.start(homeFixture, 'start-stray')
  await parrot.location(place, 'W04')
  parrot.identify({ kind: 'species', speciesId: 'exotic_parrot', path: ['g0020'] }, 'W09')
  expect(await parrot.details({ symptoms: ['Zviera je zranené alebo pôsobí choré'] }, 'animalDetails', 'W14')).toBe(
    'W14'
  )
  expect(parrot.status().situationType).toBe('injured')
  expect(JSON.stringify(parrot.adviceView(adviceFixture).blocks)).toContain('Nekŕmte a nedávajte vodu do zobáka')
  expect(await parrot.acknowledgeAdvice(adviceFixture)).toBe('W15a')

  const turtle = actions()
  await turtle.start(homeFixture, 'start-stray')
  await turtle.location(place, 'W04')
  turtle.identify({ kind: 'species', speciesId: 'a0004', path: ['g0020'] }, 'W09')
  expect(await turtle.details({ symptoms: ['Zviera je zranené alebo pôsobí choré'] }, 'animalDetails', 'W14')).toBe(
    'W14'
  )
  expect(JSON.stringify(turtle.adviceView(adviceFixture).blocks)).toContain('Pri nevyhnutnom presune')
  expect(await turtle.acknowledgeAdvice(adviceFixture)).toBe('W15a')
})
