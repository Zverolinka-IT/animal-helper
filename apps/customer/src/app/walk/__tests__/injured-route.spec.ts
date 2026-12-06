import { expect, it } from 'vitest'
import { injuredHelpSections, injuredRouteFor, injuredScreens, nextInjuredScreen, warningItems } from '../injured-route'

const none = { collision: false, municipalPolice: false }

it('follows the matrix for a companion animal and inserts the collision screen only when selected', () => {
  expect(injuredScreens(injuredRouteFor('domestic_cat')!, none)).toEqual(['W14', 'W15', 'W18', 'W21', 'W22a'])
  expect(nextInjuredScreen('domestic_cat', 'W09', none)).toBe('W14')
  expect(nextInjuredScreen('domestic_cat', 'W14', none)).toBe('W15')
  expect(nextInjuredScreen('domestic_cat', 'W15e', { collision: true, municipalPolice: true })).toBe('W18')
  expect(injuredScreens(injuredRouteFor('domestic_cat')!, { collision: true, municipalPolice: true })).toEqual([
    'W14',
    'W20b',
    'W15e',
    'W18',
    'W21',
    'W22a'
  ])
})

it('turns the matrix self-help text into sections and keeps a heading that shares a line with its paragraph', () => {
  expect(injuredHelpSections(injuredRouteFor('domestic_cat')!.help).map(section => section.title)).toContain(
    'Kedy nechať na mieste'
  )
  const injured = injuredHelpSections([
    'AK JE ZRANENÉ Krátkodobo zviera umiestnite do krabičky.',
    'ZABEZPEČTE ODBORNÚ POMOC'
  ])
  expect(injured.map(section => section.title)).toEqual(['Ak je zranené', 'Zabezpečte odbornú pomoc'])
  expect(injured[0]?.paragraphs).toEqual(['Krátkodobo zviera umiestnite do krabičky.'])
  expect(injuredRouteFor('bird_duck')?.gameSpecies).toContain('Kačica divá')
  expect(injuredRouteFor('bird_duck')?.gameWarning[0]).toContain('poľovnú zver')
})

it('pairs each warning heading with the explanation underneath it', () => {
  expect(warningItems(injuredRouteFor('domestic_dog')!.avoid)).toEqual([
    {
      title: 'Nepribližujte sa k agresívnemu psovi, buďte opatrní',
      description: 'Nekričte, nezaháňajte ho do kúta. Nesiahajte mu nad hlavu ani do papule.'
    },
    {
      title: 'Nepokúšajte sa psa liečiť sami',
      description:
        'Nepodávajte ľudské lieky. Nevyvolávajte zvracanie ani nevyťahujte predmety z rany bez pokynu veterinára.'
    },
    {
      title: 'Zraneného psa zbytočne nedvíhajte',
      description:
        'Prudký pohyb alebo nepodopretá chrbtica môžu zhoršiť poranenie. Ležiaceho psa nepresúvajte, ak mu nehrozí ďalšie zranenie.'
    }
  ])
  expect(warningItems(injuredRouteFor('domestic_dog')!.do)).toEqual([
    { title: 'Najprv chráňte seba a okolie', description: 'Držte deti a zvieratá bokom.' }
  ])
  const goose = warningItems(injuredRouteFor('farm_goose')!.avoid)
  expect(goose.find(item => item.title === 'Nevyťahujte predmety z rany.')?.description).toContain('Mohli by ste')
  expect(warningItems(injuredRouteFor('domestic_ferret')!.avoid).at(-1)).toEqual({
    title: 'Nedvíhajte za chvost a nestláčajte'
  })
})

it('keeps the exotic turtle separate from the domestic one and gives the parrot its own injured route', () => {
  expect(injuredRouteFor('a0004')?.first).toBe('W15')
  expect(injuredRouteFor('a0004')?.askJuvenile).toBe(false)
  expect(injuredRouteFor('a0004', ['g0020'])?.first).toBe('W15a')
  expect(injuredRouteFor('a0004', ['g0020'])?.police).toBe('W15f')
  expect(injuredRouteFor('a0004', ['g0020'])?.askJuvenile).toBe(true)
  expect(injuredRouteFor('a0004', ['g0020'])?.do.join(' ')).toContain('Podoprite ju oboma rukami')
  expect(nextInjuredScreen('exotic_parrot', 'W09', none, ['g0020'])).toBe('W14')
  expect(nextInjuredScreen('exotic_parrot', 'W14', none, ['g0020'])).toBe('W15a')
  expect(injuredRouteFor('exotic_parrot')?.avoid.join(' ')).toContain('Nekŕmte a nedávajte vodu do zobáka')
  expect(injuredScreens(injuredRouteFor('exotic_parrot', ['g0020'])!, none)).toEqual([
    'W14',
    'W15a',
    'W18',
    'W21',
    'W22a'
  ])
})

it('sends hunted species to the hunting chamber and keeps volunteers when self-help is absent', () => {
  expect(nextInjuredScreen('a0036', 'W14', none)).toBe('W15c')
  expect(nextInjuredScreen('a0036', 'W15c', none)).toBe('W21')
  expect(nextInjuredScreen('a0036', 'W21', none)).toBe('W25')
  expect(injuredRouteFor('a0036')?.helped).toContain('Príslušná OPK')
})
