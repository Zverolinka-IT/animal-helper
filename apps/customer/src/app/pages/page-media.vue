<script setup lang="ts">
import { MAX_MEDIA_ATTACHMENTS, MAX_REPORT_MEDIA_BYTES } from '@animal-helper/contracts'
import { reportedSpeciesId, type CatalogueAnimal } from '../animal-catalogue'
import PageActions from '../components/page-actions.vue'
import PageIntro from '../components/page-intro.vue'
import { computed, nextTick, onUnmounted, ref, watch, watchEffect } from 'vue'
import { useElementBounding, useWindowSize } from '@vueuse/core'
import { useRouter } from 'vue-router'
import addMedia from '@/assets/brand/add-media.svg'
import { previewSession } from '../preview-flow'
import { flowActions } from '../flow-client'
import { toastBottomOffset, useToasts } from '../toasts'
import type { MediaView } from './fixtures/media'
import PageProcessing from './page-processing.vue'
import { backWithinFlow } from '../instruction-navigation'
import { useDelayedPending } from '../use-delayed-pending'
import { privacyPath, privacyTitle } from '../privacy'
import type { ReportAttachment } from '../walk/report-media'

const props = defineProps<{ view: MediaView }>()
const router = useRouter()
const gallery = ref<HTMLInputElement>()
const camera = ref<HTMLInputElement>()
const privacyHref = import.meta.env.BASE_URL + privacyPath.slice(1)
const message = ref('')
const confirmButton = ref<HTMLButtonElement>()
const suggestion = ref<CatalogueAnimal>()
const { pending, visible: processingVisible, run } = useDelayedPending(props.view.processing.thresholdMs)
async function confirmMedia() {
  if (!items.value.length || !props.view.allowedActions.includes('confirm') || pending.value || savingMedia.value)
    return
  // Confirmation commits the current selection; pending removals can no longer be undone.
  notifications.clear()
  message.value = ''
  await run(async signal => {
    if (suggestion.value) {
      const { path } = suggestion.value
      const target = flowActions.identify(
        { kind: 'species', speciesId: reportedSpeciesId(suggestion.value), path, source: 'ai' },
        props.view.resultTarget
      )
      await router.push({ name: target })
      return
    }

    if (canSuggest.value && photo.value) {
      const result = await flowActions.suggestAnimal(photo.value, signal)
      if (signal.aborted) return
      if (result) {
        suggestion.value = result
        return
      }
    }
    const target = await flowActions.processMedia(
      canSuggest.value ? 0 : props.view.processing.demoDurationMs,
      props.view.resultTarget,
      signal
    )
    if (target && !signal.aborted) {
      await router.push({ name: target })
      await nextTick()
    }
  })
  await nextTick()
  confirmButton.value?.focus({ preventScroll: true })
}
const actions = ref<InstanceType<typeof PageActions>>()
const actionBounds = useElementBounding(actions)
const viewport = useWindowSize()
watchEffect(() => {
  const top = actionBounds.top.value
  toastBottomOffset.value =
    actions.value && actionBounds.bottom.value > 0 && top < viewport.height.value
      ? Math.max(16, viewport.height.value - Math.max(0, top) + 12)
      : 16
})
onUnmounted(() => {
  toastBottomOffset.value = 16
})
const notifications = useToasts()
function showError(text: string, title = props.view.props.invalidTitle, kind: 'error' | 'warning' = 'error') {
  notifications.show({ title, text, kind, dismissLabel: props.view.props.dismiss })
}
const accepted = computed(() => props.view.limits.mimeTypes.join(','))
const mediaTile = (attachment: ReportAttachment) => ({
  ...attachment,
  url: URL.createObjectURL(attachment.file),
  failed: false
})
const items = ref((previewSession.value?.media ?? []).map(mediaTile))
const savingMedia = ref(false)
const mediaSaveFailed = ref(false)
let mediaSaveVersion = 0
const canSuggest = computed(() => flowActions.canSuggestAnimal())
const photo = computed(() => items.value.find(item => item.file.type.startsWith('image/'))?.file)
const confirmLabel = computed(() => {
  if (suggestion.value) return props.view.props.confirmAnimal
  if (canSuggest.value && photo.value) return props.view.props.suggestAnimal
  return props.view.props.confirm
})
watch(photo, () => {
  suggestion.value = undefined
})
async function syncFiles() {
  const version = ++mediaSaveVersion
  savingMedia.value = true
  const saved = await flowActions.saveMedia(items.value.map(({ id, file }) => ({ id, file })))
  if (version === mediaSaveVersion) {
    savingMedia.value = false
    mediaSaveFailed.value = !saved
  }
}
function pickFiles(event: Event) {
  const input = event.target as HTMLInputElement
  if (!props.view.allowedActions.includes('pick')) return
  message.value = ''
  const rejected: string[] = []
  const oversized: string[] = []
  let reachedLimit = false
  const initialCount = items.value.length
  let totalBytes = items.value.reduce((total, item) => total + item.file.size, 0)
  for (const file of Array.from(input.files ?? [])) {
    if (file.size > props.view.limits.bytes) {
      oversized.push(file.name)
      continue
    }
    if (!props.view.limits.mimeTypes.includes(file.type) || !file.size) {
      rejected.push(file.name)
      continue
    }
    if (
      items.value.some(
        item =>
          item.file.name === file.name && item.file.size === file.size && item.file.lastModified === file.lastModified
      )
    )
      continue
    if (items.value.length >= MAX_MEDIA_ATTACHMENTS) {
      reachedLimit = true
      break
    }
    if (totalBytes + file.size > MAX_REPORT_MEDIA_BYTES) {
      reachedLimit = true
      continue
    }
    totalBytes += file.size
    items.value.push(mediaTile({ id: crypto.randomUUID(), file }))
  }
  input.value = ''
  if (rejected.length) showError(`${rejected.join(', ')}: ${props.view.props.invalid}`)
  if (oversized.length)
    showError(`${oversized.join(', ')}: ${props.view.props.tooLarge}`, props.view.props.tooLargeTitle)
  if (reachedLimit) showError(props.view.props.limit)
  if (items.value.length !== initialCount) void syncFiles()
}
let removalToast: number | undefined
let removedFiles: (ReportAttachment & { index: number })[] = []
function restoreRemoved() {
  if (pending.value) return false
  // Reverse the removals to restore their original positions, even when indices shifted.
  let totalBytes = items.value.reduce((total, item) => total + item.file.size, 0)
  for (const { id, file, index } of [...removedFiles].reverse()) {
    if (items.value.length >= MAX_MEDIA_ATTACHMENTS) break
    if (
      items.value.some(
        existing =>
          existing.file.name === file.name &&
          existing.file.size === file.size &&
          existing.file.lastModified === file.lastModified
      )
    )
      continue
    if (totalBytes + file.size > MAX_REPORT_MEDIA_BYTES) continue
    totalBytes += file.size
    items.value.splice(Math.min(index, items.value.length), 0, mediaTile({ id, file }))
  }
  void syncFiles()
}
function remove(index: number) {
  if (pending.value || !props.view.allowedActions.includes('remove')) return
  const item = items.value.splice(index, 1)[0]
  if (item) {
    URL.revokeObjectURL(item.url)
    removedFiles.push({ id: item.id, file: item.file, index })
    const title =
      removedFiles.length === 1
        ? props.view.props.removed
        : props.view.props.removedMany.replace('{count}', String(removedFiles.length))
    const action = {
      label: removedFiles.length === 1 ? props.view.props.undo : props.view.props.undoAll,
      run: restoreRemoved
    }
    if (removalToast !== undefined) {
      notifications.update(removalToast, { title, action, duration: 8000 })
    } else
      removalToast = notifications.show({
        title,
        text: props.view.props.removedDescription,
        kind: 'info',
        duration: 8000,
        timerLabel: props.view.props.undoTime,
        dismissLabel: props.view.props.dismiss,
        action,
        onDismiss: () => {
          removedFiles = []
          removalToast = undefined
        }
      })
  }
  message.value = ''
  void syncFiles()
}
function goBack() {
  if (props.view.allowedActions.includes('back')) backWithinFlow(router, props.view.backTarget, [props.view.backTarget])
}
function freezeLeavingTile(element: Element) {
  const tile = element as HTMLElement
  const { offsetWidth, offsetHeight, offsetLeft, offsetTop } = tile
  Object.assign(tile.style, {
    width: `${offsetWidth}px`,
    height: `${offsetHeight}px`,
    left: `${offsetLeft}px`,
    top: `${offsetTop}px`
  })
}
onUnmounted(() => items.value.forEach(item => URL.revokeObjectURL(item.url)))
</script>

