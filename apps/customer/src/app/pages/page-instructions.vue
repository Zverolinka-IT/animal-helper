<script setup lang="ts">
import FlowNavigation from '../components/flow-navigation.vue'
import PageActions from '../components/page-actions.vue'
import { computed, ref, watch } from 'vue'
import { useNow } from '@vueuse/core'
import { contactAvailability, slovakDate } from '@animal-helper/jurisdictions'
import type { InstructionBlock } from './fixtures/instructions'
import { useRouter } from 'vue-router'
import HelpText from '../components/help-text.vue'
import HelpImage from '../components/help-image.vue'
import { flowActions } from '../flow-client'
import { flowRoute } from '../flow-route'
import { backWithinFlow, markFlowBack } from '../instruction-navigation'
import { safeContactHref, type ContactLink } from './fixtures/contacts'
import importantIcon from '@/assets/icons/notice-important.svg'
import type { InstructionsView, InstructionAction } from './fixtures/instructions'
import { interactionHistoryEnabled, isStaging } from '../walk/api'
import { interactionLabel } from '../walk/interaction-history'
const props = defineProps<{ view: InstructionsView }>()
const router = useRouter()
const notice = ref('')
const now = useNow({ interval: 60_000 })
const blocks = computed(() => {
  let expired = false
  const today = slovakDate(now.value)
  const current: InstructionBlock[] = props.view.blocks.flatMap<InstructionBlock>(block => {
    if (block.kind !== 'contact') return [block]
    if (block.reviewDueOn && block.reviewDueOn < today) {
      expired = true
      return []
    }
    return [{ ...block, ...(block.hours ? { availability: contactAvailability(block.hours, now.value) } : {}) }]
  })
  if (expired && !current.some(block => block.kind === 'contact'))
    current.push({
      id: 'contacts-awaiting-review',
      kind: 'notice',
      emphasis: 'important',
      title: 'Overený kontakt zatiaľ nie je dostupný',
      description: 'Kontakty čakajú na nové overenie. Môžete skúsiť ďalšiu možnosť pomoci.'
    })
  return current
})
const interactionScreen = computed(() => ({
  id: props.view.flowPath ?? props.view.screen,
  title: interactionLabel(props.view.copy.title)
}))
function phoneNumber(link: ContactLink) {
  return /^\+?[\d\s()-]+$/u.test(link.label)
    ? interactionLabel(link.label)
    : link.href?.startsWith('tel:')
      ? interactionLabel(link.href.slice(4))
      : undefined
}
function phoneElement(link: ContactLink) {
  if (isStaging && phoneNumber(link)) return 'button'
  return safeContactHref(link.href, 'phone') ? 'a' : 'span'
}
function contactTap(title: string, phone?: ContactLink) {
  const number = phone ? phoneNumber(phone) : undefined
  if (phone && !number) return
  flowActions.recordInteraction({
    kind: 'contact_tap',
    screen: interactionScreen.value,
    label: interactionLabel(title),
    ...(number ? { phone: number } : {})
  })
}
function recordAction(label: string) {
  flowActions.recordInteraction({ kind: 'action', screen: interactionScreen.value, label: interactionLabel(label) })
}
function navigateToHelp(label: string, target: string, back = false) {
  recordAction(label)
  if (interactionHistoryEnabled && back) markFlowBack(router)
  void router.push(flowRoute(target))
}

if (interactionHistoryEnabled) {
  const helpOptions = computed(() => {
    const options = blocks.value.flatMap(block => {
      if (block.kind === 'contact') {
        const phones = (block.phones ?? (block.phone ? [block.phone] : [])).flatMap(link => phoneNumber(link) ?? [])
        return [{ label: interactionLabel(block.title), ...(phones.length ? { phones } : {}) }]
      }
      if (block.kind === 'link') return [{ label: interactionLabel(block.link.label) }]
      if (block.kind === 'notice' && (props.view.screen === 'W43b' || block.id === 'contacts-awaiting-review'))
        return [{ label: interactionLabel(block.title) }]
      return []
    })
    if (props.view.screen.startsWith('W22') || (!options.length && props.view.screen.startsWith('W43')))
      options.unshift({ label: interactionScreen.value.title })
    return options
  })
  const shown = computed(() => JSON.stringify([interactionScreen.value, helpOptions.value]))
  watch(
    shown,
    () => {
      if (helpOptions.value.length)
        flowActions.recordInteraction({
          kind: 'help_options',
          screen: interactionScreen.value,
          options: helpOptions.value
        })
    },
    { immediate: true, flush: 'post' }
  )
}
watch(
  () => props.view,
  () => {
    notice.value = ''
  }
)
const tones = { open: 'text-success', closing: 'text-accent', closed: 'text-danger', unknown: 'text-ink' }
function goBack() {
  if (!props.view.allowedActions.includes('back')) return
  backWithinFlow(router, props.view.backTarget, flowActions.instructionBackTargets(props.view))
}
async function act(action: InstructionAction) {
  if (!props.view.allowedActions.includes(action.id)) return
  const target = await flowActions.instruction(props.view, action)
  if (!target) {
    notice.value = props.view.copy.unavailable
    return
  }
  void router.push(flowRoute(target))
}
</script>

