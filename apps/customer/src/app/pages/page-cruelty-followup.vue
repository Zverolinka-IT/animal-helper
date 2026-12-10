<script setup lang="ts">
import FlowNavigation from '../components/flow-navigation.vue'
import PageActions from '../components/page-actions.vue'
import ValidationMessage from '../components/validation-message.vue'
import { useFormValidation } from '@/libs/use-form-validation'
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { backWithinFlow } from '../instruction-navigation'
import { previewSession } from '../preview-flow'
import { flowActions } from '../flow-client'
import type { CrueltyFollowupView } from './fixtures/cruelty-followup'
const props = defineProps<{ view: CrueltyFollowupView }>()
const router = useRouter()
const form = ref<HTMLElement>()
const validation = useFormValidation(() => props.view.validation)
const saved =
  props.view.answerSource === 'other' ? previewSession.value?.otherReport : previewSession.value?.crueltyReport
const reasons = ref(props.view.reasons ? [...(saved?.reasons ?? [])] : [])
const description = ref(props.view.reasons ? (saved?.description ?? '') : '')
watch(
  [reasons, description],
  () => {
    flowActions.saveReport(props.view, reasons.value, description.value)
  },
  { deep: true }
)
function goBack() {
  backWithinFlow(router, props.view.backTarget, [props.view.backTarget])
}
function proceed(action: CrueltyFollowupView['actions'][number]) {
  if (validation.hasFieldErrors.value) {
    validation.focusFirstError(form.value)
    return
  }
  const target = flowActions.followup(props.view, action)
  if (target) void router.push({ name: target })
}
</script>
<template lang="pug">
.customer-cruelty-followup(
  ref="form",
  class="flex flex-1 flex-col",
  :lang="view.locale"
)
  FlowNavigation(
    :back="view.copy.back",
    @back="goBack"
  )
  header(class="px-5 pt-5 pb-3")
    h1(class="mb-1 text-heading-1") {{ view.copy.title }}
    p(v-if="view.copy.description") {{ view.copy.description }}
  ValidationMessage(
    :messages="validation.formErrors.value",
    summary,
    class="mx-4 mb-3"
  )
  div(
    v-if="view.reasons",
    class="px-4 pt-2 pb-4"
  )
    section(
      v-bind="validation.attrs('reasons')",
      tabindex="-1",
      class="rounded-control border border-primary-light bg-surface py-4",
      aria-labelledby="cruelty-reasons"
    )
      h2#cruelty-reasons(class="border-b border-primary-light px-4 pb-3 text-body-strong") {{ view.reasons.title }}
      div(class="flex flex-col gap-3 px-4 pt-3")
        div(
          v-for="reason in view.reasons.options",
          :key="reason.id"
        )
          label(class="flex items-center gap-2")
            input(
              v-model="reasons",
              v-bind="{ ...validation.attrs('reasons'), 'data-interaction-answer': reason.label }",
              type="checkbox",
              :value="reason.id",
              class="size-6 shrink-0 accent-primary",
              @change="validation.clear('reasons', 'description')"
            )
            span {{ reason.label }}
          base-expander(
            v-if="reason.description",
            :state="reasons.includes(reason.id)"
          )
            div(class="pt-3")
              textarea(
                v-model="description",
                v-bind="validation.attrs('description')",
                :aria-label="reason.description.placeholder",
                :placeholder="reason.description.placeholder",
                :maxlength="reason.description.maxLength",
                :disabled="!reasons.includes(reason.id)",
                rows="4",
                class="w-full resize-none rounded-control border border-primary bg-surface p-3 placeholder:text-muted focus:shadow-[inset_0_0_0_1px_var(--color-primary)] focus:outline-none",
                @input="validation.clear('description')"
              )
              ValidationMessage(
                :id="validation.errorId('description')",
                :messages="validation.messages('description')"
              )
      ValidationMessage(
        :id="validation.errorId('reasons')",
        :messages="validation.messages('reasons')",
        class="px-4"
      )
  PageActions(class="flex flex-col gap-4")
    button(
      v-for="action in view.actions",
      :key="action.target",
      type="button",
      class="ui-button w-full rounded-control p-4 text-button",
      :class="action.primary ? 'bg-primary-gradient text-white shadow-brand' : 'border border-primary bg-surface text-primary'",
      @click="proceed(action)"
    ) {{ action.label }}
</template>