<template lang="pug">
.customer-media-shell(class="flex flex-1 flex-col")
  Transition(
    name="processing-view",
    mode="out-in",
    @after-enter="!pending && confirmButton?.focus({ preventScroll: true })"
  )
    PageProcessing(
      v-if="processingVisible",
      :title="view.processing.title",
      :preview="view.processing.preview"
    )
    .customer-media(
      v-else,
      class="flex flex-1 flex-col",
      :inert="pending",
      :aria-busy="pending",
      :lang="view.locale"
    )
      PageIntro(
        :back="view.props.back",
        :back-disabled="!view.allowedActions.includes('back')",
        :step="view.props.step",
        :progress="view.props.progress",
        :title="view.props.title",
        :description="view.props.description",
        @back="goBack"
      )
      input(
        ref="gallery",
        type="file",
        class="hidden",
        :accept="accepted",
        multiple,
        :aria-label="view.props.gallery",
        @change="pickFiles"
      )
      input(
        ref="camera",
        type="file",
        class="hidden",
        accept="image/*",
        capture="environment",
        :aria-label="view.props.camera",
        @change="pickFiles"
      )
      Transition(
        name="media-state",
        mode="out-in"
      )
        .customer-media__body(
          :key="items.length ? 'selected' : 'empty'",
          class="p-4"
        )
          .customer-media__empty(
            v-if="!items.length",
            class="flex flex-col items-center gap-8 rounded-control border-2 border-dashed border-primary-light bg-surface p-5 text-center text-primary"
          )
            p(class="text-body-strong") {{ view.props.prompt }}
            button(
              type="button",
              class="rounded-full bg-canvas p-4 disabled:opacity-50",
              :aria-label="view.props.gallery",
              :disabled="!view.allowedActions.includes('pick')",
              @click="gallery?.click()"
            )
              img(
                :src="addMedia",
                alt="",
                width="72",
                height="72",
                class="size-[72px]"
              )
            p {{ view.props.limit }}
            div(class="flex w-full flex-col gap-4")
              button(
                type="button",
                class="ui-button w-full rounded-control bg-primary-gradient p-4 text-button text-white shadow-brand disabled:opacity-50",
                :disabled="!view.allowedActions.includes('pick')",
                @click="gallery?.click()"
              ) {{ view.props.gallery }}
              button(
                type="button",
                class="ui-button w-full rounded-control border border-primary-light bg-surface p-4 text-button text-primary disabled:opacity-50",
                :disabled="!view.allowedActions.includes('pick')",
                @click="camera?.click()"
              ) {{ view.props.camera }}
          TransitionGroup.customer-media__grid(
            v-else,
            name="media-tile",
            tag="div",
            class="relative grid grid-cols-2 gap-4",
            @before-leave="freezeLeavingTile"
          )
            figure(
              v-for="(item, index) in items",
              :key="item.url",
              class="relative min-w-0 overflow-hidden rounded-control bg-surface shadow-md"
            )
              img(
                v-if="item.file.type.startsWith('image/') && !item.failed",
                :src="item.url",
                :alt="item.file.name",
                class="aspect-square w-full object-cover",
                @error="item.failed = true"
              )
              video(
                v-else-if="!item.failed",
                :src="item.url",
                :aria-label="item.file.name",
                class="aspect-square w-full object-cover",
                controls,
                playsinline,
                preload="metadata",
                @error="item.failed = true"
              )
              p(
                v-else,
                class="flex aspect-square items-center p-4 text-small"
              ) {{ view.props.unsupportedPreview }}
              button(
                type="button",
                class="absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-canvas text-danger transition-colors duration-150 enabled:hover:bg-danger enabled:hover:text-white enabled:focus-visible:bg-danger enabled:focus-visible:text-white motion-reduce:transition-none",
                :aria-label="view.props.remove + ': ' + item.file.name",
                :disabled="!view.allowedActions.includes('remove')",
                @click="remove(index)"
              )
                base-icon(name="delete")
            button(
              key="add-media",
              type="button",
              class="flex aspect-square flex-col items-center justify-center gap-3 rounded-control border-2 border-dashed border-primary-light bg-surface p-5 text-primary",
              :disabled="!view.allowedActions.includes('pick')",
              @click="gallery?.click()"
            )
              base-icon(
                name="add",
                class="size-14 rounded-full bg-canvas p-1"
              )
              span {{ view.props.add }}
          button(
            v-if="items.length",
            type="button",
            class="ui-button mt-4 w-full rounded-control border border-primary-light bg-surface p-4 text-button text-primary disabled:opacity-50",
            :disabled="!view.allowedActions.includes('pick')",
            @click="camera?.click()"
          ) {{ view.props.camera }}
      PageActions.customer-media__actions(
        ref="actions",
        as="div",
        class="shrink-0"
      )
        p(
          v-if="savingMedia",
          class="mb-3 text-small text-primary",
          role="status"
        ) Ukladáme prílohy do konceptu…
        p(
          v-else-if="mediaSaveFailed",
          class="mb-3 text-small text-danger",
          role="alert"
        ) Zmeny príloh sa nepodarilo uložiť do konceptu. Odošlite hlásenie v tejto karte.
        div(
          v-if="suggestion",
          class="mb-3 rounded-control border border-primary-light bg-surface p-4 text-primary",
          role="status"
        )
          p {{ view.props.suggestedAnimal }}
          p(class="text-body-strong") {{ suggestion.label }}
        p(
          v-else-if="canSuggest && photo",
          class="mb-3 text-small text-primary"
        )
          | {{ view.props.photoSuggestionNotice }}
          |
          a(
            :href="privacyHref",
            class="font-semibold underline underline-offset-2",
            target="_blank",
            rel="noopener",
            title="Otvorí sa na novej karte"
          ) {{ privacyTitle }}
        button(
          v-if="items.length",
          ref="confirmButton",
          type="button",
          class="ui-button flex w-full items-center justify-center rounded-control bg-primary-gradient p-4 text-button text-white shadow-brand",
          :disabled="pending || savingMedia || !view.allowedActions.includes('confirm')",
          :aria-label="pending ? view.processing.title : confirmLabel",
          :aria-busy="pending",
          @click="confirmMedia"
        )
          span.customer-media__spinner(
            v-if="pending",
            class="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none",
            aria-hidden="true"
          )
          span(v-else) {{ confirmLabel }}
        button(
          v-if="!items.length || canSuggest",
          type="button",
          class="ui-button w-full rounded-control border border-primary bg-surface p-4 text-button text-primary",
          :class="{ 'mt-3': items.length }",
          :disabled="savingMedia || !view.allowedActions.includes('manual')",
          @click="view.allowedActions.includes('manual') && router.push({ name: view.manualTarget })"
        ) {{ items.length ? view.props.chooseAnimalManually : view.props.manual }}
        p(
          class="mt-3 text-center text-primary empty:hidden",
          role="status",
          aria-live="polite"
        ) {{ message }}
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .processing-view-enter-active {
    transition:
      opacity 250ms ease-out,
      transform 250ms ease-out;
  }
  .processing-view-leave-active {
    transition: opacity 100ms ease-out;
    pointer-events: none;
  }
  .processing-view-enter-from {
    opacity: 0;
    transform: translateY(8px);
  }
  .processing-view-leave-to {
    opacity: 0;
  }
}
.media-tile-move,
.media-tile-enter-active,
.media-tile-leave-active {
  transition:
    transform 240ms ease,
    opacity 180ms ease;
}
.media-tile-leave-active {
  position: absolute;
  pointer-events: none;
}
.media-tile-enter-from,
.media-tile-leave-to {
  opacity: 0;
  transform: scale(0.96);
}
.media-state-enter-active {
  transition:
    opacity 180ms ease-out,
    transform 180ms ease-out;
}
.media-state-leave-active {
  transition: opacity 100ms ease-in;
}
.media-state-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.media-state-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .media-tile-move,
  .media-tile-enter-active,
  .media-tile-leave-active {
    transition: none;
  }
  .media-tile-enter-from,
  .media-tile-leave-to {
    transform: none;
  }
  .media-state-enter-active,
  .media-state-leave-active {
    transition: none;
  }
  .media-state-enter-from {
    transform: none;
  }
}
</style>
