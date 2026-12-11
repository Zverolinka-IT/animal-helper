// Declaration merging requires an interface.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_ANIMAL_PHOTO_SUGGESTION_ENABLED?: string
  readonly VITE_CASE_INTERACTION_HISTORY_ENABLED?: string
  readonly VITE_ANIMAL_HELPER_STAGING?: string
  // Inlined at build time. Empty keeps the sample map.
  readonly VITE_GOOGLE_MAPS_API_KEY?: string
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
