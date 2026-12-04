<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { placeAt, type ResolvedPlace } from './google-places'
import { loadGoogleMaps } from './load-google-maps'

const props = defineProps<{ apiKey: string; point?: { lat: number; lng: number } | undefined }>()
const emit = defineEmits<{ select: [place: ResolvedPlace]; failed: [] }>()
const canvas = ref<HTMLElement>()
const slovakia = { lat: 48.669, lng: 19.699 }
type Point = { lat: number; lng: number }
type MapHandle = {
  panTo: (position: Point) => void
  setZoom: (zoom: number) => void
  getZoom: () => number
  addListener: (event: string, handler: (event: { latLng?: { lat: () => number; lng: () => number } }) => void) => void
}
type MarkerHandle = { setPosition: (position: Point) => void; setVisible: (visible: boolean) => void }
let map: MapHandle | undefined
let marker: MarkerHandle | undefined
let alive = true

function show(point?: Point) {
  if (!point || !map || !marker) return
  marker.setPosition(point)
  marker.setVisible(true)
  map.panTo(point)
  if (map.getZoom() < 14) map.setZoom(15)
}

onMounted(async () => {
  const host = window as Window & { gm_authFailure?: () => void }
  host.gm_authFailure = () => {
    if (alive) emit('failed')
  }
  try {
    const maps = await loadGoogleMaps(props.apiKey)
    await maps.importLibrary('maps')
    if (!alive || !canvas.value) return
    const widgets = maps as typeof maps & {
      Map: new (element: HTMLElement, options: object) => MapHandle
      Marker: new (options: object) => MarkerHandle
    }
    const start = props.point ?? slovakia
    map = new widgets.Map(canvas.value, {
      center: start,
      zoom: props.point ? 15 : 7,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      clickableIcons: false,
      gestureHandling: 'greedy'
    })
    marker = new widgets.Marker({ map, position: props.point, visible: Boolean(props.point) })
    map.addListener('click', event => {
      const lat = event.latLng?.lat()
      const lng = event.latLng?.lng()
      if (lat === undefined || lng === undefined) return
      void choose(lat, lng)
    })
  } catch {
    if (alive) emit('failed')
  }
})

async function choose(lat: number, lng: number) {
  show({ lat, lng })
  try {
    emit('select', await placeAt(lat, lng, props.apiKey))
  } catch {
    emit('select', {
      label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      title: 'Označené miesto',
      detail: 'Súradnice',
      lat,
      lng
    })
  }
}

watch(
  () => props.point,
  point => {
    if (!point) {
      marker?.setVisible(false)
      return
    }
    show(point)
  }
)
onUnmounted(() => {
  alive = false
})
</script>

<template lang="pug">
.customer-location__map(
  ref="canvas",
  role="region",
  aria-label="Mapa. Kliknutím označíte polohu zvieraťa.",
  class="h-[400px] w-full overflow-hidden rounded-[20px]"
)
</template>
