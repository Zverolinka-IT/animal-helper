import { expect, it } from 'vitest'
import { googleMapsApiKey } from '../google-maps-key'
import { labelForAddress, localityName } from '../place-label'

it('treats a missing or blank maps key as the sample map', () => {
  expect(googleMapsApiKey({})).toBeUndefined()
  expect(googleMapsApiKey({ VITE_GOOGLE_MAPS_API_KEY: '  ' })).toBeUndefined()
  expect(googleMapsApiKey({ VITE_GOOGLE_MAPS_API_KEY: ' maps-key ' })).toBe('maps-key')
})

it('keeps the municipality name in the address used to find an office', () => {
  expect(labelForAddress('Dolné Orešany, Slovensko', 'Dolné Orešany')).toBe('Dolné Orešany, Slovensko')
  expect(labelForAddress('Hlavná 1', 'Dolné Orešany')).toBe('Hlavná 1, Dolné Orešany')
  expect(labelForAddress('Dolné Orešany, Slovensko', 'Dolne Oresany')).toBe('Dolné Orešany, Slovensko')
  expect(localityName([{ long_name: 'Dolné Orešany', types: ['locality', 'political'] }])).toBe('Dolné Orešany')
  expect(localityName([{ longText: 'Trnava', types: ['postal_town'] }])).toBe('Trnava')
})
