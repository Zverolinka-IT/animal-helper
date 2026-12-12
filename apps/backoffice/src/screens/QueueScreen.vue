<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { t } from "@animal-helper/i18n";
import { useCaseQueue } from "../case-queue.js";
import { displayTime, progress, species, situation } from "../case-display.js";
import AnimalPortrait from "../components/AnimalPortrait.vue";
import BrandIcon from "../components/BrandIcon.vue";

const {
  error,
  pending,
  cases,
  nextPage,
  filters,
  activeFilters,
  filtersChanged,
  hasFilters,
  refresh,
  applyFilters,
  clearFilters,
} = useCaseQueue();
const expanded = ref(false);
const details = ref(false);
const now = ref(Date.now());
let timer: number;
onMounted(() => {
  timer = window.setInterval(() => {
    now.value = Date.now();
  }, 30_000);
});
onUnmounted(() => window.clearInterval(timer));

const rows = computed(() =>
  cases.value.map((item) => ({
    item,
    received: displayTime(item.createdAt, now.value),
    deadline: item.deadline ? displayTime(item.deadline, now.value) : undefined,
  })),
);
const groups = computed(() => ({
  all: rows.value,
  needsAdmin: rows.value.filter(({ item }) => item.mode === "review"),
  unread: rows.value.filter(({ item }) => item.unread),
  active: rows.value.filter(({ item }) => item.mode === "active"),
  due: rows.value.filter(({ deadline }) => deadline?.overdue),
  waiting: rows.value.filter(({ item }) => item.waitingOnAuthority),
}));
const mode = ref<keyof typeof groups.value>("all");
const visible = computed(() => groups.value[mode.value]);
</script>
<template>
  <section class="queue-screen">
    <form class="queue-form" role="search" @submit.prevent="applyFilters">
      <div class="queue-heading">
        <h1>{{ t("backoffice.queue.title") }}</h1>
        <div class="search-bar">
          <div class="search-box">
            <button
              type="submit"
              class="search-submit"
              :disabled="pending && !filtersChanged"
              :aria-label="t('backoffice.queue.searchSubmit')"
            >
              <BrandIcon name="search" />
            </button>
            <input
              v-model="filters.query"
              type="search"
              maxlength="500"
              :aria-label="t('backoffice.queue.search')"
              :placeholder="t('backoffice.queue.searchPlaceholder')"
            />
          </div>
          <button
            type="button"
            class="toggle"
            aria-controls="extra-filters"
            :aria-expanded="expanded"
            @click="expanded = !expanded"
          >
            <BrandIcon name="filter" />{{ t("backoffice.queue.filters") }}
          </button>
        </div>
      </div>
      <div v-show="expanded" id="extra-filters" class="panel extra-filters">
        <label
          v-for="field in ['reporterEmail', 'ownerEmail'] as const"
          :key="field"
        >
          {{ t("backoffice.queue." + field) }}
          <input
            v-model="filters[field]"
            type="search"
            inputmode="email"
            autocomplete="off"
            autocapitalize="none"
            :spellcheck="false"
            maxlength="320"
            :placeholder="t('backoffice.queue.emailPlaceholder')"
          />
        </label>
        <button type="submit" :disabled="pending && !filtersChanged">
          {{ t("backoffice.queue.applyFilter") }}
        </button>
        <label class="toggle-details"
          ><input v-model="details" type="checkbox" />{{
            t("backoffice.queue.details")
          }}</label
        >
        <p class="muted">{{ t("backoffice.searchHelp") }}</p>
      </div>
      <div v-if="hasFilters || filtersChanged" class="actions">
        <p v-if="hasFilters" class="muted">
          {{ t("backoffice.queue.filtersApplied") }}
          <template v-for="(value, key) in activeFilters" :key="key">
            <span v-if="value"
              >{{ key === "query" ? "" : t("backoffice.queue." + key) + " · "
              }}<strong>{{ value }}</strong>
            </span>
          </template>
        </p>
        <button v-if="filtersChanged && !expanded" type="submit">
          {{ t("backoffice.queue.applyFilter") }}
        </button>
        <button type="button" class="button-quiet" @click="clearFilters">
          {{ t("backoffice.queue.clearFilter") }}
        </button>
      </div>
    </form>
    <div class="counters">
      <button
        v-for="(group, key) in groups"
        :key="key"
        type="button"
        :class="key"
        :aria-pressed="mode === key"
        @click="mode = key"
      >
        {{ t("backoffice.queue." + key) }} <strong>{{ group.length }}</strong>
      </button>
    </div>
    <p v-if="error" class="error" role="alert">
      {{ error }}
      <button type="button" :disabled="pending" @click="refresh()">
        {{ t("backoffice.case.reload") }}
      </button>
    </p>
    <p v-if="pending" role="status" class="muted">
      {{ t("backoffice.queue.loading") }}
    </p>
    <p v-if="!visible.length && !pending && !error" class="empty-state muted">
      {{ t("backoffice.queue.empty") }}
    </p>
    <div v-if="visible.length" class="panel results">
      <div aria-hidden="true" class="row heading">
        <span
          v-for="key in [
            'case',
            'location',
            'status',
            'owner',
            'nextDeadline',
            'received',
          ]"
          :key="key"
          >{{ t("backoffice.queue." + key) }}</span
        >
      </div>
      <RouterLink
        v-for="{ item, received, deadline } in visible"
        :key="item.streamId"
        class="row report"
        :to="{ name: 'case', params: { streamId: item.streamId } }"
      >
        <span class="animal">
          <span v-if="item.unread" class="unread-dot"
            ><span class="sr-only">{{
              t("backoffice.queue.unread")
            }}</span></span
          >
          <AnimalPortrait :species-key="item.speciesKey" />
          <span
            ><strong
              >{{ species(item.speciesKey) }} ·
              {{ situation(item.situationType) }}</strong
            >
            <small>{{ item.caseNumber }}</small></span
          ></span
        >
        <span class="location"
          ><span class="sr-only">{{ t("backoffice.queue.location") }}</span
          >{{ item.address || t("backoffice.case.none") }}</span
        >
        <span class="status" :class="'status-' + item.mode">{{
          t("backoffice.queue.mode." + item.mode)
        }}</span>
        <span class="owner"
          ><span class="sr-only">{{ t("backoffice.queue.owner") }}</span>
          <template v-if="item.ownerEmail"
            ><span class="avatar" aria-hidden="true">{{
              item.ownerEmail.slice(0, 1).toUpperCase()
            }}</span
            >{{ item.ownerEmail }}</template
          >
          <small v-else>{{ t("backoffice.queue.unassigned") }}</small></span
        >
        <span class="next"
          ><span class="sr-only">{{ t("backoffice.queue.next") }}</span>
          {{
            item.nextStep ||
            (item.waitingOnAuthority
              ? t("backoffice.queue.waiting")
              : item.mode === "review"
                ? t("backoffice.queue.reviewStep")
                : t("backoffice.case.none"))
          }}
          <time
            v-if="deadline"
            :datetime="item.deadline"
            :class="{ overdue: deadline.overdue }"
            :title="item.deadline"
            ><BrandIcon name="time" />{{
              deadline.overdue ? t("backoffice.queue.due") + " · " : ""
            }}{{ deadline.day }} {{ deadline.clock }}</time
          >
        </span>
        <time
          class="received"
          :datetime="item.createdAt"
          :title="new Date(item.createdAt).toLocaleString('sk-SK')"
          ><span class="sr-only">{{ t("backoffice.queue.received") }}</span
          ><strong>{{ received.clock }}</strong
          ><small>{{ received.day }}</small></time
        >
        <span aria-hidden="true" class="chevron"></span>
        <span v-if="details" class="extra"
          ><span
            >{{ t("backoffice.queue.reporterEmail") }} ·
            {{ item.reporterEmail || t("backoffice.case.none") }}</span
          ><span
            >{{ t("backoffice.queue.progress") }} ·
            {{ progress(item.workflowState) }}</span
          ></span
        >
      </RouterLink>
    </div>
    <div v-if="nextPage !== null" class="actions">
      <button type="button" :disabled="pending" @click="refresh(nextPage)">
        {{ t("backoffice.queue.loadMore") }}
      </button>
      <span class="muted">{{ t("backoffice.queue.loaded") }}</span>
    </div>
    <details class="muted">
      <summary>{{ t("backoffice.queue.helpTitle") }}</summary>
      {{ t("backoffice.queue.help") }}
    </details>
  </section>
