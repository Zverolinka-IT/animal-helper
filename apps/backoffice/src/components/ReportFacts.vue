<script setup lang="ts">
import { computed } from "vue";
import { messages, t } from "@animal-helper/i18n";
import type { AdminCaseDetail } from "../api.js";
const props = defineProps<{
  facts: Pick<AdminCaseDetail["facts"], "outcome" | "report">;
}>();
const failureReasonLabel = (reason: string) =>
  Object.hasOwn(messages.report.reasons, reason)
    ? t(`report.reasons.${reason}`)
    : reason;
const rows = computed(() => {
  const result: { label: string; value: string }[] = [];
  const add = (label: string, value: string | undefined) => {
    if (value) result.push({ label: t(`report.details.${label}`), value });
  };
  const values = (group: string, choices: readonly string[]) =>
    choices.map((value) => t(`report.details.${group}.${value}`)).join(", ");
  const report = props.facts.report;
  if (!report) return result;

  add("whoHelped", report.whoHelped?.choice);
  add("whoHelpedDescription", report.whoHelped?.detail);
  add("speciesDescription", report.species.description);
  if (report.dead) {
    add("deadSigns", values("signs", report.dead.suspiciousSigns));
    add(
      "countLabel",
      report.dead.animalCount
        ? t(`report.details.count.${report.dead.animalCount}`)
        : undefined,
    );
    add("description", report.dead.description);
  }
  if (report.cruelty) {
    add("acute", t(`report.answer.${report.cruelty.acute ? "yes" : "no"}`));
    add("crueltySigns", values("signs", report.cruelty.signs));
    add("description", report.cruelty.description);
    if (report.cruelty.police) {
      add(
        "policeLabel",
        t(`report.details.police.${report.cruelty.police.outcome}`),
      );
      add(
        "policeReasons",
        values("policeReason", report.cruelty.police.reasons),
      );
      add("policeDescription", report.cruelty.police.description);
    }
  }
  if (report.other) {
    add("branchLabel", t(`report.details.branch.${report.other.branch}`));
    if ("situation" in report.other && report.other.situation)
      add(
        "situationLabel",
        t(`report.details.situation.${report.other.situation}`),
      );
    add("description", report.other.description);
    if (report.other.branch === "road") {
      if (report.other.serviceReport) {
        add(
          "serviceReasons",
          values("serviceReason", report.other.serviceReport.reasons),
        );
        add("description", report.other.serviceReport.description);
      }
      if (report.other.animalHelpRequested)
        add("onwardHelp", t("report.answer.yes"));
    }
  }
  if (report.closure) {
    add("closureLabel", t(`report.details.closure.${report.closure.status}`));
    add("closureDescription", report.closure.description);
  }
  return result;
});
</script>
<template>
  <dt>{{ t("report.outcomeLabel") }}</dt>
  <dd>
    {{
      facts.outcome
        ? t(`report.outcome.${facts.outcome.status}`)
        : t("backoffice.case.none")
    }}
  </dd>
  <template v-if="facts.outcome?.confirmation">
    <dt>{{ t("report.confirmationLabel") }}</dt>
    <dd>
      {{ facts.outcome.confirmation.screenTitle }}
      ({{ facts.outcome.confirmation.screenId }}) ·
      <time :datetime="facts.outcome.confirmation.occurredAt">
        {{
          new Date(facts.outcome.confirmation.occurredAt).toLocaleString(
            "sk-SK",
          )
        }}
      </time>
    </dd>
  </template>
  <template v-if="facts.outcome?.reasons.length">
    <dt>{{ t("report.reasonsLabel") }}</dt>
    <dd>
      <ul>
        <li v-for="reason in facts.outcome.reasons" :key="reason">
          {{ failureReasonLabel(reason) }}
        </li>
      </ul>
    </dd>
  </template>
  <template v-if="facts.outcome?.otherText">
    <dt>{{ t("report.outcomeDescription") }}</dt>
    <dd>{{ facts.outcome.otherText }}</dd>
  </template>
  <template v-for="(row, index) in rows" :key="index">
    <dt>{{ row.label }}</dt>
    <dd>{{ row.value }}</dd>
  </template>
</template>
