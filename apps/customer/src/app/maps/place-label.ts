export type AddressComponent = { longText?: string; long_name?: string; types?: string[] }

const localityTypes = ['locality', 'postal_town', 'administrative_area_level_2', 'sublocality']

function componentName(component: AddressComponent): string {
  return component.longText ?? component.long_name ?? ''
}

export function localityName(components: AddressComponent[]): string | undefined {
  for (const type of localityTypes) {
    const name = components
      .filter(component => component.types?.includes(type))
      .map(componentName)
      .find(name => name.length > 0)
    if (name) return name
  }
  return undefined
}

const fold = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// The office lookup matches the municipality name inside the stored address.
export function labelForAddress(formatted: string, locality?: string): string {
  const address = formatted.trim()
  if (!locality) return address
  if (address && fold(address).includes(fold(locality))) return address
  return address ? `${address}, ${locality}` : locality
}
