import { findAnimalKind } from "@animal-helper/guidance";
import { messages, t } from "@animal-helper/i18n";
import illustrationIds from "../../customer/src/app/pages/fixtures/illustration-ids.json" with { type: "json" };

// Picker placements can have group prefixes for species listed in multiple groups.
const sheets = new Map(
  Object.entries(illustrationIds).map(([id, sheet]) => [
    id.replace(/^g\d{4}-/u, ""),
    sheet,
  ]),
);
const images = import.meta.glob<string>(
  "../../customer/public/illustrations/A*.webp",
  { eager: true, query: "?url", import: "default" },
);
export function animalImage(key: string) {
  const sheet = sheets.get(key);
  return sheet
    ? images[`../../customer/public/illustrations/${sheet}.webp`]
    : undefined;
}

export const species = (key: string) =>
  key ? (findAnimalKind(key)?.labelSk ?? key) : t("backoffice.queue.unknown");
export const situation = (value: string) =>
  Object.hasOwn(messages.backoffice.queue.kind, value)
    ? t(`backoffice.queue.kind.${value}`)
    : value || t("backoffice.case.none");
export const progress = (state: string) =>
  t(`backoffice.queue.${state === "in_review" ? "inReview" : state}`);

const time = new Intl.DateTimeFormat("sk-SK", {
  hour: "2-digit",
  minute: "2-digit",
});
const date = new Intl.DateTimeFormat("sk-SK", { dateStyle: "short" });

export function displayTime(value: string, now: number) {
  const instant = new Date(value);
  if (!Number.isFinite(instant.getTime()))
    return { day: value, clock: "", overdue: false };
  return {
    day:
      instant.toDateString() === new Date(now).toDateString()
        ? t("backoffice.queue.today")
        : date.format(instant),
    clock: time.format(instant),
    overdue: instant.getTime() <= now,
  };
}
