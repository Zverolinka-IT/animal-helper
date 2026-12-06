import routes from './injured-routes.json' with { type: 'json' }

type RouteRecord = {
  warning: 'W13' | 'W14' | null
  avoid: string[]
  do: string[]
  askConscious: boolean
  askJuvenile: boolean
  collision: boolean
  first: 'W15' | 'W15a' | 'W15b' | 'W15c' | 'W15d' | null
  police: 'W15e' | 'W15f' | null
  second: 'W18' | 'W20a' | null
  volunteers: boolean
  selfHelp: 'W22a' | 'W22b' | 'W22d' | null
  helped: string[]
  help: string[]
  gameWarning: string[]
  gameSpecies: string[]
  photos?: string[]
  symptoms: string[]
  failureReasons: string[]
}

const table = routes as Record<string, RouteRecord>

export type InjuredRoute = RouteRecord

export function injuredRouteFor(kindKey: string | undefined, path: readonly string[] = []): InjuredRoute | undefined {
  if (!kindKey) return undefined
  const group = path[0]
  if (group && table[`${group}:${kindKey}`]) return table[`${group}:${kindKey}`]
  return table[kindKey]
}

// Without a municipality match, use the branch for places that do not have their own police.
export function injuredScreens(
  route: InjuredRoute,
  options: { collision: boolean; municipalPolice: boolean }
): string[] {
  const screens: string[] = []
  if (route.warning) screens.push(route.warning)
  if (route.collision && options.collision) screens.push('W20b')
  if (route.first) screens.push(options.municipalPolice && route.police ? route.police : route.first)
  if (route.second) screens.push(route.second)
  if (route.volunteers) screens.push('W21')
  if (route.selfHelp) screens.push(route.selfHelp)
  return screens
}

const headingLetters = /[A-Za-zÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽáäčďéíĺľňóôŕšťúýž]/g

function isHeading(line: string) {
  const letters = line.match(headingLetters)?.join('') ?? ''
  return letters.length > 0 && letters === letters.toLocaleUpperCase('sk')
}

function splitLeadHeading(line: string) {
  const match = line.match(/^(.+?)\s+([A-ZÁÄČĎÉÍĹĽŇÓÔŔŠŤÚÝŽ][a-záäčďéíĺľňóôŕšťúýž].*)$/)
  const heading = match?.[1]?.trim()
  const body = match?.[2]?.trim()
  if (!heading || !body || !isHeading(heading)) return [line]
  return [heading, body]
}

function sentenceCase(line: string) {
  const lower = line.toLocaleLowerCase('sk')
  return lower.charAt(0).toLocaleUpperCase('sk') + lower.slice(1)
}

const otherSymptomPrompt = 'Stručne popíšte iné zranenie alebo stav zvieraťa.'
const closedSentence = /[.!?…]$/u

// The matrix stores each warning as a short heading followed by its explanation.
// A heading that already ends a sentence stands alone, except the wound warning
// whose next line explains the consequence.
export function warningItems(lines: readonly string[]): { title: string; description?: string }[] {
  const items: { title: string; description?: string }[] = []
  for (let index = 0; index < lines.length; index++) {
    const title = lines[index]?.trim()
    if (!title) continue
    const next = lines[index + 1]?.trim()
    if (next && (!closedSentence.test(title) || next.startsWith('Mohli by ste'))) {
      items.push({ title, description: next })
      index++
    } else items.push({ title })
  }
  return items
}

// Column I of the injured matrix. Collision, unknown and other keep stable ids
// so the later screens and the report snapshot can recognise them.
export function injuredSymptomOptions(labels: readonly string[]) {
  return labels.map(label => {
    const folded = label.toLocaleLowerCase('sk')
    if (folded.startsWith('došlo k zrážke')) return { id: 'collision', label }
    if (folded === 'neviem') return { id: 'unknown', label, exclusive: true as const }
    if (folded === 'iné') return { id: 'other', label, description: otherSymptomPrompt }
    return { id: label, label }
  })
}

export function injuredHelpSections(lines: string[]): { title: string; paragraphs: string[] }[] {
  const sections: { title: string; paragraphs: string[] }[] = []
  let current: { title: string; paragraphs: string[] } | undefined
  for (const raw of lines.flatMap(splitLeadHeading)) {
    const line = raw.trim()
    if (!line) continue
    if (isHeading(line)) {
      current = { title: sentenceCase(line), paragraphs: [] }
      sections.push(current)
    } else if (current) current.paragraphs.push(line)
    else {
      current = { title: '', paragraphs: [line] }
      sections.push(current)
    }
  }
  return sections
}

export function nextInjuredScreen(
  kindKey: string | undefined,
  current: string,
  options: { collision: boolean; municipalPolice: boolean },
  path: readonly string[] = []
): string | undefined {
  const route = injuredRouteFor(kindKey, path)
  if (!route) return undefined
  const screens = injuredScreens(route, options)
  if (!screens.length) return undefined
  if (current === 'W09') return screens[0]
  const index = screens.indexOf(current)
  if (index === -1) return undefined
  return screens[index + 1] ?? 'W25'
}
