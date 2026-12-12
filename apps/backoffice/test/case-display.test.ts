import { expect, it } from "vitest";
import {
  animalImage,
  displayTime,
  progress,
  species,
  situation,
} from "../src/case-display.js";

it("matches shared illustrations by species, including repeated catalogue placements", () => {
  expect(animalImage("domestic_cat")).toContain("A0011");
  expect(animalImage("exotic_exotic_lizard")).toContain("A0003");
  expect(animalImage("")).toBeUndefined();
  expect(animalImage("unknown")).toBeUndefined();
  expect(species("domestic_dog")).toBe("Pes");
  expect(species("")).toBe("Neznáme zviera");
  expect(situation("cruelty")).toBe("možné týranie");
  expect(progress("in_review")).toBe("V posúdení");
});

it("distinguishes overdue work from upcoming deadlines on the same local day", () => {
  const now = new Date("2026-12-12T10:27").getTime();
  expect(displayTime("2026-12-12T10:26", now)).toEqual({
    day: "Dnes",
    clock: "10:26",
    overdue: true,
  });
  expect(displayTime("2026-12-12T10:28", now).overdue).toBe(false);
  expect(displayTime("2026-12-13T10:26", now).day).not.toBe("Dnes");
  expect(displayTime("", now).overdue).toBe(false);
});
