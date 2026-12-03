import { createCaseSession, createMemoryCaseStore, type ApiTransport } from '@animal-helper/client'
import { bundledPublicGuidance } from '@animal-helper/guidance'
import { afterEach, expect, it } from 'vitest'
import { catalogueAnimals } from '../../animal-catalogue'
import { adviceFixture } from '../../pages/fixtures/advice'
import { homeFixture } from '../../pages/fixtures/home'
import { previewDetailsView } from '../../pages/fixtures/preview-server'
import { finishPreview } from '../../preview-flow'
import { createWalkActions } from '../adapter'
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
  expect(animals.some(animal => animal.label === 'Včely')).toBe(true)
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
  expect(previewDetailsView().questions.map(question => question.id)).toEqual(['symptoms', 'juvenile'])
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
  const flow = actions()
  await flow.start(homeFixture, 'start-stray')
  await flow.location(place, 'W04')
  flow.identify({ kind: 'species', speciesId: 'domestic_cat', path: ['g0001'] }, 'W09')
  expect(await flow.details({ symptoms: [], juvenile: 'yes' }, 'animalDetails', 'W14')).toBe('W14')
  expect(JSON.stringify(flow.adviceView(adviceFixture).blocks)).toContain('mačiatko')
  expect(flow.status().situationType).toBe('stray')
})
