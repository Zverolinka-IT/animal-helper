<script setup lang="ts">
import { t } from "@animal-helper/i18n";
import { computed } from "vue";
import type {
  InteractionHistory,
  InteractionHistoryEntry,
} from "@animal-helper/contracts";

const props = defineProps<{ history: InteractionHistory }>();
const offered = computed(() =>
  props.history.entries.flatMap((entry) =>
    entry.kind === "help_options"
      ? entry.options.map((option) => ({ ...option, screen: entry.screen }))
      : [],
  ),
);
const tapped = computed(() =>
  props.history.entries.filter((entry) => entry.kind === "contact_tap"),
);
const time = new Intl.DateTimeFormat("sk-SK", {
  dateStyle: "short",
  timeStyle: "medium",
  timeZone: "Europe/Bratislava",
});
const screenName = (screen: InteractionHistoryEntry["screen"]) =>
  screen.title ? `${screen.title} (${screen.id})` : screen.id;
</script>

<template>
  <dl v-if="offered.length || tapped.length" class="case-facts">
    <dt v-if="offered.length">{{ t("backoffice.case.history.offered") }}</dt>
    <dd v-if="offered.length">
      <ol>
        <li v-for="(option, index) in offered" :key="index">
          {{ option.label
          }}<template v-if="option.phones?.length">
            · {{ option.phones.join(", ") }}</template
          >
          <span class="muted"> · {{ screenName(option.screen) }}</span>
        </li>
      </ol>
    </dd>
    <dt v-if="tapped.length">{{ t("backoffice.case.history.tapped") }}</dt>
    <dd v-if="tapped.length">
      <ol>
        <li v-for="(entry, index) in tapped" :key="index">
          {{ entry.label
          }}<template v-if="entry.phone"> · {{ entry.phone }}</template>
          <span class="muted">
            ·
            <time :datetime="entry.occurredAt">{{
              time.format(new Date(entry.occurredAt))
            }}</time>
          </span>
        </li>
      </ol>
    </dd>
  </dl>

  <section :aria-label="t('backoffice.case.flow')">
    <p v-if="history.omitted" class="muted">
      {{ t("backoffice.case.history.omitted") }}: {{ history.omitted }}
    </p>
    <ol class="interaction-history">
      <li v-for="(entry, index) in history.entries" :key="index">
        <time :datetime="entry.occurredAt">{{
          time.format(new Date(entry.occurredAt))
        }}</time>
        <div>
          <strong>{{ screenName(entry.screen) }}</strong>
          <p v-if="entry.kind === 'screen'">
            {{
              entry.back
                ? t("backoffice.case.history.back")
                : t("backoffice.case.history.screen")
            }}
            <template v-if="entry.from">
              · {{ entry.from }} → {{ entry.screen.id }}</template
            >
          </p>
          <template v-else-if="entry.kind === 'help_options'">
            <p>{{ t("backoffice.case.history.options") }}</p>
            <ul>
              <li
                v-for="(option, optionIndex) in entry.options"
                :key="optionIndex"
              >
                {{ option.label
                }}<template v-if="option.phones?.length">
                  · {{ option.phones.join(", ") }}</template
                >
              </li>
            </ul>
          </template>
          <p v-else-if="entry.kind === 'contact_tap'">
            {{ t("backoffice.case.history.tap") }} · {{ entry.label
            }}<template v-if="entry.phone"> · {{ entry.phone }}</template>
          </p>
          <p v-else-if="entry.kind === 'answer'">
            {{
              entry.selected
                ? t("backoffice.case.history.selected")
                : t("backoffice.case.history.deselected")
            }}
            ·
            {{ entry.label }}
          </p>
          <p v-else>{{ entry.label }}</p>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.interaction-history {
  display: grid;
  padding: 0 0 0 7px;
  margin: 0;
  list-style: none;
}
.interaction-history > li {
  display: grid;
  position: relative;
  border-left: 2px solid var(--primary-light);
  padding: 0 0 18px 18px;
  grid-template-columns: minmax(9rem, auto) minmax(0, 1fr);
  gap: 0.75rem;
}
.interaction-history > li::before {
  content: "";
  position: absolute;
  left: -6px;
  top: 5px;
  width: 10px;
  height: 10px;
  background: var(--primary);
  border-radius: 50%;
}
.interaction-history > li:last-child {
  border-color: transparent;
  padding-bottom: 0;
}
.interaction-history time {
  font-size: 13px;
  color: var(--muted);
}
.interaction-history p {
  margin: 0;
}
@media (max-width: 40rem) {
  .interaction-history > li {
    grid-template-columns: 1fr;
    gap: 0.25rem;
  }
}
</style>
