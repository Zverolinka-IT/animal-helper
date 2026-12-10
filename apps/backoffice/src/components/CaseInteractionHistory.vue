<script setup lang="ts">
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
    <dt v-if="offered.length">Ponúknuté kontakty a možnosti pomoci</dt>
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
    <dt v-if="tapped.length">Kontakty, na ktoré oznamovateľ klikol</dt>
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

  <section aria-label="Priebeh v aplikácii">
    <h2>Priebeh v aplikácii</h2>
    <p v-if="history.omitted" class="muted">
      Počet starších krokov mimo uloženého rozsahu: {{ history.omitted }}
    </p>
    <ol class="interaction-history">
      <li v-for="(entry, index) in history.entries" :key="index">
        <time :datetime="entry.occurredAt">{{
          time.format(new Date(entry.occurredAt))
        }}</time>
        <div>
          <strong>{{ screenName(entry.screen) }}</strong>
          <p v-if="entry.kind === 'screen'">
            {{ entry.back ? "Návrat späť" : "Zobrazenie obrazovky" }}
            <template v-if="entry.from">
              · {{ entry.from }} → {{ entry.screen.id }}</template
            >
          </p>
          <template v-else-if="entry.kind === 'help_options'">
            <p>Zobrazené možnosti pomoci</p>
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
            Kliknutie na kontakt · {{ entry.label
            }}<template v-if="entry.phone"> · {{ entry.phone }}</template>
          </p>
          <p v-else-if="entry.kind === 'answer'">
            {{ entry.selected ? "Vybraná odpoveď" : "Zrušený výber" }} ·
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
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}
.interaction-history > li {
  display: grid;
  grid-template-columns: minmax(9rem, auto) 1fr;
  gap: 0.75rem;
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
