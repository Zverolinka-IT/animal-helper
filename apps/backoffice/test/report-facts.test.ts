import { expect, it } from "vitest";
import { h } from "vue";
import { renderToString } from "vue/server-renderer";
import ReportFacts from "../src/components/ReportFacts.vue";
import CaseInteractionHistory from "../src/components/CaseInteractionHistory.vue";

it("keeps offered contacts and repeat taps visible in the order they occurred", async () => {
  const screen = { id: "W18", title: "Veterinárne kliniky" };
  const occurredAt = "2026-12-10T12:00:00.000Z";
  const tap = {
    kind: "contact_tap" as const,
    screen,
    occurredAt,
    label: "Klinika",
    phone: "0910 000 000",
  };
  const html = await renderToString(
    h(CaseInteractionHistory, {
      history: {
        schemaVersion: 1,
        omitted: 0,
        entries: [
          {
            kind: "help_options",
            screen,
            occurredAt,
            options: [{ label: "Klinika", phones: [tap.phone] }],
          },
          tap,
          tap,
          { kind: "action", screen, occurredAt, label: "Podarilo sa pomôcť" },
        ],
      },
    }),
  );

  expect(html).toContain("Ponúknuté kontakty a možnosti pomoci");
  expect(html).toContain("Kontakty, na ktoré oznamovateľ klikol");
  expect(html).toContain('class="interaction-history"');
  const timeline = html.slice(html.indexOf('class="interaction-history"'));
  expect(timeline.match(/Kliknutie na kontakt/g)).toHaveLength(2);
  expect(timeline.indexOf("Zobrazené možnosti pomoci")).toBeLessThan(
    timeline.indexOf("Kliknutie na kontakt"),
  );
  expect(timeline.lastIndexOf("Kliknutie na kontakt")).toBeLessThan(
    timeline.indexOf("Podarilo sa pomôcť"),
  );
});

it("renders matrix labels verbatim alongside legacy failure codes", async () => {
  const matrixReason = "Stanica ŠOP nemala kapacitu.";
  const html = await renderToString(
    h(ReportFacts, {
      facts: {
        outcome: {
          status: "unresolved",
          reasons: [matrixReason, "clinic-refused", "other"],
          otherText: "Ozvali sa až večer.",
        },
      },
    }),
  );

  expect(html).toContain(`<li>${matrixReason}</li>`);
  expect(html).toContain("<li>Na klinike odmietli zviera prijať</li>");
  expect(html).toContain("<li>Iné</li>");
  expect(html).toContain("<dd>Ozvali sa až večer.</dd>");
});

it("shows the saved helper and their description alongside the help outcome", async () => {
  const html = await renderToString(
    h(ReportFacts, {
      facts: {
        outcome: {
          status: "resolved",
          reasons: [],
          confirmation: {
            screenId: "W18",
            screenTitle: "Kontaktujte veterinárnu kliniku",
            occurredAt: "2026-12-09T18:50:00.000Z",
          },
        },
        report: {
          species: { source: "skipped" },
          whoHelped: { choice: "Iné", detail: "Pomohla susedka." },
        },
      },
    }),
  );

  expect(html).toContain("<dd>Podarilo sa pomôcť</dd>");
  expect(html).toContain("Kontaktujte veterinárnu kliniku (W18)");
  expect(html).toContain('<time datetime="2026-12-09T18:50:00.000Z">');
  expect(html).toContain("<dt>Kto pomohol zvieraťu?</dt><dd>Iné</dd>");
  expect(html).toContain("<dd>Pomohla susedka.</dd>");
});

it("shows saved police and draft closure answers in their own rows", async () => {
  const html = await renderToString(
    h(ReportFacts, {
      facts: {
        report: {
          species: { source: "skipped" },
          cruelty: {
            acute: true,
            signs: ["beaten"],
            police: {
              outcome: "not-reported",
              reasons: ["not-arrived", "other"],
              description: "Doplnenie k telefonátu.",
            },
          },
          closure: { status: "other", description: "Doplnenie k prípadu." },
        },
      },
    }),
  );

  expect(html).toContain(
    "<dt>Nahlásenie polícii</dt><dd>Nepodarilo sa nahlásiť</dd>",
  );
  expect(html).toContain("<dd>Polícia neprišla ani po dlhom čakaní, Iné</dd>");
  expect(html).toContain("<dd>Doplnenie k telefonátu.</dd>");
  expect(html).toContain(
    "<dt>Výsledok pri uzatvorení konceptu</dt><dd>Iné</dd>",
  );
  expect(html).toContain("<dd>Doplnenie k prípadu.</dd>");
  expect(html).not.toContain("Nepodarilo sa pomôcť");
});
