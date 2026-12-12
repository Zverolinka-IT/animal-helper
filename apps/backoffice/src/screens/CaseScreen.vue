<script setup lang="ts">
import CaseMedia from "../components/CaseMedia.vue";
import CaseInteractionHistory from "../components/CaseInteractionHistory.vue";
import ReportFacts from "../components/ReportFacts.vue";
import { ref } from "vue";
import { RouterLink, useRoute } from "vue-router";

import { species, situation, progress } from "../case-display.js";
import BrandIcon from "../components/BrandIcon.vue";
import AnimalPortrait from "../components/AnimalPortrait.vue";
import { t } from "@animal-helper/i18n";

import { useCaseWorkspace } from "../case-workspace.js";

const route = useRoute();
const {
  error,
  pending,
  item,
  urgency,
  nextStep,
  deadline,
  note,
  inspectionReferral,
  load,
  run,
} = useCaseWorkspace(() => String(route.params.streamId ?? ""));
const workspace = ref<HTMLElement>();
function focusWorkspace() {
  workspace.value?.focus({ preventScroll: true });
  workspace.value?.scrollIntoView({ block: "start" });
}
const actionKind = ref("call");
const actionResult = ref("");
const volunteerName = ref("");
const volunteerTask = ref("");
const volunteerResult = ref("");
const recipient = ref("");
const replyFileName = ref("");
const inspectionBy = ref("");
const inspectionOutcome = ref("founded");
const inspectionFindings = ref("");
</script>
<template>
  <section v-if="item" class="case-screen">
    <RouterLink class="back" :to="{ name: 'queue' }"
      ><BrandIcon name="back" />{{ t("backoffice.case.back") }}</RouterLink
    >
    <p v-if="error" class="error" role="alert">
      {{ error }}
      <button type="button" :disabled="pending" @click="load">
        {{ t("backoffice.case.reload") }}
      </button>
    </p>

    <button type="button" class="jump" @click="focusWorkspace">
      {{ t("backoffice.case.management") }} ↓
    </button>
    <div class="case-columns">
      <section class="panel report">
        <div class="intro">
          <AnimalPortrait :species-key="item.facts.speciesKey" />
          <div>
            <p class="muted">
              {{ item.caseNumber }} ·
              <time :datetime="item.createdAt">{{
                new Date(item.createdAt).toLocaleString("sk-SK")
              }}</time>
            </p>
            <h1>
              {{ species(item.facts.speciesKey) }} ·
              {{ situation(item.situationType) }}
            </h1>
            <p class="place">
              <BrandIcon name="place" /><span
                >{{ item.facts.address || t("backoffice.case.none") }}
                <template
                  v-if="
                    item.facts.latitude !== undefined &&
                    item.facts.longitude !== undefined
                  "
                >
                  ({{ item.facts.latitude }}, {{ item.facts.longitude }})
                </template></span
              >
            </p>
          </div>
        </div>
        <section v-if="item.facts.description || item.facts.condition?.note">
          <h2>
            <BrandIcon name="cases" />{{ t("backoffice.case.observations") }}
          </h2>
          <p v-if="item.facts.description" class="description">
            {{ item.facts.description }}
          </p>
          <p v-if="item.facts.condition?.note" class="description">
            <strong>{{ t("report.details.conditionNote") }}</strong
            ><br />{{ item.facts.condition.note }}
          </p>
        </section>
        <section>
          <h2><BrandIcon name="info" />{{ t("backoffice.case.app") }}</h2>
          <dl class="case-facts">
            <dt>{{ t("backoffice.case.media") }}</dt>
            <dd>
              <CaseMedia
                :stream-id="item.streamId"
                :legacy-count="item.facts.mediaCount"
              />
            </dd>
            <template v-if="item.facts.symptoms.length">
              <dt>{{ t("backoffice.queue.type") }}</dt>
              <dd>{{ item.facts.symptoms.join(", ") }}</dd>
            </template>
            <template v-if="item.facts.condition?.behaviour?.length">
              <dt>{{ t("report.behaviourLabel") }}</dt>
              <dd>
                {{
                  item.facts.condition.behaviour
                    .map((value) => t(`report.behaviour.${value}`))
                    .join(", ")
                }}
              </dd>
            </template>
            <template
              v-for="field in ['conscious', 'isJuvenile', 'collar'] as const"
              :key="field"
            >
              <template v-if="item.facts.condition?.[field]">
                <dt>{{ t(`report.${field}`) }}</dt>
                <dd>{{ t(`report.answer.${item.facts.condition[field]}`) }}</dd>
              </template>
            </template>

            <ReportFacts :facts="item.facts" />
          </dl>
        </section>
        <section>
          <h2>
            <BrandIcon name="volunteer" />{{ t("backoffice.case.reporter") }}
          </h2>
          <dl class="case-facts">
            <template
              v-for="field in [
                'reporterName',
                'reporterPhone',
                'reporterEmail',
              ] as const"
              :key="field"
            >
              <template v-if="item.facts[field]">
                <dt>{{ t("backoffice.case." + field) }}</dt>
                <dd>{{ item.facts[field] }}</dd>
              </template>
            </template>
            <template
              v-if="
                !item.facts.reporterName &&
                !item.facts.reporterPhone &&
                !item.facts.reporterEmail
              "
              ><dt>{{ t("backoffice.case.contact") }}</dt>
              <dd>{{ t("backoffice.case.anonymous") }}</dd></template
            >
            <dt>{{ t("backoffice.case.share") }}</dt>
            <dd>
              {{
                item.facts.shareWithAuthorities
                  ? t("backoffice.case.yes")
                  : t("backoffice.case.no")
              }}
            </dd>
            <dt>{{ t("backoffice.case.newsletterConsent") }}</dt>
            <dd>
              {{
                item.facts.newsletterConsent === undefined
                  ? t("backoffice.case.none")
                  : t(
                      item.facts.newsletterConsent
                        ? "backoffice.case.yes"
                        : "backoffice.case.no",
                    )
              }}
            </dd>
          </dl>
        </section>
        <details open>
          <summary>{{ t("backoffice.case.flow") }}</summary>
          <p>{{ progress(item.workflowState) }}</p>
          <p class="muted">{{ t("backoffice.case.callRule") }}</p>
          <CaseInteractionHistory
            v-if="item.facts.interactionHistory"
            :history="item.facts.interactionHistory"
          />
        </details>
      </section>
      <aside
        ref="workspace"
        tabindex="-1"
        class="panel workspace"
        :aria-label="t('backoffice.case.management')"
      >
        <div class="work-heading">
          <h2>{{ t("backoffice.case.management") }}</h2>
          <span class="status" :class="'status-' + item.mode">{{
            t("backoffice.queue.mode." + item.mode)
          }}</span>
        </div>
        <div class="work-heading">
          <span class="muted">{{ t("backoffice.case.owner") }}</span
          >{{ item.work.ownerEmail || t("backoffice.queue.unassigned") }}
        </div>
        <div v-if="item.mode !== 'active'" class="work-heading">
          <span class="muted">{{ t("backoffice.case.urgency") }}</span
          >{{ t("backoffice.queue.urgency." + item.urgency) }}
        </div>
        <p
          v-if="item.mode === 'passive' || item.mode === 'review'"
          class="takeover-help"
        >
          {{ t("backoffice.case.takeOverHelp") }}
        </p>
        <template v-if="item.mode === 'active'">
          <form
            @submit.prevent="
              run({ type: 'set_work', urgency, nextStep, deadline, note })
            "
          >
            <label>
              {{ t("backoffice.case.urgency") }}
              <select v-model="urgency">
                <option value="acute">
                  {{ t("backoffice.queue.urgency.acute") }}
                </option>
                <option value="high">
                  {{ t("backoffice.queue.urgency.high") }}
                </option>
                <option value="normal">
                  {{ t("backoffice.queue.urgency.normal") }}
                </option>
              </select>
            </label>
            <label>
              {{ t("backoffice.case.next") }}
              <input v-model="nextStep" type="text" maxlength="500" />
            </label>
            <label>
              {{ t("backoffice.case.deadline") }}
              <input v-model="deadline" type="datetime-local" />
            </label>
            <label>
              {{ t("backoffice.case.note") }}
              <textarea v-model="note" maxlength="4000"></textarea>
            </label>
            <button type="submit" :disabled="pending">
              <BrandIcon name="save" /> {{ t("backoffice.case.save") }}
            </button>
          </form>

          <form
            @submit.prevent="
              run({ type: 'add_step', text: nextStep, due: deadline })
            "
          >
            <button
              class="add-step"
              type="submit"
              :disabled="pending || !nextStep.trim()"
            >
              {{ t("backoffice.case.addStep") }}
            </button>
          </form>
          <ul v-if="item.work.steps.length">
            <li v-for="step in item.work.steps" :key="step.id">
              {{ step.text }} {{ step.due }}
              <button
                type="button"
                @click="run({ type: 'remove_step', id: step.id })"
              >
                {{ t("backoffice.case.remove") }}
              </button>
            </li>
          </ul>

          <h3>{{ t("backoffice.case.add") }}</h3>
          <form
            @submit.prevent="
              run({
                type: 'add_action',
                kind: actionKind,
                result: actionResult,
              }).then((saved) => {
                if (saved) actionResult = '';
              })
            "
          >
            <label>
              {{ t("backoffice.case.actionKind") }}
              <select v-model="actionKind">
                <option value="call">Telefonát</option>
                <option value="email">E-mail</option>
                <option value="visit">Návšteva</option>
                <option value="referral">Postúpenie</option>
                <option value="consult">Interná konzultácia</option>
              </select>
            </label>
            <label>
              {{ t("backoffice.case.actionResult") }}
              <input v-model="actionResult" type="text" required />
            </label>
            <button type="submit" :disabled="pending">
              {{ t("backoffice.case.add") }}
            </button>
          </form>
          <ul v-if="item.work.actions.length">
            <li v-for="action in item.work.actions" :key="action.id">
              {{ new Date(action.at).toLocaleString("sk-SK") }} ·
              {{ action.by }} · {{ action.kind }} · {{ action.result }}
            </li>
          </ul>

          <details :open="!!item.work.volunteer">
            <summary>{{ t("backoffice.case.volunteer") }}</summary>
            <form
              @submit.prevent="
                run({
                  type: 'add_volunteer',
                  name: volunteerName,
                  task: volunteerTask,
                  result: volunteerResult,
                })
              "
            >
              <input
                v-model="volunteerName"
                type="text"
                :placeholder="t('backoffice.case.volunteer')"
                required
              />
              <input
                v-model="volunteerTask"
                type="text"
                :placeholder="t('backoffice.case.volunteerTask')"
              />
              <input
                v-model="volunteerResult"
                type="text"
                :placeholder="t('backoffice.case.actionResult')"
              />
              <button type="submit" :disabled="pending">
                {{ t("backoffice.case.add") }}
              </button>
            </form>
            <p v-if="item.work.volunteer">
              {{ item.work.volunteer.name }} · {{ item.work.volunteer.task }} ·
              {{ item.work.volunteer.result }}
            </p>
          </details>
          <details :open="item.work.referrals.length > 0">
            <summary>{{ t("backoffice.case.authority") }}</summary>
            <form
              @submit.prevent="
                run({ type: 'add_referral', recipient, replyFileName }).then(
                  (saved) => {
                    if (saved) {
                      recipient = '';
                      replyFileName = '';
                    }
                  },
                )
              "
            >
              <input
                v-model="recipient"
                type="text"
                :placeholder="t('backoffice.case.recipient')"
                required
              />
              <input
                v-model="replyFileName"
                type="text"
                :placeholder="t('backoffice.case.fileName')"
              />
              <button type="submit" :disabled="pending">
                {{ t("backoffice.case.add") }}
              </button>
            </form>
            <article v-for="referral in item.work.referrals" :key="referral.id">
              <h3>{{ referral.recipient }} · {{ referral.sentOn }}</h3>
              <p>{{ referral.replyFileName || t("backoffice.case.none") }}</p>
              <ul>
                <li
                  v-for="inspection in referral.inspections"
                  :key="inspection.id"
                >
                  {{ inspection.on }} · {{ inspection.by }} ·
                  {{ inspection.outcome }} · {{ inspection.findings }}
                </li>
              </ul>
            </article>
            <form
              v-if="item.work.referrals.length > 0"
              @submit.prevent="
                run({
                  type: 'add_inspection',
                  referralId: inspectionReferral,
                  by: inspectionBy,
                  outcome: inspectionOutcome,
                  findings: inspectionFindings,
                })
              "
            >
              <label>
                {{ t("backoffice.case.recipient") }}
                <select v-model="inspectionReferral">
                  <option
                    v-for="referral in item.work.referrals"
                    :key="referral.id"
                    :value="referral.id"
                  >
                    {{ referral.recipient }}
                  </option>
                </select>
              </label>
              <input
                v-model="inspectionBy"
                type="text"
                :placeholder="t('backoffice.case.inspection')"
                required
              />
              <select v-model="inspectionOutcome">
                <option value="founded">Opodstatnený</option>
                <option value="partial">Čiastočne opodstatnený</option>
                <option value="unfounded">Neopodstatnený</option>
                <option value="unknown">Nemožno vyhodnotiť</option>
              </select>
              <textarea
                v-model="inspectionFindings"
                :placeholder="t('backoffice.case.findings')"
                required
              ></textarea>
              <button type="submit" :disabled="pending">
                {{ t("backoffice.case.inspection") }}
              </button>
            </form>
          </details>
        </template>
        <p v-if="item.mode !== 'closed'" class="case-actions">
          <button
            v-if="item.mode === 'passive' || item.mode === 'review'"
            class="button-primary"
            type="button"
            :disabled="pending"
            @click="run({ type: 'take_over' })"
          >
            {{ t("backoffice.case.takeOver") }}
          </button>
          <button
            v-if="item.mode === 'review'"
            type="button"
            :disabled="pending"
            @click="run({ type: 'leave_passive' })"
          >
            {{ t("backoffice.case.leave") }}
          </button>
          <button
            v-if="item.mode === 'active'"
            type="button"
            :disabled="pending"
            @click="run({ type: 'close' })"
          >
            {{ t("backoffice.case.close") }}
          </button>
        </p>
      </aside>
    </div>
  </section>
  <p v-else-if="error" class="error" role="alert">
    {{ error }}
    <button type="button" @click="load">
      {{ t("backoffice.case.reload") }}
    </button>
  </p>
  <p v-else role="status">{{ t("backoffice.case.loading") }}</p>
