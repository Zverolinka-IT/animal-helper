import { loadGoogleMaps } from './load-google-maps'
import { labelForAddress, localityName, type AddressComponent } from './place-label'

export type ResolvedPlace = { label: string; title: string; detail: string; lat: number; lng: number }
export type PlaceSuggestion = { title: string; detail: string; placeId: string }

type TextValue = { text?: string; toString?: () => string }
type PlacePrediction = {
  placeId?: string
  text?: TextValue
  mainText?: TextValue
  secondaryText?: TextValue
  toPlace?: () => GooglePlace
}
type GooglePlace = {
  location?: { lat: () => number; lng: () => number }
  formattedAddress?: string
  displayName?: TextValue
  addressComponents?: AddressComponent[]
  fetchFields: (request: { fields: string[] }) => Promise<void>
}
type Suggestion = { placePrediction?: PlacePrediction }
type GeocoderResult = {
  formatted_address?: string
  address_components?: AddressComponent[]
}

let sessionToken: object | undefined
const openPlace = new Map<string, () => GooglePlace>()

function textOf(value: TextValue | string | undefined): string {
  if (typeof value === 'string') return value
  if (typeof value?.text === 'string') return value.text
  const printed = value?.toString?.()
  return printed && printed !== '[object Object]' ? printed : ''
}

async function placesLibrary(key: string) {
  const maps = await loadGoogleMaps(key)
  return maps.importLibrary('places')
}

async function token(key: string): Promise<object | undefined> {
  const places = await placesLibrary(key)
  const Token = places.AutocompleteSessionToken as (new () => object) | undefined
  if (!Token) return undefined
  sessionToken ??= new Token()
  return sessionToken
}

export function resetPlacesSession() {
  sessionToken = undefined
  openPlace.clear()
}

export async function suggestPlaces(query: string, key: string): Promise<PlaceSuggestion[]> {
  const text = query.trim()
  if (text.length < 2) return []
  const places = await placesLibrary(key)
  const Suggestion = places.AutocompleteSuggestion as
    | {
        fetchAutocompleteSuggestions: (request: object) => Promise<{ suggestions?: Suggestion[] }>
      }
    | undefined
  if (!Suggestion) return []
  openPlace.clear()
  const { suggestions } = await Suggestion.fetchAutocompleteSuggestions({
    input: text,
    includedRegionCodes: ['sk'],
    language: 'sk',
    region: 'sk',
    sessionToken: await token(key)
  })
  return (suggestions ?? []).flatMap(suggestion => {
    const prediction = suggestion.placePrediction
    const placeId = prediction?.placeId
    if (!prediction || !placeId) return []
    const title = textOf(prediction.mainText) || textOf(prediction.text)
    if (!title) return []
    if (prediction.toPlace) openPlace.set(placeId, () => prediction.toPlace!())
    return [{ title, detail: textOf(prediction.secondaryText), placeId }]
  })
}

export async function placeById(placeId: string, key: string): Promise<ResolvedPlace> {
  const places = await placesLibrary(key)
  const remembered = openPlace.get(placeId)
  const Place = places.Place as (new (options: { id: string }) => GooglePlace) | undefined
  const place = remembered?.() ?? (Place ? new Place({ id: placeId }) : undefined)
  if (!place) throw new Error('Places are unavailable')
  await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location', 'addressComponents'] })
  resetPlacesSession()
  return resolvedPlace(place)
}

export async function placeAt(lat: number, lng: number, key: string): Promise<ResolvedPlace> {
  const maps = await loadGoogleMaps(key)
  const geocoding = await maps.importLibrary('geocoding')
  const Geocoder = geocoding.Geocoder as
    | (new () => {
        geocode: (request: object) => Promise<{ results?: GeocoderResult[] }>
      })
    | undefined
  if (!Geocoder) throw new Error('Geocoding is unavailable')
  const { results } = await new Geocoder().geocode({ location: { lat, lng }, language: 'sk', region: 'sk' })
  const result = results?.find(item => localityName(item.address_components ?? [])) ?? results?.[0]
  if (!result?.formatted_address) throw new Error('No address')
  const locality = localityName(result.address_components ?? [])
  const label = labelForAddress(result.formatted_address, locality)
  return { label, title: locality ?? label, detail: result.formatted_address, lat, lng }
}

function resolvedPlace(place: GooglePlace): ResolvedPlace {
  const lat = place.location?.lat()
  const lng = place.location?.lng()
  if (lat === undefined || lng === undefined) throw new Error('Place has no coordinates')
  const locality = localityName(place.addressComponents ?? [])
  const formatted = place.formattedAddress ?? ''
  const label = labelForAddress(formatted, locality)
  const title = textOf(place.displayName) || locality || label
  return { label: label || title, title, detail: formatted || label, lat, lng }
}
