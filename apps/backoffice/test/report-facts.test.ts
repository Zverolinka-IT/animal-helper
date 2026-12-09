import { expect, it } from "vitest";
import { h } from "vue";
import { renderToString } from "vue/server-renderer";
import ReportFacts from "../src/components/ReportFacts.vue";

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