</template>
<style scoped>
.queue-screen {
  gap: 20px;
  overflow-wrap: anywhere;
}
.queue-heading,
.search-bar,
.extra-filters,
.counters,
.animal,
.owner,
.extra,
.next time {
  display: flex;
  align-items: center;
  gap: 10px;
}
.queue-heading {
  justify-content: space-between;
  flex-wrap: wrap;
}
.search-bar,
.search-box {
  min-width: 0;
}
.search-box {
  position: relative;
  width: 355px;
}
.search-box input[type="search"] {
  padding-left: 44px;
  text-overflow: ellipsis;
}
button.search-submit {
  position: absolute;
  inset: 1px auto 1px 1px;
  width: 42px;
  padding: 0;
  min-height: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  color: var(--muted);
}
.search-submit:hover:not(:disabled) {
  color: var(--primary);
  background: var(--canvas);
}
.toggle {
  flex-shrink: 0;
  white-space: nowrap;
  display: flex;
  gap: 8px;
  align-items: center;
}
.toggle[aria-expanded="true"] {
  background: var(--canvas);
  border-color: var(--primary);
}
.extra-filters {
  flex-wrap: wrap;
  align-items: end;
  gap: 16px;
  padding: 20px;
}
.extra-filters label {
  flex: 1 1 270px;
}
.extra-filters .toggle-details {
  flex-basis: 100%;
}
.counters {
  flex-wrap: wrap;
}
.counters button {
  display: flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
  color: #444d5e;
  border-color: var(--line);
  padding: 10px 14px;
}
.counters strong {
  background: var(--soft);
  color: var(--primary);
  font-size: 13px;
  min-width: 24px;
  padding: 2px 7px;
  border-radius: 8px;
}
.due strong {
  background: #fce7eb;
  color: #ae2936;
}
.needsAdmin strong {
  background: #fff0c1;
  color: #815606;
}
.counters [aria-pressed="true"] {
  background: var(--brand-gradient);
  border-color: transparent;
  color: white;
  box-shadow: var(--brand-shadow);
}
.counters [aria-pressed="true"] strong {
  background: #ffffff33;
  color: white;
}
.row {
  display: grid;
  grid-template-columns: 1.55fr 1.16fr 1fr 1.35fr 1.32fr 0.65fr 12px;
  gap: 14px;
  align-items: center;
  padding: 0 24px;
}
.heading {
  min-height: 44px;
  color: var(--muted);
  font-size: 13px;
  font-weight: 550;
}
.report {
  position: relative;
  min-height: 78px;
  border-top: 1px solid var(--line);
  text-decoration: none;
  color: var(--ink);
  padding-block: 10px;
}
.report:last-child {
  border-radius: 0 0 20px 20px;
}
.report:hover,
.report:focus-visible {
  background: var(--canvas);
}
.report strong {
  display: block;
  font-size: 15px;
  font-weight: 600;
}
.report small,
.next time,
.extra,
.owner {
  font-size: 13px;
}
.report small,
.extra,
.next time {
  color: var(--muted);
}
.report small,
.next time {
  margin-top: 2px;
}
.report small {
  display: block;
}
.animal {
  gap: 14px;
}
.unread-dot {
  position: absolute;
  left: 12px;
  width: 8px;
  height: 8px;
  background: var(--brand-accent);
  border-radius: 50%;
}
.owner {
  gap: 7px;
}
.owner .avatar {
  width: 28px;
  height: 28px;
}
.next time {
  gap: 4px;
}
.next time.overdue {
  color: var(--danger);
  font-weight: 600;
}
.next .brand-icon {
  width: 16px;
  height: 16px;
}
.chevron {
  width: 9px;
  height: 9px;
  border-top: 2px solid;
  border-right: 2px solid;
  transform: rotate(45deg);
  color: #717895;
}
.extra {
  grid-column: 1/-1;
  flex-wrap: wrap;
  justify-content: space-between;
}
@media (max-width: 1150px) {
  .row {
    padding-inline: 19px;
    gap: 10px;
  }
  .animal {
    gap: 7px;
  }
  .portrait {
    width: 40px;
    height: 40px;
  }
  .unread-dot {
    left: 7px;
  }
  .owner .avatar {
    display: none;
  }
  .counters {
    gap: 7px;
  }
  .counters button {
    font-size: 13px;
    gap: 6px;
    padding: 9px 11px;
  }
}
@media (max-width: 980px) {
  .counters {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding: 5px;
    margin: -5px;
  }
  .queue-heading {
    gap: 16px;
  }
  .search-bar,
  .search-box {
    width: 100%;
  }
  .row {
    grid-template-columns: 1.5fr 1.1fr 1fr 1.2fr 0.65fr 12px;
  }
  .heading span:nth-child(4) {
    display: none;
  }
  .owner {
    grid-area: 2/3/3/5;
  }
  .report {
    row-gap: 5px;
  }
}
@media (max-width: 800px) {
  .toggle {
    padding-inline: 12px;
  }
  .queue-screen {
    gap: 16px;
  }
  .heading,
  .chevron {
    display: none;
  }
  .report {
    grid-template-columns: 1.15fr 1fr;
    gap: 12px 8px;
    padding: 16px 18px;
    font-size: 13px;
  }
  .report:first-of-type {
    border-top: 0;
    border-radius: 20px 20px 0 0;
  }
  .report strong {
    font-size: 14px;
  }
  .report small {
    font-size: 12px;
  }
  .portrait {
    width: 34px;
    height: 34px;
  }
  .unread-dot {
    left: 6px;
    width: 6px;
    height: 6px;
  }
  .status {
    grid-area: 1/2;
    justify-self: end;
    padding: 5px 7px;
    font-size: 12px;
  }
  .location {
    grid-area: 2/1;
  }
  .owner {
    grid-area: 3/1;
  }
  .next {
    grid-area: 2/2;
    text-align: right;
  }
  .next time {
    justify-content: flex-end;
  }
  .received {
    grid-area: 3/2;
    display: flex;
    align-items: center;
    justify-content: end;
    gap: 6px;
  }
}
@media (max-width: 370px) {
  .report {
    padding: 12px;
  }
  .animal {
    flex-direction: column;
    align-items: start;
  }
  .unread-dot {
    left: 5px;
    top: 10px;
  }
}
</style>