</template>
<style scoped>
.jump {
  display: none;
}
.case-screen {
  overflow-wrap: anywhere;
}
.back,
.intro,
.place,
.work-heading {
  display: flex;
  align-items: center;
  gap: 8px;
}
.back {
  width: fit-content;
  font-weight: 600;
  text-decoration: none;
}
.back:hover {
  text-decoration: underline;
}
.case-columns {
  display: grid;
  grid-template-columns: minmax(0, 1.65fr) minmax(360px, 1fr);
  gap: 22px;
  align-items: start;
}
.report,
.workspace {
  padding: 26px 28px;
}
.report {
  gap: 22px;
}
.intro {
  gap: 20px;
}
.portrait {
  width: 88px;
  height: 88px;
}
.intro h1 {
  font-size: 26px;
  margin: 5px 0;
}
.report > section,
.report > details,
.workspace > h3,
.workspace > details,
.workspace > details + .case-actions {
  border-top: 1px solid var(--line);
  padding-top: 20px;
}
.description {
  white-space: pre-wrap;
  font-size: 15px;
  line-height: 1.65;
  max-width: 65ch;
}
.workspace,
.case-actions {
  display: grid;
  min-width: 0;
  gap: 16px;
}
.workspace button {
  width: 100%;
}
.workspace .add-step:not(:disabled) {
  background: var(--surface);
  color: var(--primary);
  box-shadow: none;
}
.workspace .add-step:hover:not(:disabled) {
  background: var(--canvas);
}
.work-heading {
  justify-content: space-between;
  flex-wrap: wrap;
}
.takeover-help {
  padding: 14px 16px;
  background: var(--canvas);
  border-radius: 14px;
}
.workspace ul {
  padding-left: 18px;
  margin: 0;
}
.workspace li + li {
  margin-top: 8px;
}
details > summary {
  font-size: 16px;
  font-weight: 600;
  color: var(--primary);
}
details > * + * {
  margin-top: 16px;
}
@media (max-width: 900px) {
  .jump {
    display: block;
    justify-self: stretch;
  }
  .case-columns {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}
@media (max-width: 600px) {
  .report,
  .workspace {
    padding: 18px;
  }
  .intro {
    gap: 12px;
  }
  .portrait {
    width: 60px;
    height: 60px;
  }
  .intro h1 {
    font-size: 22px;
  }
}
</style>