<template lang="pug">
.customer-instructions(
  class="flex flex-1 flex-col",
  :lang="view.locale",
  :class="view.screen.startsWith('W22') ? 'customer-self-help' : 'customer-contacts'"
)
  FlowNavigation(
    :back="view.copy.back",
    :back-disabled="!view.allowedActions.includes('back')",
    @back="goBack"
  )
  header(class="px-5 pt-5 pb-3")
    h1(class="mb-1 text-heading-1") {{ view.copy.title }}
    p(class="whitespace-pre-line") {{ view.copy.description }}
    button(
      v-if="view.returnToFirstContact",
      type="button",
      class="mt-3 text-left text-button text-accent underline",
      @click="navigateToHelp(view.returnToFirstContact.label, view.returnToFirstContact.target, true)"
    ) {{ view.returnToFirstContact.label }}
  .customer-contacts__blocks(class="flex flex-col gap-4 p-4")
    template(
      v-for="block in blocks",
      :key="block.id"
    )
      section.customer-contact-card(
        v-if="block.kind === 'contact'",
        class="overflow-hidden rounded-control bg-surface shadow-[0_2px_6px_rgb(37_42_49/16%)]",
        :aria-labelledby="'contact-' + block.id"
      )
        header(class="flex items-center gap-2 bg-accent-light px-5 pt-5 pb-4")
          h2(
            :id="'contact-' + block.id",
            class="min-w-0 flex-1 text-heading-2"
          ) {{ block.title }}
          span(
            v-if="block.distance",
            title="Vzdušná vzdialenosť",
            class="shrink-0"
          ) {{ block.distance }}
        div(
          v-if="block.address || block.availability",
          class="flex flex-col gap-4 px-5 py-5"
        )
          p(
            v-if="block.address",
            class="whitespace-pre-line"
          ) {{ block.address }}
          p(
            v-if="block.availability",
            class="text-body-strong",
            :class="tones[block.availability.tone]"
          ) {{ block.availability.label }}
        p(
          v-if="block.note",
          class="px-5 pb-4 whitespace-pre-line"
        ) {{ block.note }}
        a(
          v-if="block.website && safeContactHref(block.website.href, 'web')",
          :href="safeContactHref(block.website.href, 'web')",
          target="_blank",
          rel="noopener noreferrer",
          class="mx-5 mb-4 inline-flex min-h-11 items-center text-button text-primary underline",
          @click="contactTap(block.title + ' · ' + block.website.label)"
        ) {{ block.website.label }}
        template(v-if="block.phones?.length")
          component(
            :is="phoneElement(phone)",
            v-for="(phone, index) in block.phones",
            :key="block.id + '-' + index",
            :type="phoneElement(phone) === 'button' ? 'button' : undefined",
            :href="safeContactHref(phone.href, 'phone')",
            class="flex min-h-11 items-center gap-1 border-t border-line px-5 py-4 text-button text-primary",
            @click="contactTap(block.title, phone)"
          )
            base-icon(name="phone")
            span {{ phone.label }}
        div(
          v-else-if="block.phone || block.navigation",
          class="flex items-center justify-between gap-2 border-t border-line px-5 pt-4 pb-5"
        )
          component(
            :is="phoneElement(block.phone)",
            v-if="block.phone",
            :type="phoneElement(block.phone) === 'button' ? 'button' : undefined",
            :href="safeContactHref(block.phone.href, 'phone')",
            class="flex min-h-11 items-center gap-1 text-button text-primary",
            @click="contactTap(block.title, block.phone)"
          )
            base-icon(name="phone")
            span {{ block.phone.label }}
          component(
            :is="safeContactHref(block.navigation.href, 'web') ? 'a' : 'button'",
            v-if="block.navigation",
            :href="safeContactHref(block.navigation.href, 'web')",
            :disabled="!safeContactHref(block.navigation.href, 'web')",
            :aria-label="block.navigation.label",
            class="flex size-11 shrink-0 items-center justify-center text-primary disabled:opacity-40"
          )
            base-icon(name="navigation")
      section.customer-contact-notice(
        v-else-if="block.kind === 'notice' && 'emphasis' in block",
        class="rounded-control border border-warning px-5 py-4",
        :class="block.emphasis === 'critical' ? 'bg-warning border-2' : 'bg-warning-light'"
      )
        div(class="mb-2 flex items-center gap-2")
          img(
            :src="importantIcon",
            width="24",
            height="24",
            alt="",
            class="shrink-0"
          )
          h2(class="text-heading-3") {{ block.title }}
        p {{ block.description }}
        p(
          v-if="block.strong",
          class="font-semibold"
        ) {{ block.strong }}
      section(v-else-if="block.kind === 'instructions'")
        h2(class="mb-3 text-heading-3 text-primary") {{ block.title }}
        ul(class="list-disc space-y-3 pl-5 marker:text-primary")
          li(
            v-for="item in block.items",
            :key="item.id"
          ) {{ item.text }}
      p(
        v-else-if="block.kind === 'link'",
        class="px-1 py-5"
      )
        | {{ block.description }}
        | {{ ' ' }}
        button(
          v-if="block.link.target",
          type="button",
          class="text-body-strong text-accent underline",
          @click="navigateToHelp(block.link.label, block.link.target)"
        ) {{ block.link.label }}
        component(
          :is="safeContactHref(block.link.href, 'web') ? 'a' : 'span'",
          v-else,
          :href="safeContactHref(block.link.href, 'web')",
          class="text-body-strong text-accent underline",
          @click="safeContactHref(block.link.href, 'web') && recordAction(block.link.label)"
        ) {{ block.link.label }}
      hr(
        v-else-if="block.kind === 'divider'",
        class="border-primary-light"
      )
      section(
        v-else-if="block.kind === 'notice' && 'tone' in block",
        class="rounded-control border px-5 py-4",
        :class="block.tone === 'danger' ? 'border-danger bg-danger-light' : 'border-warning bg-warning-light'"
      )
        div(
          class="mb-2 flex items-center gap-2",
          :class="block.tone === 'danger' ? 'text-danger' : 'text-ink'"
        )
          base-icon(:name="block.tone === 'danger' ? 'attention' : 'important'")
          h2(class="text-heading-3") {{ block.title }}
        p
          HelpText(:content="block.content")
      section(
        v-else-if="block.kind === 'images'",
        class="space-y-3"
      )
        h2(
          v-if="block.title",
          class="text-heading-3"
        ) {{ block.title }}
        div(class="grid grid-cols-2 gap-4")
          HelpImage(
            v-for="item in block.items",
            :key="item.id",
            :image="item"
          )
      section(
        v-else-if="block.kind === 'section' || block.kind === 'list'",
        class="space-y-2 px-1 py-1"
      )
        h2(class="text-heading-3") {{ block.title }}
        template(v-if="block.kind === 'section'")
          p(
            v-for="(paragraph, index) in block.paragraphs",
            :key="index"
          )
            HelpText(:content="paragraph")
        component(
          :is="block.ordered ? 'ol' : 'ul'",
          v-else,
          class="space-y-3 pl-5",
          :class="block.ordered ? 'list-decimal' : 'list-disc'"
        )
          li(
            v-for="item in block.items",
            :key="item.id"
          )
            HelpText(:content="item.content")
  PageActions(
    v-if="view.footerActions.length",
    class="flex flex-col gap-4"
  )
    button(
      v-for="action in view.footerActions",
      :key="action.id",
      type="button",
      class="ui-button w-full rounded-control p-4 text-button disabled:opacity-40",
      :class="action.appearance === 'primary' ? 'bg-primary-gradient text-white shadow-brand' : 'border border-primary bg-surface text-primary'",
      :disabled="!view.allowedActions.includes(action.id)",
      @click="act(action)"
    ) {{ action.label }}
    p(
      v-if="notice",
      role="status",
      class="text-center text-primary"
    ) {{ notice }}
</template>
