<script setup lang="ts">
import FlowNavigation from '../components/flow-navigation.vue'
import HelpText from '../components/help-text.vue'
import PageActions from '../components/page-actions.vue'
import { flowActions } from '../flow-client'
import { useRouter } from 'vue-router'
import { backWithinFlow } from '../instruction-navigation'
import type { CrueltyView } from './fixtures/cruelty'
import { requestMobileCall } from '@/libs/mobile-call'
import { onMounted } from 'vue'
import { interactionLabel } from '../walk/interaction-history'
const props = defineProps<{ view: CrueltyView }>()
const router = useRouter()
const screen = () => ({ id: props.view.screen, title: interactionLabel(props.view.copy.title) })
const police = { label: 'Polícia', phone: '158' }
onMounted(() => {
  if (props.view.allowedActions.includes('call'))
    flowActions.recordInteraction({
      kind: 'help_options',
      screen: screen(),
      options: [{ label: police.label, phones: [police.phone] }]
    })
})
function goBack() {
  if (props.view.allowedActions.includes('back')) backWithinFlow(router, props.view.backTarget, ['W01'])
}
function callPolice() {
  if (!props.view.allowedActions.includes('call')) return
  flowActions.recordInteraction({ kind: 'contact_tap', screen: screen(), ...police })
  requestMobileCall(props.view.actions.call.href)
  void router.push({ name: props.view.actions.call.target })
}
function proceed() {
  if (!props.view.allowedActions.includes('continue')) return
  flowActions.recordInteraction({ kind: 'action', screen: screen(), label: props.view.actions.continue.label })
  void router.push({ name: flowActions.continueCruelty(props.view.actions.continue.target) })
}
</script>

<template lang="pug">
.customer-cruelty(
  class="flex flex-1 flex-col",
  :lang="view.locale"
)
  FlowNavigation(
    :back="view.copy.back",
    :back-disabled="!view.allowedActions.includes('back')",
    @back="goBack"
  )
  header(class="px-5 pt-5 pb-3")
    h1(class="text-heading-1") {{ view.copy.title }}
  div(class="flex flex-col gap-4 p-4")
    section(class="rounded-control border border-warning bg-warning-light px-5 py-4")
      div(class="mb-2 flex items-center gap-2")
        base-icon(name="important")
        h2(class="text-heading-3") {{ view.whenToCall.title }}
      p
        HelpText(:content="view.whenToCall.lead")
      p(class="mt-4") {{ view.whenToCall.example }}
    section(class="rounded-control border border-accent bg-accent-light px-5 py-4")
      div(class="mb-2 flex items-center gap-2 text-accent")
        base-icon(name="warning")
        h2(class="text-heading-3") {{ view.safety.title }}
      p(
        v-for="(paragraph, index) in view.safety.paragraphs",
        :key="index",
        class="mt-1"
      ) {{ paragraph }}
    section(class="px-5 py-3")
      h2(class="mb-1 text-heading-2 text-primary") {{ view.instructions.title }}
      ul(class="list-disc space-y-2 pl-4 marker:text-primary")
        li(
          v-for="item in view.instructions.items",
          :key="item.id"
        ) {{ item.text }}
  PageActions(class="flex flex-col gap-4")
    button(
      type="button",
      class="ui-button w-full rounded-control bg-primary-gradient p-4 text-button text-white shadow-brand disabled:opacity-40",
      :disabled="!view.allowedActions.includes('call')",
      @click="callPolice"
    ) {{ view.actions.call.label }}
    button(
      type="button",
      class="ui-button w-full rounded-control bg-accent-gradient p-4 text-button text-white shadow-brand disabled:opacity-40",
      :disabled="!view.allowedActions.includes('continue')",
      @click="proceed"
    ) {{ view.actions.continue.label }}
</template>
