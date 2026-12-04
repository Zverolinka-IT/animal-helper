import { animalDetailsFixture, type AnimalDetailsView } from './animal-details'
import type { HelpText } from './self-help'

// Working server presentation contract. Mobile calling uses the OS; submission remains local.
export type CrueltyView = {
  screen: 'W27'
  locale: string
  layout: { showMenu: boolean }
  backTarget: 'W01'
  allowedActions: ('back' | 'call' | 'continue')[]
  copy: { back: string; title: string; preview: string }
  whenToCall: { title: string; lead: HelpText; example: string }
  safety: { title: string; paragraphs: string[] }
  instructions: { title: string; items: { id: string; text: string }[] }
  actions: {
    call: { label: string; href: string; target: 'W28' }
    continue: { label: string; target: 'W03' }
  }
}
export const crueltyFixture: CrueltyView = {
  screen: 'W27',
  locale: 'sk',
  layout: { showMenu: false },
  backTarget: 'W01',
  allowedActions: ['back', 'call', 'continue'],
  copy: {
    back: 'Späť',
    title: 'Je zviera práve teraz týrané alebo je následkom týrania v bezprostrednom ohrození života?',
    preview:
      'Na mobile tlačidlo otvorí systémové volanie. Na desktope pokračuje na ďalšiu obrazovku. Hlásenie sa zatiaľ neodosiela.'
  },
  whenToCall: {
    title: 'Kedy volať na políciu',
    lead: [
      {
        text: 'Na políciu (158) volajte iba vtedy, ak niekto zviera práve týra alebo mu vážne ubližuje',
        emphasis: 'strong'
      },
      { text: ',' },
      { text: ' alebo ak je zviera', emphasis: 'strong' },
      { text: ' následkom takého týrania či zanedbávania starostlivosti v ' },
      { text: 'kritickom stave a potrebuje okamžitú pomoc.', emphasis: 'strong' }
    ],
    example:
      'Napríklad: zviera, ktoré krváca alebo je vážne zranené, zviera s reťazou hlboko zarezanou do krku, prípadne extrémne vychudnuté zviera, ktoré už nedokáže vstať.'
  },
  safety: {
    title: 'BEZPEČNOSŤ:',
    paragraphs: [
      'Neohrozujte svoje zdravie ani sa nepokúšajte útočníka sami zastaviť.',
      'Ak je to bezpečné, urobte fotografiu alebo video.'
    ]
  },
  instructions: {
    title: 'Polícii nadiktujte:',
    items: [
      { id: 'location', text: 'Presnú adresu alebo opis miesta' },
      { id: 'situation', text: 'Čo sa deje, o aké zviera ide a v akom je stave' },
      { id: 'ongoing', text: 'Prečo je potrebný okamžitý zásah' },
      {
        id: 'description',
        text: 'Opis páchateľa týrania zvieraťa, alebo vlastníka zvieraťa, ktorý hrubo zanedbal starostlivosť'
      }
    ]
  },
  actions: {
    call: {
      label: 'Volať na políciu - 158',
      href: 'tel:158',
      target: 'W28'
    },
    continue: { label: 'Nejde o akútny prípad', target: 'W03' }
  }
}

// Documenting cruelty ends at acknowledgement, not a second round of advice.
export const crueltyDetailsFixture: AnimalDetailsView = {
  ...animalDetailsFixture,
  screen: 'W11',
  confirmTarget: 'W39',
  copy: {
    ...animalDetailsFixture.copy,
    step: 'Krok 3 z 3',
    progress: 100,
    description: 'Skontrolujte druh zvieraťa a doplňte detaily o jeho stave.',
    confirm: 'Potvrdiť'
  },
  questions: [
    {
      id: 'cruelty',
      label: 'Čo je zvieraťu?',
      kind: 'multiple',
      required: false,
      options: [
        { id: 'chained', label: 'Uviazané na reťazi' },
        { id: 'conditions', label: 'Zlé podmienky' },
        { id: 'underfed', label: 'Podvyživené zviera' },
        { id: 'beaten', label: 'Bité zviera' },
        { id: 'no-water', label: 'Nedostáva vodu' },
        { id: 'unknown', label: 'Neviem', exclusive: true }
      ]
    },
    {
      id: 'description',
      label: 'Vlastný opis situácie',
      kind: 'text',
      required: false,
      options: [],
      placeholder: 'Stručne opíšte, čo sa práve deje.'
    }
  ]
}

// Figma 1594:12039: urgency determines the documented circumstances, not a second help tree.
export const acuteCrueltyDetailsFixture: AnimalDetailsView = {
  ...crueltyDetailsFixture,
  questions: [
    {
      ...crueltyDetailsFixture.questions[0]!,
      options: [
        { id: 'burned', label: 'Zapaľované zviera' },
        { id: 'beaten', label: 'Bité zviera' },
        { id: 'poisoned', label: 'Podávané toxické látky' },
        { id: 'unknown', label: 'Neviem', exclusive: true }
      ]
    },
    crueltyDetailsFixture.questions[1]!
  ]
}
