import routesFile from './stray-routes.json' with { type: 'json' }

type StrayBranch = {
  warning: 'W14' | null
  avoid: string[]
  do: string[]
  first: 'W15' | 'W15a' | null
  police: 'W15e' | 'W15f' | null
  volunteers: boolean
  selfHelp: 'W22a' | null
  help: string[]
  helped: string[]
  failureReasons: string[]
  completion: 'W24' | 'W25' | 'W39a'
}

export type StrayRoute = StrayBranch & {
  symptoms: string[]
  otherPrompt: string
  askJuvenile: boolean
  injuredWhen: string[]
  juvenile?: StrayBranch
}

const stored = routesFile as {
  routes: Record<string, StrayRoute>
  variants: Record<string, StrayRoute>
}

export function strayRouteFor(kindKey: string | undefined, path: readonly string[] = []): StrayRoute | undefined {
  if (!kindKey) return undefined
  const group = path[0]
  if (group) {
    const variant = stored.variants[`${group}:${kindKey}`]
    if (variant) return variant
  }
  return stored.routes[kindKey]
}

export function activeStrayBranch(route: StrayRoute, juvenile: boolean): StrayBranch {
  return juvenile && route.juvenile ? route.juvenile : route
}

export function strayFollowsInjured(route: StrayRoute, symptoms: readonly string[]): boolean {
  return route.injuredWhen.some(label => symptoms.includes(label))
}

export function strayScreens(route: StrayRoute, options: { juvenile: boolean; municipalPolice: boolean }): string[] {
  const branch = activeStrayBranch(route, options.juvenile)
  const screens: string[] = []
  if (branch.warning) screens.push(branch.warning)
  if (branch.first) screens.push(options.municipalPolice && branch.police ? branch.police : branch.first)
  if (branch.volunteers) screens.push('W21')
  if (branch.selfHelp) screens.push(branch.selfHelp)
  return screens
}

export function nextStrayScreen(
  kindKey: string | undefined,
  path: readonly string[],
  current: string,
  options: { juvenile: boolean; municipalPolice: boolean }
): string | undefined {
  const route = strayRouteFor(kindKey, path)
  if (!route) return undefined
  const screens = strayScreens(route, options)
  if (!screens.length) return undefined
  if (current === 'W09') return screens[0]
  const index = screens.indexOf(current)
  if (index === -1) return undefined
  const next = screens[index + 1]
  if (next) return next
  const branch = activeStrayBranch(route, options.juvenile)
  return branch.failureReasons.length ? 'W25' : branch.completion
}
