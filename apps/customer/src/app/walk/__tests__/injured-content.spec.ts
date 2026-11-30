import { createCaseSession, createMemoryCaseStore, type ApiTransport } from '@animal-helper/client'
import { bundledPublicGuidance } from '@animal-helper/guidance'
import { afterEach, expect, it } from 'vitest'
import { adviceFixture } from '../../pages/fixtures/advice'
import { volunteersFixture } from '../../pages/fixtures/contacts'
import { homeFixture } from '../../pages/fixtures/home'
import { previewDetailsView, previewThankYouView } from '../../pages/fixtures/preview-server'
import { unsuccessfulThankYouFixture } from '../../pages/fixtures/thank-you'
import { beginPreview, finishPreview, previewSession } from '../../preview-flow'
import { createWalkActions } from '../adapter'
import { injuredRouteFor, nextInjuredScreen } from '../injured-route'

afterEach(() => {
  finishPreview()
})

function identify(speciesId: string) {
  beginPreview('injured')
  previewSession.value!.animalIdentification = { kind: 'species', speciesId, path: [] }
  previewSession.value!.location = { label: 'Dolné Orešany', lat: 48.433, lng: 17.43, source: 'fixture' }
  previewSession.value!.adviceReady = true
}

it('uses the species checklist instead of the generic symptom list', () => {
  identify('domestic_cat')
  const symptoms = previewDetailsView().questions.find(question => question.id === 'symptoms')
  expect(symptoms?.options.map(option => option.label)).toEqual([
    'Došlo k zrážke s autom',
    'Podozrenie na týranie alebo úmyselné zranenie',
    'Krváca alebo má viditeľnú ranu',
    'Kríva alebo sa nevie postaviť',
    'Ťažko dýcha',
    'Napadlo ho iné zviera',
    'Spadlo z výšky',
    'Zjedlo podozrivú látku alebo návnadu',
    'Neviem',
    'Iné'
  ])
  expect(symptoms?.options.find(option => option.id === 'collision')?.label).toBe('Došlo k zrážke s autom')
  expect(symptoms?.options.find(option => option.label === 'Zrazené')).toBeUndefined()
})

it('uses the species failure reasons on the unsuccessful report', () => {
  identify('domestic_cat')
  const reasons = previewThankYouView(unsuccessfulThankYouFixture).reasons?.options.map(option => option.label)
  expect(reasons).toContain('Obec/mesto alebo zmluvný odchyt nezdvihli')
  expect(reasons).toContain('Veterinár/klinika boli nedostupní alebo zatvorení')
  expect(reasons).not.toContain('Na obecnom/mestskom úrade mi nezdvihli')
})

it('shows both warning boxes from the matrix, including the corrected snake text', () => {
  const otter = injuredRouteFor('aquatic_otter')
  expect(otter?.avoid.length).toBeGreaterThan(0)
  expect(otter?.do.join(' ')).toContain('Odveďte ľudí a psy')
  for (const key of ['a0031', 'a0032', 'a0034']) {
    expect(injuredRouteFor(key)?.do.join('\n')).not.toContain('alebo len takto')
  }
})

it('keeps the farm rabbit and the reptile turtle on a completable injured route', () => {
  const none = { collision: false, municipalPolice: false }
  expect(nextInjuredScreen('farm_rabbit', 'W09', none)).toBe('W14')
  expect(nextInjuredScreen('farm_rabbit', 'W14', none)).toBe('W15a')
  expect(nextInjuredScreen('farm_rabbit', 'W14', { ...none, collision: true })).toBe('W20b')
  expect(injuredRouteFor('farm_rabbit')?.do.join(' ')).toContain('zdvihnúť pomocou uteráka')
  expect(nextInjuredScreen('reptile_turtle', 'W09', none)).toBe('W14')
  expect(nextInjuredScreen('reptile_turtle', 'W14', none)).toBe('W15b')
  expect(nextInjuredScreen('reptile_turtle', 'W15b', none)).toBe('W20a')
  expect(injuredRouteFor('reptile_turtle')?.selfHelp).toBe('W22a')
  identify('reptile_turtle')
  const questions = previewDetailsView().questions
  expect(questions.map(question => question.id)).not.toContain('juvenile')
  expect(questions.find(question => question.id === 'symptoms')?.options.map(option => option.label)).not.toContain(
    'Došlo k zrážke s autom'
  )
  expect(questions.find(question => question.id === 'symptoms')?.options.map(option => option.label)).not.toContain(
    'Zrazené'
  )
})

it('links volunteers to the list or the empty result instead of an unavailable contact', async () => {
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
  const actions = createWalkActions({
    session: createCaseSession({ store: createMemoryCaseStore(), transport }),
    guidance: async () => bundledPublicGuidance(),
    checkpoint: { async load() {}, async save() {}, async clear() {} },
    reportFailure() {}
  })
  await actions.start(homeFixture, 'start-injured')
  await actions.location({ label: 'Dolné Orešany', lat: 48.433, lng: 17.43, source: 'fixture' }, 'W04')
  actions.identify({ kind: 'species', speciesId: 'farm_goat', path: ['farm'] }, 'W09')
  const advice = actions.adviceView(adviceFixture)
  expect(JSON.stringify(advice.blocks)).toContain('Sami však zviera nepretáčajte')
  expect(JSON.stringify(advice.blocks)).not.toContain('pokúste sa ju opatrne pretočiť')
  expect(await actions.acknowledgeAdvice(advice)).toBe('W15a')
  const volunteers = actions.contactView(volunteersFixture)
  expect(JSON.stringify(volunteers.blocks)).toContain('našich dobrovoľníkov')
  expect(JSON.stringify(volunteers.blocks)).toContain('W43b')
  expect(JSON.stringify(volunteers.blocks)).not.toContain('Overený kontakt zatiaľ nie je dostupný')
  expect(volunteers.copy.description).toBe('Spojte sa s dobrovoľníkmi, ktorí pôsobia vo vašom regióne.')
})
